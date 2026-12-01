import type { HostEvent, HostSession } from './api';

const WEB_BASE_URL = process.env.EXPO_PUBLIC_WEB_BASE_URL?.trim().replace(/\/+$/, '') ?? '';

/**
 * The mobile env only exposes the API origin, so the web console origin is
 * opt-in. When it is absent the screen shows the canonical path instead of a
 * link that would land on the gateway and 404.
 */
export function presenterUrl(sessionId: string): string | null {
  if (!WEB_BASE_URL) return null;
  return `${WEB_BASE_URL}/present/${encodeURIComponent(sessionId)}`;
}

export function presenterPath(sessionId: string): string {
  return `/present/${encodeURIComponent(sessionId)}`;
}

export function hostErrorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

export function routeParam(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : (value?.[0] ?? '');
}

/** Live sessions first, then the backend's schedule order. */
export function eventSessions(event: HostEvent | undefined): HostSession[] {
  if (!event) return [];
  return [...event.sessions].sort((a, b) => {
    if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
    return Date.parse(a.startTime) - Date.parse(b.startTime);
  });
}

export function firstHostSession(event: HostEvent | undefined): HostSession | null {
  return eventSessions(event)[0] ?? null;
}

export function findEventForSession(
  events: HostEvent[] | undefined,
  sessionId: string
): HostEvent | null {
  if (!events || !sessionId) return null;
  return events.find((event) => event.sessions.some((session) => session.id === sessionId)) ?? null;
}

export function liveSessionCount(event: HostEvent | undefined): number {
  return event?.sessions.filter((session) => session.isLive).length ?? 0;
}

export function totalLiveSessionCount(events: HostEvent[] | undefined): number {
  return events?.reduce((sum, event) => sum + liveSessionCount(event), 0) ?? 0;
}
