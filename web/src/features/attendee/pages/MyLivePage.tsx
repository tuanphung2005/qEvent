import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRange } from "@/lib/format/date";
import { routes } from "@/lib/routes";
import { BarChart3, MessageCircle, Radio, Trophy } from "lucide-react";
import { Link } from "react-router";
import { useAttendeeEvents, useMyTickets } from "../api";

export function MyLivePage() {
  const tickets = useMyTickets();
  const checkedIn = (tickets.data ?? []).filter((ticket) => ticket.status === "CHECKED_IN");
  const events = useAttendeeEvents(checkedIn.map((ticket) => ticket.eventId));

  const sessions = new Map<
    string,
    {
      id: string;
      title: string;
      speaker: string;
      startTime: string;
      endTime: string;
      eventName: string;
    }
  >();

  for (const ticket of checkedIn) {
    const event = events.byId.get(ticket.eventId);
    for (const session of event?.sessions ?? []) {
      if (session.isLive && !sessions.has(session.id)) {
        sessions.set(session.id, { ...session, eventName: event?.name ?? "Sự kiện" });
      }
    }
  }

  const loading = tickets.isLoading || (events.isLoading && checkedIn.length > 0);
  const rows = Array.from(sessions.values());

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-display text-foreground">Đang diễn ra</h1>
        <p className="text-sm text-muted-foreground">
          Hỏi đáp, bình chọn và quiz trong các phiên của sự kiện bạn đã check-in.
        </p>
      </header>

      {tickets.isError ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-title text-foreground">Không tải được phiên live</p>
            <p className="mt-1 text-sm text-muted-foreground">Kiểm tra kết nối rồi thử lại.</p>
            <Button variant="secondary" className="mt-4" onClick={() => void tickets.refetch()}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      ) : loading ? (
        <div className="grid gap-3">
          <Skeleton className="h-[164px] rounded-card" />
          <Skeleton className="h-[164px] rounded-card" />
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <Empty className="p-10">
            <EmptyHeader>
              <EmptyTitle>Chưa có phiên nào đang live</EmptyTitle>
              <EmptyDescription>
                {checkedIn.length === 0
                  ? "Bạn cần check-in tại cổng trước khi vào phần tương tác."
                  : "Ban tổ chức chưa mở phiên live. Quay lại khi chương trình bắt đầu."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((session) => (
            <li key={session.id}>
              <Card>
                <CardContent className="flex flex-col gap-4 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-col gap-1">
                      <p className="text-label uppercase text-muted-foreground">
                        {session.eventName}
                      </p>
                      <p className="text-title text-foreground">{session.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {session.speaker} · {formatRange(session.startTime, session.endTime)}
                      </p>
                    </div>
                    <Badge variant="secondary" className="gap-1.5">
                      <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                      Đang live
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Button asChild variant="secondary" className="h-10 gap-1.5 px-2">
                      <Link to={routes.myLiveSession(session.id, "qa")}>
                        <MessageCircle className="size-4" aria-hidden="true" />
                        Hỏi đáp
                      </Link>
                    </Button>
                    <Button asChild variant="secondary" className="h-10 gap-1.5 px-2">
                      <Link to={routes.myLiveSession(session.id, "polls")}>
                        <BarChart3 className="size-4" aria-hidden="true" />
                        Bình chọn
                      </Link>
                    </Button>
                    <Button asChild variant="secondary" className="h-10 gap-1.5 px-2">
                      <Link to={routes.myLiveSession(session.id, "quiz")}>
                        <Trophy className="size-4" aria-hidden="true" />
                        Quiz
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Radio className="size-3.5" aria-hidden="true" />
        Danh sách tự làm mới mỗi 15 giây.
      </p>
    </div>
  );
}
