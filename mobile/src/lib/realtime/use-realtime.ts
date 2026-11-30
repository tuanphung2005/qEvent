import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { addNetworkStateListener } from 'expo-network';

import { getToken } from '@/auth/token-store';
import { WS_BASE_URL } from '@/api/env';

const RECONNECT_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 16_000, 30_000];
const FALLBACK_AFTER_MS = 30_000;
const POLL_INTERVAL_MS = 5_000;
const HEARTBEAT_MS = 25_000;

export type RealtimeStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'polling';

type UseRealtimeOptions = {
  /** Gateway path, e.g. `/ws/qa` or `/ws/game`. */
  path: string;
  enabled: boolean;
  /** Reconnect when this changes (sessionId / gameId), so JOIN targets the new room. */
  joinKey?: string;
  /** Message sent right after the socket opens (JOIN_SESSION / JOIN_GAME). */
  join?: () => Record<string, unknown> | null;
  onEvent: (payload: unknown) => void;
  /** Polling fallback while the socket cannot connect. */
  onPoll?: () => void;
  /** One refetch after a reconnect so missed events are reconciled. */
  onReconnect?: () => void;
};

export function useRealtime({
  path,
  enabled,
  joinKey,
  join,
  onEvent,
  onPoll,
  onReconnect,
}: UseRealtimeOptions): RealtimeStatus {
  const [status, setStatus] = useState<RealtimeStatus>('idle');

  const onEventRef = useRef(onEvent);
  const onPollRef = useRef(onPoll);
  const onReconnectRef = useRef(onReconnect);
  const joinRef = useRef(join);

  useEffect(() => {
    onEventRef.current = onEvent;
    onPollRef.current = onPoll;
    onReconnectRef.current = onReconnect;
    joinRef.current = join;
  });

  useEffect(() => {
    if (!enabled) return;

    let disposed = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let pollFallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    let connectionId = 0;
    let hasOpened = false;
    let online = true;

    const clearConnectionTimers = () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      reconnectTimer = null;
      heartbeatTimer = null;
      fallbackTimer = null;
    };

    const clearTimers = () => {
      clearConnectionTimers();
      if (pollTimer) clearInterval(pollTimer);
      if (pollFallbackTimer) clearTimeout(pollFallbackTimer);
      pollTimer = null;
      pollFallbackTimer = null;
    };

    const stopPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      if (pollFallbackTimer) clearTimeout(pollFallbackTimer);
      pollTimer = null;
      pollFallbackTimer = null;
    };

    const startPolling = () => {
      if (pollFallbackTimer) clearTimeout(pollFallbackTimer);
      pollFallbackTimer = null;
      if (pollTimer || disposed || !online) return;
      setStatus('polling');
      onPollRef.current?.();
      pollTimer = setInterval(() => onPollRef.current?.(), POLL_INTERVAL_MS);
    };

    const scheduleReconnect = () => {
      if (disposed) return;
      if (!online) {
        setStatus('idle');
        return;
      }
      const base = RECONNECT_DELAYS_MS[Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)];
      const jitter = Math.floor(Math.random() * 400);
      attempt += 1;
      setStatus('reconnecting');
      reconnectTimer = setTimeout(connect, base + jitter);
    };

    async function connect() {
      if (disposed || !online) return;
      const connection = ++connectionId;
      clearConnectionTimers();
      setStatus(hasOpened ? 'reconnecting' : 'connecting');

      const token = await getToken();
      if (!token || disposed || connection !== connectionId) return;

      const separator = path.includes('?') ? '&' : '?';
      const url = `${WS_BASE_URL}${path}${separator}token=${encodeURIComponent(token)}`;

      // A resumed app can find an older handshake still connecting. Drop it so
      // its callbacks cannot race the socket we are about to open.
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        socket.close();
        socket = null;
      }

      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
        socket = ws;
      } catch {
        startPolling();
        scheduleReconnect();
        return;
      }

      fallbackTimer = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          startPolling();
        }
      }, FALLBACK_AFTER_MS);

      ws.onopen = () => {
        if (disposed || socket !== ws) return;
        attempt = 0;
        const isReconnect = hasOpened;
        hasOpened = true;
        stopPolling();
        if (fallbackTimer) clearTimeout(fallbackTimer);
        fallbackTimer = null;
        setStatus('open');

        const joinMessage = joinRef.current?.();
        if (joinMessage) ws.send(JSON.stringify(joinMessage));

        heartbeatTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'PING' }));
          }
        }, HEARTBEAT_MS);

        if (isReconnect) onReconnectRef.current?.();
      };

      ws.onmessage = (event) => {
        if (disposed || socket !== ws) return;
        try {
          onEventRef.current(JSON.parse(String(event.data)));
        } catch {
          // Ignore non-JSON frames; the server only sends JSON today.
        }
      };

      ws.onerror = () => {
        ws.close();
      };

      ws.onclose = () => {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        heartbeatTimer = null;
        if (disposed || socket !== ws) return;
        socket = null;
        // Polling starts only after 30s without a live socket. Retrying every
        // 5s from the first drop would multiply load across the whole room.
        if (online && !pollTimer && !pollFallbackTimer) {
          pollFallbackTimer = setTimeout(startPolling, FALLBACK_AFTER_MS);
        }
        scheduleReconnect();
      };
    }

    connect();

    const networkSubscription = addNetworkStateListener((state) => {
      if (disposed) return;
      const nextOnline =
        state.isConnected !== false && state.isInternetReachable !== false;
      if (nextOnline === online) return;
      online = nextOnline;

      if (!online) {
        stopPolling();
        socket?.close();
        return;
      }

      attempt = 0;
      connect();
    });

    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active' && online && socket?.readyState !== WebSocket.OPEN && !disposed) {
        attempt = 0;
        connect();
      }
    });

    return () => {
      disposed = true;
      clearTimers();
      subscription.remove();
      networkSubscription.remove();
      socket?.close();
      socket = null;
    };
  }, [enabled, path, joinKey]);

  return enabled ? status : 'idle';
}
