import { QrImage } from "@/components/qr-image";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useQrToken } from "@/features/tickets/api";
import { toApiError } from "@/lib/api/errors";
import { formatDate, formatRange } from "@/lib/format/date";
import { statusLabel, statusTone, statusToneClass } from "@/lib/format/status-label";
import { routes } from "@/lib/routes";
import { ArrowLeft, Clock3, ShieldCheck } from "lucide-react";
import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { useAttendeeEvent, useMyTicket } from "../api";

export function MyTicketPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const ticketQuery = useMyTicket(ticketId);
  const qr = useQrToken(ticketId);
  const detail = ticketQuery.data;
  const ticket = detail?.ticket;
  const eventQuery = useAttendeeEvent(ticket?.eventId);

  useEffect(() => {
    if (!qr.data) return;
    const timer = window.setTimeout(() => qr.reset(), qr.data.expiresIn * 1000);
    return () => window.clearTimeout(timer);
  }, [qr.data, qr.reset]);

  const back = (
    <Link
      to={routes.myTickets()}
      className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Vé của tôi
    </Link>
  );

  if (ticketQuery.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-[420px] rounded-card" />
      </div>
    );
  }

  if (ticketQuery.isError || !ticket) {
    const error = ticketQuery.isError ? toApiError(ticketQuery.error) : null;
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Card>
          <Empty className="p-10">
            <EmptyHeader>
              <EmptyTitle>
                {error?.status === 404 ? "Không tìm thấy vé" : "Không mở được vé"}
              </EmptyTitle>
              <EmptyDescription>
                {error?.status === 403
                  ? "Vé này thuộc tài khoản khác."
                  : (error?.message ?? "Vé có thể đã bị huỷ hoặc đường dẫn chưa đúng.")}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      </div>
    );
  }

  const event = eventQuery.data;
  const qrError = qr.isError ? toApiError(qr.error) : null;

  return (
    <div className="flex flex-col gap-4">
      {back}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-display text-foreground">{event?.name ?? "Vé của bạn"}</h1>
          <p className="text-sm text-muted-foreground">
            {event
              ? `${event.venue} · ${formatRange(event.startTime, event.endTime)}`
              : "Đang tải sự kiện…"}
          </p>
        </div>
        <Badge variant="secondary" className={statusToneClass(statusTone(ticket.status))}>
          {statusLabel(ticket.status)}
        </Badge>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-title">Mã QR vào cổng</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 py-2">
          {qr.data ? (
            <>
              <QrImage value={qr.data.qrToken} size={360} className="h-auto w-full max-w-[360px]" />
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock3 className="size-4" aria-hidden="true" />
                Mã hết hạn sau {qr.data.expiresIn} giây; bấm Hiện mã QR để lấy mã mới. Chỉ đưa mã
                cho nhân sự ở cổng.
              </p>
            </>
          ) : (
            <div className="flex w-full flex-col items-center gap-3 py-8">
              <div className="flex size-16 items-center justify-center rounded-full bg-secondary">
                <ShieldCheck className="size-7 text-muted-foreground" aria-hidden="true" />
              </div>
              <p className="max-w-[360px] text-center text-sm text-muted-foreground">
                Mã QR chỉ hiện khi bạn bấm nút. Mã gắn với vé này và tự hết hạn sau 30 giây.
              </p>
              <Button
                size="lg"
                className="min-w-[200px]"
                disabled={qr.isPending}
                onClick={() => qr.mutate()}
              >
                {qr.isPending ? "Đang tạo mã…" : "Hiện mã QR"}
              </Button>
            </div>
          )}

          {qrError ? (
            <Alert variant="destructive" className="w-full">
              <AlertTitle>Chưa tạo được mã QR</AlertTitle>
              <AlertDescription>
                {qrError.status === 409
                  ? "Vé này không dùng được để vào cổng. Kiểm tra trạng thái vé."
                  : qrError.message}
              </AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      <section className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <p className="text-label uppercase text-muted-foreground">Người sở hữu</p>
            <p className="text-title text-foreground">{ticket.attendee.fullName}</p>
            <p className="text-sm text-muted-foreground">{ticket.attendee.email}</p>
            {ticket.holderName && ticket.holderName !== ticket.attendee.fullName ? (
              <p className="mt-1 text-sm text-foreground">
                Người nhận vé: {ticket.holderName}
                {ticket.holderEmail ? ` · ${ticket.holderEmail}` : ""}
              </p>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <p className="text-label uppercase text-muted-foreground">Soát vé</p>
            <p className="text-title text-foreground">
              {ticket.checkedInAt ? "Đã soát" : "Chưa soát"}
            </p>
            <p className="text-sm text-muted-foreground">
              {ticket.checkedInAt
                ? formatDate(ticket.checkedInAt)
                : "Đưa mã QR cho nhân sự tại cổng."}
            </p>
          </CardContent>
        </Card>
      </section>

      <p className="text-xs text-muted-foreground">
        Không chụp màn hình hoặc chia sẻ mã. Mã QR là chìa khoá vào cổng và thay đổi liên tục.
      </p>
    </div>
  );
}
