import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toApiError } from "@/lib/api/errors";
import { copyText } from "@/lib/clipboard";
import { useEventContext } from "@/lib/event-context";
import { formatDateShort } from "@/lib/format/date";
import { formatMoney, formatNumber } from "@/lib/format/money";
import { statusLabel, statusTone, statusToneClass } from "@/lib/format/status-label";
import { truncateId } from "@/lib/format/ticket-code";
import { routes } from "@/lib/routes";
import { AlertTriangle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { type OrdersFilter, useOrders } from "../api";
import { ORDER_STATUSES } from "../types";

type Column = { key: string; label: string; className?: string };

const COLUMNS: Column[] = [
  { key: "id", label: "Mã đơn", className: "w-[15%]" },
  { key: "attendee", label: "Khách", className: "w-[15%]" },
  { key: "status", label: "Trạng thái", className: "w-[15%]" },
  { key: "quantity", label: "SL", className: "w-[15%]" },
  { key: "total", label: "Tổng tiền", className: "w-[15%]" },
  { key: "updated", label: "Cập nhật", className: "w-[15%]" },
  { key: "action", label: "", className: "w-[10%] text-right" },
];

function headClass(column: Column) {
  return ["text-label uppercase text-muted-foreground", column.className].filter(Boolean).join(" ");
}

const SKELETON_ROWS = [1, 2, 3, 4, 5, 6, 7, 8];

async function copyId(id: string) {
  try {
    await copyText(id);
    toast.success("Đã copy mã đơn");
  } catch {
    toast.error("Không copy được. Chọn mã và copy tay.");
  }
}

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const { eventId, event, events, setEventId, isLoading: eventsLoading } = useEventContext();

  const status = params.get("status");
  const statusFilter = ORDER_STATUSES.find((item) => item === status);
  const sourceParam = params.get("source");
  const sourceFilter =
    sourceParam === "PURCHASE" || sourceParam === "INVITE" ? sourceParam : undefined;
  const cursor = params.get("cursor");
  const query = params.get("q") ?? "";
  const [search, setSearch] = useState(query);
  const searchRef = useRef<HTMLInputElement>(null);

  // Back/forward and "Xoá bộ lọc" change the URL; the input follows it.
  useEffect(() => {
    setSearch(query);
  }, [query]);

  // "/" jumps to search, the console-wide shortcut from DESIGN.md §8.12.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Debounce 300ms keeps the URL (the only filter state) from firing per keystroke.
  useEffect(() => {
    if (search === query) return;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      if (search.trim()) next.set("q", search.trim());
      else next.delete("q");
      next.delete("cursor");
      setParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, query, params, setParams]);

  const filter: OrdersFilter | null = eventId
    ? {
        eventId,
        status: statusFilter,
        source: sourceFilter,
        q: query.trim() || undefined,
        cursor: cursor ?? undefined,
      }
    : null;

  const ordersQuery = useOrders(filter);
  const orders = ordersQuery.data?.orders ?? [];
  const nextCursor = ordersQuery.data?.nextCursor ?? null;
  const error = ordersQuery.isError ? toApiError(ordersQuery.error) : null;
  const filtering = Boolean(status || sourceFilter || query || cursor);

  const setStatus = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === "ALL") next.delete("status");
    else next.set("status", value);
    next.delete("cursor");
    setParams(next);
  };

  const setSource = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === "ALL") next.delete("source");
    else next.set("source", value);
    next.delete("cursor");
    setParams(next);
  };

  const goCursor = (value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set("cursor", value);
    else next.delete("cursor");
    setParams(next);
  };

  const clearFilters = () => {
    setSearch("");
    const next = new URLSearchParams(params);
    next.delete("status");
    next.delete("source");
    next.delete("q");
    next.delete("cursor");
    setParams(next);
  };

  if (!eventId) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-display text-foreground">Đơn hàng</h1>
        <Card>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Chọn sự kiện để xem đơn hàng</EmptyTitle>
              <EmptyDescription>
                Đơn hàng, số vé và trạng thái thanh toán đều tính theo sự kiện được chọn ở thanh
                trên.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {events.length > 0 ? (
                <Select onValueChange={(value) => value && setEventId(value)}>
                  <SelectTrigger aria-label="Chọn sự kiện" className="h-8 w-[320px]">
                    <SelectValue placeholder="Chọn sự kiện" />
                  </SelectTrigger>
                  <SelectContent>
                    {events.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : eventsLoading ? (
                <Skeleton className="h-8 w-[320px]" />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Chưa có sự kiện nào. Tạo sự kiện trước khi xem đơn hàng.
                </p>
              )}
            </EmptyContent>
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-display text-foreground">Đơn hàng</h1>
          <p className="text-sm text-muted-foreground">
            {event?.name ?? "Đang tải sự kiện…"} · {formatNumber(orders.length)} đơn trong trang này
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          aria-label="Tìm đơn hàng"
          placeholder="Tìm mã đơn, email hoặc tên khách"
          value={search}
          onChange={(input) => setSearch(input.target.value)}
          ref={searchRef}
          className="sm:max-w-[360px]"
        />
        <Select value={status ?? "ALL"} onValueChange={setStatus}>
          <SelectTrigger aria-label="Lọc theo trạng thái" className="w-full sm:w-[240px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Mọi trạng thái</SelectItem>
            {ORDER_STATUSES.map((item) => (
              <SelectItem key={item} value={item}>
                {statusLabel(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sourceFilter ?? "ALL"} onValueChange={setSource}>
          <SelectTrigger aria-label="Lọc theo nguồn đơn" className="w-full sm:w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Mọi nguồn</SelectItem>
            <SelectItem value="PURCHASE">Mua vé</SelectItem>
            <SelectItem value="INVITE">Lời mời</SelectItem>
          </SelectContent>
        </Select>
        {filtering ? (
          <Button variant="ghost" onClick={clearFilters}>
            Xoá bộ lọc
          </Button>
        ) : null}
      </div>

      {error && (error.status === 403 || error.status >= 500) ? (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>
            {error.status === 403
              ? "Bạn không có quyền xem đơn hàng"
              : "Dịch vụ tạm thời không phản hồi"}
          </AlertTitle>
          <AlertDescription>
            {error.message} {error.status === 403 ? null : "Đơn hàng chưa tải được, thử lại sau."}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="py-0">
        <CardContent className="p-0">
          {!ordersQuery.isLoading && !error && orders.length === 0 ? (
            <Empty className="p-10">
              <EmptyHeader>
                <EmptyTitle>Chưa có đơn hàng để hiển thị</EmptyTitle>
                <EmptyDescription>
                  {filtering
                    ? "Không có đơn nào khớp bộ lọc hiện tại. Xoá bộ lọc để xem toàn bộ đơn."
                    : "Đơn hàng xuất hiện ở đây ngay khi khách đặt vé cho sự kiện này."}
                </EmptyDescription>
              </EmptyHeader>
              {filtering ? (
                <EmptyContent>
                  <Button variant="secondary" onClick={clearFilters}>
                    Xoá bộ lọc
                  </Button>
                </EmptyContent>
              ) : null}
            </Empty>
          ) : (
            <Table aria-label="Danh sách đơn hàng">
              <TableHeader>
                <TableRow>
                  {COLUMNS.map((column) => (
                    <TableHead key={column.key} className={headClass(column)}>
                      {column.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordersQuery.isLoading
                  ? SKELETON_ROWS.map((row) => (
                      <TableRow key={`skeleton-${row}`}>
                        {COLUMNS.map((column) => (
                          <TableCell key={column.key}>
                            <Skeleton className="h-4 w-full" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : null}

                {!ordersQuery.isLoading && error ? (
                  <TableRow>
                    <TableCell colSpan={COLUMNS.length} className="py-6 text-center">
                      <p className="text-sm text-destructive">
                        Không tải được đơn hàng ({error.code}). {error.message}
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-3"
                        onClick={() => void ordersQuery.refetch()}
                      >
                        Thử lại
                      </Button>
                    </TableCell>
                  </TableRow>
                ) : null}

                {!ordersQuery.isLoading && !error
                  ? orders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell>
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            onClick={() => void copyId(order.id)}
                            aria-label={`Copy mã đơn ${order.id}`}
                            className="h-auto p-0 font-mono font-semibold"
                          >
                            {truncateId(order.id)}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-semibold text-foreground">
                              {order.attendee.fullName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {order.attendee.email}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={statusToneClass(statusTone(order.status))}
                          >
                            {statusLabel(order.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatNumber(order.quantity)}</TableCell>
                        <TableCell>{formatMoney(order.totalAmount)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatDateShort(order.updatedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="ghost" size="sm">
                            <Link to={routes.order(order.id)}>Xem</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  : null}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {orders.length > 0 ? `Hiển thị ${formatNumber(orders.length)} đơn` : "Chưa có đơn"}
          {nextCursor ? " · còn trang sau" : ""}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={!cursor} onClick={() => goCursor(null)}>
            Trang đầu
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!nextCursor}
            onClick={() => goCursor(nextCursor)}
          >
            Trang sau
          </Button>
        </div>
      </div>
    </div>
  );
}
