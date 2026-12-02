import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toApiError } from "@/lib/api/errors";
import { formatDateShort, formatRange } from "@/lib/format/date";
import { statusLabel, statusTone, statusToneClass } from "@/lib/format/status-label";
import { routes } from "@/lib/routes";
import { CalendarDays, MapPin, Ticket as TicketIcon } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAttendeeEvents, useMyTickets } from "../api";

export function MyTicketsPage() {
  const tickets = useMyTickets();
  const events = useAttendeeEvents((tickets.data ?? []).map((ticket) => ticket.eventId));
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const loading = tickets.isLoading || (events.isLoading && (tickets.data?.length ?? 0) > 0);

  const openCode = () => {
    const value = code.trim();
    if (value) navigate(routes.join(value));
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-display text-foreground">Vé của tôi</h1>
        <p className="text-sm text-muted-foreground">
          Mở mã QR tại cổng và tham gia hoạt động trong các phiên bạn đã check-in.
        </p>
      </header>

      <Card>
        <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field>
              <FieldLabel htmlFor="invite-code">Có mã mời?</FieldLabel>
              <Input
                id="invite-code"
                className="mt-1.5"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Dán mã mời từ ban tổ chức"
                autoComplete="off"
              />
            </Field>
          </div>
          <Button variant="secondary" disabled={!code.trim()} onClick={openCode}>
            Mở lời mời
          </Button>
        </CardContent>
      </Card>

      {tickets.isError ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-title text-foreground">Không tải được vé</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {toApiError(tickets.error).message}
            </p>
            <Button variant="secondary" className="mt-4" onClick={() => void tickets.refetch()}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      ) : loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <Skeleton key={item} className="h-[172px] rounded-card" />
          ))}
        </div>
      ) : (tickets.data?.length ?? 0) === 0 ? (
        <Card>
          <Empty className="p-10">
            <EmptyHeader>
              <EmptyTitle>Chưa có vé nào</EmptyTitle>
              <EmptyDescription>
                Vé xuất hiện sau khi bạn nhận lời mời hoặc hoàn tất đơn vé. Mã mời nằm trong email
                hoặc tin nhắn từ ban tổ chức.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {tickets.data?.map((ticket) => {
            const event = events.byId.get(ticket.eventId);
            return (
              <li key={ticket.id}>
                <Link
                  to={routes.myTicket(ticket.id)}
                  className="group block h-full rounded-card border border-card-border bg-card p-4 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="truncate text-title text-foreground">
                        {event?.name ?? "Đang tải sự kiện…"}
                      </p>
                      <p className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{event?.venue ?? "—"}</span>
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={statusToneClass(statusTone(ticket.status))}
                    >
                      {statusLabel(ticket.status)}
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="size-3.5" aria-hidden="true" />
                        {event ? formatRange(event.startTime, event.endTime) : "—"}
                      </span>
                      <span>Nhận vé {formatDateShort(ticket.createdAt)}</span>
                    </div>
                    <span className="text-sm font-semibold text-primary group-hover:underline">
                      Mở vé
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <TicketIcon className="size-4" aria-hidden="true" />
        Vé chỉ dùng được khi đơn đã xác nhận. Mã QR đổi mỗi 30 giây.
      </p>
    </div>
  );
}
