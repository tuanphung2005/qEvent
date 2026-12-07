import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useEventContext } from "@/lib/event-context";
import { useRealtime } from "@/lib/realtime/useRealtime";
import { routes } from "@/lib/routes";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, AlertTriangle, CheckCircle2, HelpCircle, Radio } from "lucide-react";
import { useCallback, useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate, useParams } from "react-router";

export function EngagementShell() {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { event, events, setEventId, isLoading: eventLoading } = useEventContext();

  // The route's session is authoritative. Prefer the event that owns it over
  // the stored/default event, otherwise a presenter deep link to event B can
  // render event A's tabs while the page and URL target B.
  const sessionOwner = sessionId
    ? (events.find((item) => item.sessions.some((session) => session.id === sessionId)) ?? null)
    : null;
  const sessionEvent = sessionOwner ?? event ?? null;
  const sessions = sessionEvent?.sessions ?? [];

  useEffect(() => {
    if (!sessionId || !sessionOwner) return;
    if (event?.id !== sessionOwner.id) setEventId(sessionOwner.id);
  }, [sessionId, sessionOwner, event?.id, setEventId]);
  const activeSession = sessionId
    ? (sessions.find((session) => session.id === sessionId) ?? null)
    : (sessions[0] ?? null);

  // Frames carry no payload the console renders directly: invalidate the query
  // cache and let TanStack Query refetch once. Without this the console showed
  // "Realtime đã kết nối" while Q&A rows and poll counts stayed frozen, because
  // the child pages disable polling whenever the socket is open.
  const queryClient = useQueryClient();
  const invalidateEngagement = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["engagement"] });
    void queryClient.invalidateQueries({ queryKey: ["game"] });
  }, [queryClient]);

  const { status: realtimeStatus } = useRealtime(
    activeSession ? { channel: "qa", sessionId: activeSession.id } : null,
    { onMessage: invalidateEngagement, onReconnect: invalidateEngagement },
  );

  // Sync route param when activeSession changes or is missing
  useEffect(() => {
    if (!sessionId && activeSession) {
      navigate(routes.engagement(activeSession.id, "qa"), { replace: true });
    }
  }, [sessionId, activeSession, navigate]);

  const currentTab = location.pathname.endsWith("/polls")
    ? "polls"
    : location.pathname.endsWith("/quiz")
      ? "quiz"
      : "qa";

  if (eventLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (sessionId && sessions.length > 0 && !sessions.some((session) => session.id === sessionId)) {
    return (
      <div className="p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Không tìm thấy phiên</EmptyTitle>
            <EmptyDescription>
              Phiên này không tồn tại hoặc đã bị xoá. Chọn lại từ danh sách bên dưới.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
        <div className="mt-4 flex justify-center">
          <Button asChild variant="secondary">
            <Link to={routes.engagement(activeSession?.id ?? sessions[0].id, "qa")}>
              Mở phiên gần nhất
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Chưa có phiên tương tác</EmptyTitle>
            <EmptyDescription>
              Sự kiện này chưa có phiên thuyết trình nào được thiết lập. Hãy tạo phiên trong quản lý
              sự kiện.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Top Header & Session Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-display text-foreground">Tương tác trực tiếp</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý Q&amp;A, Khảo sát và Quiz theo thời gian thực
          </p>
        </div>

        {/* Realtime Status Banner */}
        <div className="flex items-center gap-2">
          {realtimeStatus === "open" && (
            <Badge variant="secondary" className="h-9 gap-1.5 bg-success-subtle text-success">
              <CheckCircle2 className="size-4" />
              <span>Realtime đã kết nối</span>
            </Badge>
          )}
          {(realtimeStatus === "connecting" || realtimeStatus === "reconnecting") && (
            <Badge variant="secondary" className="h-9 gap-1.5 bg-warning-subtle text-warning">
              <Radio className="size-4 animate-pulse" />
              <span>Đang kết nối lại...</span>
            </Badge>
          )}
          {(realtimeStatus === "fallback" || realtimeStatus === "offline") && (
            <Badge
              variant="secondary"
              className="h-9 gap-1.5 bg-destructive-subtle text-destructive"
            >
              <AlertTriangle className="size-4" />
              <span>Chuyển sang Polling</span>
            </Badge>
          )}
        </div>
      </div>

      {/* Session Switcher Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <span className="shrink-0 text-sm font-medium text-muted-foreground">Phiên:</span>
        {sessions.map((s) => {
          const isSelected = s.id === activeSession?.id;
          return (
            <Button
              key={s.id}
              variant={isSelected ? "default" : "secondary"}
              size="sm"
              className="h-9 shrink-0 gap-2"
              asChild
            >
              <Link to={routes.engagement(s.id, currentTab)}>
                {s.isLive && <span className="size-2 rounded-full bg-success animate-pulse" />}
                <span className="truncate max-w-[200px]">{s.title}</span>
              </Link>
            </Button>
          );
        })}
      </div>

      {/* Session Info Card */}
      {activeSession && (
        <Card className="bg-card shadow-sm">
          <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">{activeSession.title}</span>
                {activeSession.isLive ? (
                  <Badge variant="secondary" className="bg-success-subtle text-success">
                    Đang diễn ra
                  </Badge>
                ) : (
                  <Badge variant="secondary">Chưa bắt đầu</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">Diễn giả: {activeSession.speaker}</p>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-secondary p-1 sm:gap-2">
              <Button
                variant={currentTab === "qa" ? "default" : "ghost"}
                size="sm"
                className="h-8 gap-1.5"
                asChild
              >
                <Link to={routes.engagement(activeSession.id, "qa")}>
                  <HelpCircle className="size-4" />
                  <span>Hỏi &amp; Đáp</span>
                </Link>
              </Button>
              <Button
                variant={currentTab === "polls" ? "default" : "ghost"}
                size="sm"
                className="h-8 gap-1.5"
                asChild
              >
                <Link to={routes.engagement(activeSession.id, "polls")}>
                  <Activity className="size-4" />
                  <span>Bình chọn</span>
                </Link>
              </Button>
              <Button
                variant={currentTab === "quiz" ? "default" : "ghost"}
                size="sm"
                className="h-8 gap-1.5"
                asChild
              >
                <Link to={routes.engagement(activeSession.id, "quiz")}>
                  <Radio className="size-4" />
                  <span>Quiz Trắc nghiệm</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feature Content Outlet */}
      <div>
        <Outlet context={{ activeSession, realtimeStatus }} />
      </div>
    </div>
  );
}
