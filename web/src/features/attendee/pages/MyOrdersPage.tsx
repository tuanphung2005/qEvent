import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { toApiError } from "@/lib/api/errors";
import { formatDateShort } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { statusLabel, statusTone, statusToneClass } from "@/lib/format/status-label";
import { routes } from "@/lib/routes";
import { Receipt } from "lucide-react";
import { Link } from "react-router";
import { useMyOrders } from "../api";

export function MyOrdersPage() {
  const orders = useMyOrders();
  const error = orders.isError ? toApiError(orders.error) : null;
  const rows = orders.data?.orders ?? [];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-display text-foreground">Đơn hàng</h1>
        <p className="text-sm text-muted-foreground">
          Theo dõi thanh toán, mở vé và huỷ đơn theo chính sách hoàn tiền.
        </p>
      </header>

      {error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-title text-foreground">Không tải được đơn hàng</p>
            <p className="mt-1 text-sm text-muted-foreground">{error.message}</p>
            <Button variant="secondary" className="mt-4" onClick={() => void orders.refetch()}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      ) : orders.isLoading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-[132px] rounded-card" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <Empty className="p-10">
            <EmptyHeader>
              <EmptyTitle>Chưa có đơn hàng</EmptyTitle>
              <EmptyDescription>
                Đơn xuất hiện sau khi bạn đặt vé từ trang sự kiện hoặc đổi mã mời.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild variant="secondary">
                <Link to={routes.myEvents()}>Xem sự kiện</Link>
              </Button>
            </EmptyContent>
          </Empty>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {rows.map((order) => (
            <li key={order.id}>
              <Card>
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-1">
                      <Link
                        to={routes.myOrder(order.id)}
                        className="truncate text-title text-foreground hover:underline"
                      >
                        Đơn {order.id.slice(0, 8)}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {order.quantity} vé · {order.source === "INVITE" ? "Lời mời" : "Mua vé"} ·{" "}
                        {formatDateShort(order.createdAt)}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={statusToneClass(statusTone(order.status))}
                    >
                      {statusLabel(order.status)}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Receipt className="size-4" aria-hidden="true" />
                      {formatMoney(order.totalAmount)}
                    </span>
                    <div className="flex items-center gap-2">
                      {order.status === "PENDING_PAYMENT" && order.checkoutUrl ? (
                        <Button asChild size="sm">
                          <a href={order.checkoutUrl}>Thanh toán</a>
                        </Button>
                      ) : null}
                      <Button asChild size="sm" variant="secondary">
                        <Link to={routes.myOrder(order.id)}>Chi tiết</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
