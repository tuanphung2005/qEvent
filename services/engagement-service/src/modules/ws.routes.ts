import { Elysia, t } from "elysia";
import type { Deps } from "../deps";
import { createJwtAuth } from "../lib/auth";
import { broadcaster } from "../lib/broadcast";
import { AccessError, requireSessionAccess } from "../lib/br6";
import { extractWsToken } from "../lib/ws-token";

type JwtVerifier = {
  verify(token?: string): Promise<unknown>;
};

type AuthenticatedData = {
  authenticated?: boolean;
  userId?: string;
  role?: string;
  authPromise?: Promise<unknown>;
};

async function authenticate(
  ws: { data: unknown }
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const data = ws.data as {
    request?: Request;
    jwtAuth?: JwtVerifier;
    authenticated?: boolean;
    userId?: string;
    role?: string;
  };

  if (!data.request) return { ok: false, reason: "NO_REQUEST" };
  if (!data.jwtAuth) return { ok: false, reason: "NO_VERIFIER" };

  const token = extractWsToken(data.request);
  if (!token) return { ok: false, reason: "NO_TOKEN" };

  const payload = await data.jwtAuth.verify(token);
  if (!payload || typeof payload !== "object") return { ok: false, reason: "INVALID_TOKEN" };

  const claims = payload as { sub?: unknown; id?: unknown; userId?: unknown; role?: unknown };
  const userId = claims.sub ?? claims.id ?? claims.userId;
  if (typeof userId !== "string") return { ok: false, reason: "NO_USER_ID" };

  data.authenticated = true;
  data.userId = userId;
  data.role = typeof claims.role === "string" ? claims.role : "ATTENDEE";
  return { ok: true };
}

function beginAuthentication(
  ws: { data: unknown; close(code: number, reason: string): unknown }
): Promise<void> {
  const data = ws.data as AuthenticatedData;
  data.authPromise = authenticate(ws).then((auth) => {
    data.authenticated = auth.ok;
    if (!auth.ok) {
      ws.close(4401, auth.reason);
    }
  });
  return data.authPromise as Promise<void>;
}

async function waitForAuthentication(ws: { data: unknown }): Promise<boolean> {
  const data = ws.data as AuthenticatedData;
  if (data.authPromise) await data.authPromise;
  return Boolean(data.authenticated);
}

export function wsRoutes(deps: Deps, jwtSecret: string) {
  return new Elysia()
    .use(createJwtAuth(jwtSecret))
    .ws("/ws/qa", {
      body: t.Object({
        type: t.String(),
        sessionId: t.Optional(t.String()),
      }),
      async open(ws) {
        await beginAuthentication(ws);
      },
      async message(ws, message) {
        // The client may send JOIN before the async verification finishes.
        if (!(await waitForAuthentication(ws))) {
          return;
        }

        if (message.type === "PING") {
          ws.send(JSON.stringify({ type: "PONG" }));
          return;
        }

        if (message.type === "JOIN_SESSION" && message.sessionId) {
          const data = ws.data as AuthenticatedData;
          if (data.role === "HOST" && data.userId) {
            try {
              const session = await deps.eventClient.getSession(message.sessionId, data.userId);
              if (!session.hostAssigned) {
                ws.send(
                  JSON.stringify({
                    type: "ERROR",
                    code: "EVENT_NOT_ASSIGNED",
                    message: "Host is not assigned to this event",
                  })
                );
                return;
              }
            } catch {
              ws.send(
                JSON.stringify({
                  type: "ERROR",
                  code: "EVENT_SERVICE_UNAVAILABLE",
                  message: "Cannot verify host assignment",
                })
              );
              return;
            }
          }

          if (data.role === "ATTENDEE" && data.userId) {
            try {
              await requireSessionAccess(deps, data.userId, message.sessionId);
            } catch (error) {
              const code = error instanceof AccessError ? error.code : "SESSION_UNAVAILABLE";
              ws.send(JSON.stringify({ type: "ERROR", code }));
              return;
            }
          }

          // A socket has exactly one room: leaving the previous one prevents
          // duplicate frames and unbounded stale subscriptions after switches.
          const socketData = ws.data as any;
          socketData._unsubscribeQa?.();
          socketData._unsubscribeQa = broadcaster.subscribeQa(message.sessionId, {
            send: (message: string) => ws.send(message),
          });
          ws.send(JSON.stringify({ type: "JOINED_SESSION", sessionId: message.sessionId }));
        }
      },
      close(ws) {
        if (typeof (ws.data as any)._unsubscribeQa === "function") {
          (ws.data as any)._unsubscribeQa();
        }
      },
    })
    .ws("/ws/game", {
      body: t.Object({
        type: t.String(),
        gameId: t.Optional(t.String()),
      }),
      async open(ws) {
        await beginAuthentication(ws);
      },
      async message(ws, message) {
        if (!(await waitForAuthentication(ws))) {
          return;
        }

        if (message.type === "PING") {
          ws.send(JSON.stringify({ type: "PONG" }));
          return;
        }

        if (message.type === "JOIN_GAME" && message.gameId) {
          const game = await deps.prisma.quizGame.findUnique({
            where: { id: message.gameId },
          });
          if (!game) {
            ws.send(JSON.stringify({ type: "ERROR", error: "GAME_NOT_FOUND" }));
            return;
          }

          const data = ws.data as AuthenticatedData;
          if (data.role === "HOST" && data.userId) {
            try {
              const session = await deps.eventClient.getSession(game.sessionId, data.userId);
              if (!session.hostAssigned) {
                ws.send(
                  JSON.stringify({
                    type: "ERROR",
                    code: "EVENT_NOT_ASSIGNED",
                    message: "Host is not assigned to this event",
                  })
                );
                return;
              }
            } catch {
              ws.send(
                JSON.stringify({
                  type: "ERROR",
                  code: "EVENT_SERVICE_UNAVAILABLE",
                  message: "Cannot verify host assignment",
                })
              );
              return;
            }
          }

          if (data.role === "ATTENDEE" && data.userId) {
            try {
              await requireSessionAccess(deps, data.userId, game.sessionId);
            } catch (error) {
              const code = error instanceof AccessError ? error.code : "SESSION_UNAVAILABLE";
              ws.send(JSON.stringify({ type: "ERROR", code }));
              return;
            }
          }

          const socketData = ws.data as any;
          socketData._unsubscribeGame?.();
          socketData._unsubscribeGame = broadcaster.subscribeGame(message.gameId, {
            send: (message: string) => ws.send(message),
          });
          ws.send(
            JSON.stringify({
              type: "JOINED_GAME",
              gameId: message.gameId,
              status: game.status,
              currentQuestionIndex: game.currentQuestionIndex,
            })
          );
        } else if (message.type === "SUBMIT_ANSWER") {
          ws.send(
            JSON.stringify({
              type: "ERROR",
              code: "WS_SUBMIT_DEPRECATED",
              message: "Submit answers via authenticated REST POST /api/game/:gameId/answer",
            })
          );
        }
      },
      close(ws) {
        if (typeof (ws.data as any)._unsubscribeGame === "function") {
          (ws.data as any)._unsubscribeGame();
        }
      },
    });
}
