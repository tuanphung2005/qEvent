import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { jwt } from "@elysiajs/jwt";
import { ServiceCircuitBreakers, ServiceName } from "./circuit-breaker";
import { createFailureLimiter } from "./rate-limit";
import { extractWsToken } from "./ws-token";

export interface GatewayConfig {
  port: number;
  jwtSecret: string;
  eventServiceUrl: string;
  admissionServiceUrl: string;
  engagementServiceUrl: string;
  circuitBreakerOptions?: {
    timeout?: number;
    errorThresholdPercentage?: number;
    resetTimeout?: number;
    volumeThreshold?: number;
    rollingCountTimeout?: number;
    rollingCountBuckets?: number;
  };
}

export function getConfigFromEnv(): GatewayConfig {
  const jwtSecret =
    process.env.JWT_SECRET ??
    (process.env.NODE_ENV === "production" ? undefined : "qevent_dev_jwt_secret_change_me");
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is required in production");
  }

  return {
    port: Number(process.env.PORT || 8000),
    jwtSecret,
    eventServiceUrl: process.env.EVENT_SERVICE_URL || "http://localhost:3001",
    admissionServiceUrl: process.env.ADMISSION_SERVICE_URL || "http://localhost:3002",
    engagementServiceUrl: process.env.ENGAGEMENT_SERVICE_URL || "http://localhost:3003",
  };
}

export function createGatewayApp(customConfig?: Partial<GatewayConfig>) {
  const config: GatewayConfig = {
    ...getConfigFromEnv(),
    ...customConfig,
  };

  const circuitBreakers = new ServiceCircuitBreakers(config.circuitBreakerOptions);
  // Brute force guard: 10 failed logins per IP in 5 minutes, and 20 sign-ups per
  // minute. In-memory only; enough while the gateway runs as one process.
  const loginLimiter = createFailureLimiter({ windowMs: 5 * 60_000, max: 10 });
  const registerLimiter = createFailureLimiter({ windowMs: 60_000, max: 20 });
  const inviteLimiter = createFailureLimiter({ windowMs: 60_000, max: 60 });

  // Invite codes are bearer secrets: never let them reach request logs.
  const logPath = (pathname: string): string =>
    pathname.replace(/^(\/api\/invites\/)[^/]+/, "$1:code");

  const getTargetService = (pathname: string): { service: ServiceName; baseUrl: string } | null => {
    if (pathname.startsWith("/api/public/events")) {
      return { service: "event", baseUrl: config.eventServiceUrl };
    }
    if (pathname.startsWith("/api/events")) {
      return { service: "event", baseUrl: config.eventServiceUrl };
    }
    if (
      pathname.startsWith("/api/auth") ||
      pathname.startsWith("/api/users") ||
      pathname.startsWith("/api/orders") ||
      pathname.startsWith("/api/payments") ||
      pathname.startsWith("/api/tickets") ||
      pathname.startsWith("/api/checkins") ||
      pathname.startsWith("/api/invites") ||
      pathname.startsWith("/api/qr")
    ) {
      return { service: "admission", baseUrl: config.admissionServiceUrl };
    }
    if (
      pathname.startsWith("/api/sessions") ||
      pathname.startsWith("/api/polls") ||
      pathname.startsWith("/api/questions") ||
      pathname.startsWith("/api/game")
    ) {
      return { service: "engagement", baseUrl: config.engagementServiceUrl };
    }
    return null;
  };

  const app = new Elysia()
    .use(cors())
    .use(
      jwt({
        name: "jwt",
        secret: config.jwtSecret,
      })
    )
    .get("/health", async () => {
      // Fast probe to downstream services
      const probeService = async (url: string) => {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 600);
          const res = await fetch(`${url}/health`, { signal: controller.signal });
          clearTimeout(timer);
          return res.ok ? "ok" : `degraded_${res.status}`;
        } catch {
          return "unreachable";
        }
      };

      const [eventStatus, admissionStatus, engagementStatus] = await Promise.all([
        probeService(config.eventServiceUrl),
        probeService(config.admissionServiceUrl),
        probeService(config.engagementServiceUrl),
      ]);

      return {
        status: "ok",
        service: "api-gateway",
        timestamp: new Date().toISOString(),
        circuitBreakers: circuitBreakers.getAllStates(),
        downstream: {
          event: eventStatus,
          admission: admissionStatus,
          engagement: engagementStatus,
        },
      };
    })
    // WebSocket proxy to engagement service
    .ws("/ws/*", {
      body: t.Any(),
      async open(ws) {
        // Verify the JWT before opening any upstream connection. Anonymous
        // clients must never be able to join a session, even read-only.
        const data = ws.data as unknown as {
          request: Request;
          jwt?: { verify(token?: string): Promise<unknown> };
        };
        const token = extractWsToken(data.request);
        const payload = token && data.jwt ? await data.jwt.verify(token) : false;
        if (!payload || typeof payload !== "object") {
          ws.close(4401, "UNAUTHORIZED");
          return;
        }

        const path = new URL(ws.data.request.url).pathname;
        const query = new URL(ws.data.request.url).search;
        const upstreamBase = config.engagementServiceUrl.replace(/^http/, "ws");
        const upstreamUrl = `${upstreamBase}${path}${query}`;
        (ws.data as any).messageQueue = [];

        try {
          const upstream = new WebSocket(upstreamUrl);
          (ws.data as any).upstreamWs = upstream;

          upstream.onopen = () => {
            // Never log the full URL: it may contain the access token.
            console.log(`[Gateway WS] Upstream connected for ${path}`);
            const queue: any[] = (ws.data as any).messageQueue || [];
            while (queue.length > 0) {
              const msg = queue.shift();
              upstream.send(typeof msg === "string" ? msg : JSON.stringify(msg));
            }
          };
          upstream.onmessage = (event) => {
            ws.send(event.data);
          };
          upstream.onclose = () => {
            ws.close();
          };
          upstream.onerror = (err) => {
            console.error(`[Gateway WS] Upstream error:`, err);
            ws.close();
          };
        } catch (err) {
          console.error(`[Gateway WS] Failed to connect upstream:`, err);
          ws.close();
        }
      },
      message(ws, msg) {
        const upstream: WebSocket | undefined = (ws.data as any).upstreamWs;
        if (upstream && upstream.readyState === WebSocket.OPEN) {
          upstream.send(typeof msg === "string" ? msg : JSON.stringify(msg));
        } else if (upstream && upstream.readyState === WebSocket.CONNECTING) {
          ((ws.data as any).messageQueue ||= []).push(msg);
        }
      },
      close(ws) {
        const upstream: WebSocket | undefined = (ws.data as any).upstreamWs;
        if (upstream && upstream.readyState === WebSocket.OPEN) {
          upstream.close();
        }
      },
    })
    // All HTTP routes reverse proxy with JWT & Circuit Breaker
    .all("/api/*", async ({ request, jwt, set, server }) => {
      const url = new URL(request.url);
      const target = getTargetService(url.pathname);
      const startedAt = performance.now();
      const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
      // nginx terminates TLS/HTTP in production and forwards the real client
      // address. Trust it only when the socket peer is private (the compose
      // network / loopback); a directly published gateway must not let a
      // caller rotate X-Real-IP to bypass the limiter.
      const socketIp = server?.requestIP?.(request)?.address ?? "";
      const privatePeer =
        !socketIp ||
        /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|::ffff:127\.)/.test(socketIp);
      const clientIp =
        (privatePeer ? request.headers.get("x-real-ip")?.trim() : "") || socketIp || "unknown";
      // Normalize trailing slashes so /api/auth/login/ cannot skip the limiter.
      const pathname = url.pathname.replace(/\/+$/, "") || "/";
      const isLogin = request.method === "POST" && pathname === "/api/auth/login";
      const isRegister = request.method === "POST" && pathname === "/api/auth/register";

      if (isLogin && loginLimiter.blocked(clientIp)) {
        set.status = 429;
        return {
          code: "TOO_MANY_ATTEMPTS",
          message: "Too many failed logins. Try again in a few minutes.",
        };
      }
      if (isRegister && registerLimiter.blocked(clientIp)) {
        set.status = 429;
        return {
          code: "TOO_MANY_ATTEMPTS",
          message: "Too many sign-ups from this network. Try again later.",
        };
      }
      if (isRegister) registerLimiter.record(clientIp);

      if (url.pathname.startsWith("/api/invites")) {
        if (inviteLimiter.blocked(clientIp)) {
          set.status = 429;
          return {
            code: "TOO_MANY_ATTEMPTS",
            message: "Too many invite attempts. Try again in a minute.",
          };
        }
        inviteLimiter.record(clientIp);
      }

      if (!target) {
        set.status = 404;
        console.warn(
          JSON.stringify({
            requestId,
            method: request.method,
            path: logPath(url.pathname),
            status: 404,
            error: "ROUTE_NOT_FOUND",
          })
        );
        return {
          code: "ROUTE_NOT_FOUND",
          message: `No microservice mapped for path: ${url.pathname}`,
        };
      }

      // Security: clone headers and strip untrusted spoofable user headers
      const forwardedHeaders = new Headers(request.headers);
      forwardedHeaders.delete("x-user-id");
      forwardedHeaders.delete("x-user-role");
      forwardedHeaders.delete("host");
      forwardedHeaders.set("x-request-id", requestId);

      // Centralized JWT Verification
      const authHeader = request.headers.get("authorization");
      // The event catalogue is console-only; anonymous access would expose every
      // event and bypass the STAFF/HOST per-event filtering below.
      if (!authHeader && pathname.startsWith("/api/events")) {
        set.status = 401;
        return { code: "UNAUTHORIZED", message: "Authentication is required" };
      }
      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();
        const payload = (await jwt.verify(token)) as Record<string, any> | false;

        if (!payload) {
          set.status = 401;
          set.headers["x-request-id"] = requestId;
          console.warn(
            JSON.stringify({
              requestId,
              method: request.method,
              path: logPath(url.pathname),
              service: target.service,
              status: 401,
              durationMs: Math.round(performance.now() - startedAt),
            })
          );
          return {
            code: "UNAUTHORIZED",
            message: "Invalid or expired token",
          };
        }

        const userId = payload.sub || payload.id || payload.userId;
        const role = payload.role || "ATTENDEE";

        if (userId) {
          forwardedHeaders.set("x-user-id", String(userId));
        }
        if (role) {
          forwardedHeaders.set("x-user-role", String(role));
        }
        // VNPay needs the buyer's IP at checkout creation. Resolve it here once
        // so a client cannot spoof x-forwarded-for past the limiter.
        forwardedHeaders.set("x-forwarded-for", clientIp);
      }

      // Target URL construction
      const targetUrl = new URL(url.pathname + url.search, target.baseUrl).toString();
      const method = request.method;
      const hasBody = method !== "GET" && method !== "HEAD";
      const defaultTimeoutMs = config.circuitBreakerOptions?.timeout || 2000;
      // Order creation, invite redemption, refunds and provider calls can exceed
      // the 2s default. Admission owns the short internal Event timeout; give
      // the user-facing saga the larger budget.
      const longRunning =
        pathname.startsWith("/api/payments") ||
        pathname === "/api/orders" ||
        /^\/api\/orders\/[^/]+\/(cancel|approve-refund)$/.test(pathname) ||
        /^\/api\/invites\/[^/]+\/redeem$/.test(pathname);
      const timeoutMs = longRunning ? 20000 : defaultTimeoutMs;

      const breaker = circuitBreakers.getBreaker(target.service);

      try {
        const upstreamResponse = (await breaker.fire(async () => {
          return await fetch(targetUrl, {
            method,
            headers: forwardedHeaders,
            body: hasBody ? request.body : null,
            signal: AbortSignal.timeout(timeoutMs),
            // @ts-ignore
            duplex: hasBody ? "half" : undefined,
          });
        })) as Response;

        // Forward response status, headers and body
        const responseHeaders = new Headers(upstreamResponse.headers);

        if (isLogin) {
          if (upstreamResponse.status === 401) loginLimiter.record(clientIp);
          else if (upstreamResponse.ok) loginLimiter.reset(clientIp);
        }
        // Clean hop-by-hop headers
        responseHeaders.delete("transfer-encoding");
        responseHeaders.delete("connection");
        responseHeaders.set("x-request-id", requestId);

        set.status = upstreamResponse.status;
        console.log(
          JSON.stringify({
            requestId,
            method,
            path: logPath(url.pathname),
            service: target.service,
            status: upstreamResponse.status,
            durationMs: Math.round(performance.now() - startedAt),
          })
        );
        return new Response(upstreamResponse.body, {
          status: upstreamResponse.status,
          headers: responseHeaders,
        });
      } catch (err: any) {
        const timedOut =
          err?.code === "ETIMEDOUT" || /timed out/i.test(String(err?.message ?? ""));
        const status = timedOut ? 504 : 503;
        set.status = status;
        set.headers["x-request-id"] = requestId;
        console.error(
          JSON.stringify({
            requestId,
            method,
            path: logPath(url.pathname),
            service: target.service,
            status,
            durationMs: Math.round(performance.now() - startedAt),
            error: err?.message || String(err),
          })
        );
        return {
          code: timedOut ? "GATEWAY_TIMEOUT" : "SERVICE_UNAVAILABLE",
          message: timedOut
            ? "Downstream service timed out"
            : "Downstream service unavailable (circuit open or unreachable)",
          service: target.service,
          circuitState: circuitBreakers.getState(target.service),
          error: err?.message || String(err),
        };
      }
    });

  return { app, circuitBreakers, config };
}

// Start standalone server when executed directly
if (import.meta.main) {
  const { app, config } = createGatewayApp();
  app.listen(config.port, () => {
    console.log(`[API Gateway] Listening on http://0.0.0.0:${config.port}`);
    console.log(`- Event Service:       ${config.eventServiceUrl}`);
    console.log(`- Admission Service:   ${config.admissionServiceUrl}`);
    console.log(`- Engagement Service:  ${config.engagementServiceUrl}`);
  });
}
