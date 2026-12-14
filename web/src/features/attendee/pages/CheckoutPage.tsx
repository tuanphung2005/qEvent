import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { toApiError } from "@/lib/api/errors";
import { formatRange } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { redirectTo } from "@/lib/redirect";
import { routes } from "@/lib/routes";
import { ArrowLeft, CalendarDays, MapPin, Minus, Plus, Ticket } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { type PaymentMethod, useAttendeeEvent, usePaymentProviders, usePlaceOrder } from "../api";

const METHODS: Array<{ value: PaymentMethod; label: string; hint: string }> = [
  { value: "PAYOS", label: "Chuyển khoản QR", hint: "Quét VietQR bằng ứng dụng ngân hàng" },
  { value: "MOMO", label: "MoMo", hint: "Ví điện tử" },
];

export function CheckoutPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const eventQuery = useAttendeeEvent(eventId);
  const event = eventQuery.data;
  const [ticketTypeId, setTicketTypeId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const placeOrder = usePlaceOrder();
  const navigate = useNavigate();
  const providers = usePaymentProviders();
  const methods = METHODS.filter((item) => providers.data?.providers.includes(item.value));
  const selectedMethod =
    method && methods.some((item) => item.value === method) ? method : (methods[0]?.value ?? null);

  const selected = event?.ticketTypes.find((type) => type.id === ticketTypeId);
  const available = selected
    ? Math.max(0, selected.available ?? (selected.quota ?? 0) - (selected.soldCount ?? 0))
    : 0;
  const maxQuantity = Math.max(1, Math.min(10, available));
  const total = selected ? selected.price * quantity : 0;
  const error = placeOrder.isError ? toApiError(placeOrder.error) : null;

  const submit = () => {
    if (!eventId || !selected || !selectedMethod) return;
    placeOrder.mutate(
      {
        eventId,
        ticketTypeId: selected.id,
        quantity,
        paymentMethod: selectedMethod,
      },
      {
        onSuccess: (result) => {
          if (result.payment?.checkoutUrl) {
            // The provider hosts the payment page; never confirm it in our app.
            redirectTo(result.payment.checkoutUrl);
            return;
          }
          navigate(routes.myOrder(result.order.id));
        },
      },
    );
  };

  if (eventQuery.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-[420px] rounded-card" />
      </div>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          to={routes.myEvents()}
          className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Sự kiện
        </Link>
        <Card>
          <Empty className="p-10">
            <EmptyHeader>
              <EmptyTitle>Không mở được sự kiện</EmptyTitle>
              <EmptyDescription>
                {eventQuery.isError
                  ? toApiError(eventQuery.error).message
                  : "Sự kiện có thể đã đóng bán hoặc đường dẫn chưa đúng."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Link
        to={routes.myEvents()}
        className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Sự kiện
      </Link>

      <header className="flex flex-col gap-1">
        <h1 className="text-display text-foreground">{event.name}</h1>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          {event.venue}
        </p>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          {formatRange(event.startTime, event.endTime)}
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-title">Chọn hạng vé</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {event.ticketTypes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sự kiện chưa có hạng vé nào.</p>
          ) : (
            event.ticketTypes.map((type) => {
              const left = Math.max(0, type.available ?? (type.quota ?? 0) - (type.soldCount ?? 0));
              const active = type.id === ticketTypeId;
              return (
                <Button
                  key={type.id}
                  type="button"
                  variant="outline"
                  aria-pressed={active}
                  disabled={left === 0}
                  onClick={() => {
                    setTicketTypeId(type.id);
                    setQuantity(1);
                  }}
                  className={[
                    "flex h-auto items-center justify-between gap-3 whitespace-normal rounded-card border p-3 text-left transition-colors",
                    active
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-card-border bg-card hover:border-primary/40",
                    left === 0 ? "cursor-not-allowed opacity-60" : "",
                  ].join(" ")}
                >
                  <span className="flex flex-col">
                    <span className="text-title text-foreground">{type.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {left === 0 ? "Hết vé" : `Còn ${left} vé`}
                    </span>
                  </span>
                  <span className="text-title tabular-nums text-foreground">
                    {formatMoney(type.price)}
                  </span>
                </Button>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-title">Số lượng & thanh toán</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-foreground">Số lượng vé</span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Giảm số lượng"
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              >
                <Minus className="size-4" aria-hidden="true" />
              </Button>
              <span className="w-8 text-center text-title tabular-nums">{quantity}</span>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Tăng số lượng"
                disabled={quantity >= maxQuantity}
                onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
              >
                <Plus className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm text-foreground">Phương thức thanh toán</span>
            {methods.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {providers.isLoading
                  ? "Đang tải phương thức thanh toán…"
                  : "Chưa có cổng thanh toán nào được cấu hình."}
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {methods.map((item) => (
                  <Button
                    key={item.value}
                    type="button"
                    variant="outline"
                    aria-pressed={selectedMethod === item.value}
                    onClick={() => setMethod(item.value)}
                    className={[
                      "flex h-auto flex-col items-start justify-start gap-0.5 whitespace-normal rounded-card border p-3 text-left",
                      selectedMethod === item.value
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-card-border bg-card hover:border-primary/40",
                    ].join(" ")}
                  >
                    <span className="text-sm font-semibold text-foreground">{item.label}</span>
                    <span className="text-xs text-muted-foreground">{item.hint}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-card-border pt-3">
            <span className="text-sm text-muted-foreground">Tổng tạm tính</span>
            <span className="text-headline tabular-nums text-foreground">{formatMoney(total)}</span>
          </div>

          <p className="text-xs text-muted-foreground">
            Đơn trả phí giữ chỗ 15 phút. Vé được phát hành ngay khi cổng thanh toán xác nhận. Hoàn
            vé theo mốc thời gian trước giờ khai mạc: ≥7 ngày 100%, 3–7 ngày 50%, dưới 3 ngày 0%.
          </p>

          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Chưa đặt được vé</AlertTitle>
              <AlertDescription>
                {error.code === "SOLD_OUT"
                  ? "Hạng vé này vừa hết chỗ. Chọn hạng vé khác hoặc giảm số lượng."
                  : error.message}
              </AlertDescription>
            </Alert>
          ) : null}

          <Button
            size="lg"
            className="w-full"
            disabled={!selected || !selectedMethod || available === 0 || placeOrder.isPending}
            onClick={submit}
          >
            <Ticket className="size-4" aria-hidden="true" />
            {placeOrder.isPending ? "Đang giữ chỗ…" : "Đặt vé & thanh toán"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
