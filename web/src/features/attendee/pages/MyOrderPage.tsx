import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { toApiError } from "@/lib/api/errors";
import { formatDate, formatDateShort, formatRange } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { statusLabel, statusTone, statusToneClass } from "@/lib/format/status-label";
import { routes } from "@/lib/routes";
import { ArrowLeft, Clock3, CreditCard, Ticket } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useAttendeeEvent, useCancelOrder, useMyOrder, useRefundQuote } from "../api";
import { formatCountdown, useCountdown } from "../countdown";

const METHOD_LABEL: Record<string, string> = {
  PAYOS: "Chuyển khoản QR (PayOS)",
  MOMO: "MoMo",
};

export function MyOrderPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const orderQuery = useMyOrder(orderId);
  const detail = orderQuery.data;
  const order = detail?.order;
  const eventQuery = useAttendeeEvent(order?.eventId);
  const event = eventQuery.data;
  const [cancelOpen, setCancelOpen] = useState(false);
  const quote = useRefundQuote(orderId, cancelOpen);
  const cancel = useCancelOrder(orderId);
  const seconds = useCountdown(order?.status === "PENDING_PAYMENT" ? order.expiresAt : null);
  const returned = searchParams.get("payment") === "return";
  const error = orderQuery.isError ? toApiError(orderQuery.error) : null;

  const back = (
    <Link
      to={routes.myOrders()}
      className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Đơn hàng
    </Link>
  );

  if (orderQuery.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-[360px] rounded-card" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Card>
          <Empty className="p-10">
            <EmptyHeader>
              <EmptyTitle>Không mở được đơn hàng</EmptyTitle>
              <EmptyDescription>
                {error?.status === 404
                  ? "Đơn không tồn tại hoặc thuộc tài khoản khác."
                  : (error?.message ?? "Thử lại sau ít phút.")}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      </div>
    );
  }

  const quoteError = quote.isError ? toApiError(quote.error) : null;
  const canPay = order.status === "PENDING_PAYMENT" && Boolean(detail?.payment?.checkoutUrl);
  const canCancel =
    order.status === "PENDING_PAYMENT" ||
    order.status === "PENDING" ||
    order.status === "CONFIRMED";

  return (
    <div className="flex flex-col gap-4">
      {back}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-display text-foreground">
            {event?.name ?? `Đơn ${order.id.slice(0, 8)}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            {event
              ? `${event.venue} · ${formatRange(event.startTime, event.endTime)}`
              : "Đang tải sự kiện…"}
          </p>
        </div>
        <Badge variant="secondary" className={statusToneClass(statusTone(order.status))}>
          {statusLabel(order.status)}
        </Badge>
      </header>

      {returned && order.status === "PENDING_PAYMENT" ? (
        <Alert>
          <Clock3 />
          <AlertTitle>Đang xác nhận thanh toán</AlertTitle>
          <AlertDescription>
            Hệ thống tự kiểm tra mỗi 5 giây. Trạng thái chỉ đổi khi cổng thanh toán xác nhận.
          </AlertDescription>
        </Alert>
      ) : null}

      {order.status === "PENDING_PAYMENT" ? (
        <Alert>
          <Clock3 />
          <AlertTitle>Giữ chỗ còn {formatCountdown(seconds)}</AlertTitle>
          <AlertDescription>
            Thanh toán trước khi đồng hồ về 00:00, nếu không đơn sẽ tự huỷ và nhả chỗ.
          </AlertDescription>
        </Alert>
      ) : null}

      {order.status === "REFUND_PENDING" ? (
        <Alert>
          <CreditCard />
          <AlertTitle>Đang chờ hoàn tiền</AlertTitle>
          <AlertDescription>
            Hoàn tiền chưa hoàn tất. Ban tổ chức xử lý trên trang đơn hàng; với PayOS, ban tổ chức
            chuyển khoản cho khách rồi xác nhận.
          </AlertDescription>
        </Alert>
      ) : null}

      {order.failureCode &&
      order.status !== "CONFIRMED" &&
      order.failureCode !== "USER_CANCELLED" &&
      order.failureCode !== "PAYMENT_EXPIRED" ? (
        <Alert variant="destructive">
          <AlertTitle>Đơn gặp lỗi khi xử lý</AlertTitle>
          <AlertDescription>Mã lỗi {order.failureCode}.</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-title">Thanh toán</CardTitle>
          <CardDescription>
            {METHOD_LABEL[order.paymentMethod ?? ""] ?? "Chưa chọn phương thức"} ·{" "}
            {formatMoney(order.totalAmount)}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted-foreground">Số vé</dt>
            <dd className="text-right tabular-nums text-foreground">{order.quantity}</dd>
            <dt className="text-muted-foreground">Nguồn</dt>
            <dd className="text-right text-foreground">
              {order.source === "INVITE" ? "Lời mời 0đ" : "Mua vé"}
            </dd>
            <dt className="text-muted-foreground">Tạo lúc</dt>
            <dd className="text-right text-foreground">{formatDate(order.createdAt)}</dd>
            {order.refundAmount != null ? (
              <>
                <dt className="text-muted-foreground">Đã hoàn</dt>
                <dd className="text-right tabular-nums text-foreground">
                  {formatMoney(order.refundAmount)}
                </dd>
              </>
            ) : null}
          </dl>

          {canPay ? (
            <Button asChild size="lg" className="w-full">
              <a href={detail?.payment?.checkoutUrl ?? "#"}>Thanh toán ngay</a>
            </Button>
          ) : null}

          {canCancel ? (
            <Button variant="secondary" className="w-full" onClick={() => setCancelOpen(true)}>
              {order.status === "CONFIRMED" ? "Huỷ & hoàn vé" : "Huỷ đơn"}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-title">Vé trong đơn</CardTitle>
          <CardDescription>{order.tickets.length} vé</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {order.tickets.length === 0 ? (
            <p className="text-sm text-muted-foreground">Vé được phát hành sau khi thanh toán.</p>
          ) : (
            order.tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-card-border p-3"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-sm text-foreground">
                    {ticket.id.slice(0, 12)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {ticket.checkedInAt
                      ? `Đã soát ${formatDateShort(ticket.checkedInAt)}`
                      : "Chưa soát"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className={statusToneClass(statusTone(ticket.status))}>
                    {statusLabel(ticket.status)}
                  </Badge>
                  {ticket.status === "PAID" || ticket.status === "CHECKED_IN" ? (
                    <Button asChild size="sm" variant="ghost">
                      <Link to={routes.myTicket(ticket.id)}>
                        <Ticket className="size-4" aria-hidden="true" />
                        Mở vé
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {order.status === "CONFIRMED" ? "Huỷ và hoàn vé?" : "Huỷ đơn?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {order.status === "CONFIRMED"
                ? "Hệ thống tính mức hoàn theo thời điểm huỷ so với giờ khai mạc. Vé sẽ bị khoá ngay."
                : "Chỗ đang giữ sẽ được nhả về cho khách khác."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {order.status === "CONFIRMED" ? (
            quote.isLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : quote.data ? (
              <div className="rounded-card bg-muted p-3 text-sm">
                <p className="text-foreground">
                  Mức hoàn: <strong>{quote.data.percent}%</strong> ·{" "}
                  <strong>{formatMoney(quote.data.amount)}</strong>
                </p>
                <p className="mt-1 text-muted-foreground">
                  Sự kiện bắt đầu {formatDate(quote.data.eventStartTime)}. Tiền về tài khoản trong
                  3–7 ngày làm việc.
                </p>
              </div>
            ) : (
              <Alert variant="destructive">
                <AlertTitle>Chưa tính được mức hoàn</AlertTitle>
                <AlertDescription>{quoteError?.message ?? "Thử lại sau."}</AlertDescription>
              </Alert>
            )
          ) : null}

          {cancel.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Không huỷ được đơn</AlertTitle>
              <AlertDescription>{toApiError(cancel.error).message}</AlertDescription>
            </Alert>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel>Giữ đơn</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancel.isPending || (order.status === "CONFIRMED" && !quote.data)}
              onClick={(event) => {
                event.preventDefault();
                cancel.mutate(undefined, {
                  onSuccess: () => {
                    setCancelOpen(false);
                    toast.success("Đã cập nhật đơn hàng");
                  },
                });
              }}
            >
              {cancel.isPending ? "Đang xử lý…" : "Xác nhận huỷ"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
