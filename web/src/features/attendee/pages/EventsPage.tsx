import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { toApiError } from "@/lib/api/errors";
import { formatRange } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { routes } from "@/lib/routes";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { Link } from "react-router";
import { useAttendeeEventList } from "../api";

export function EventsPage() {
  const events = useAttendeeEventList();
  const error = events.isError ? toApiError(events.error) : null;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-display text-foreground">Sự kiện</h1>
        <p className="text-sm text-muted-foreground">
          Chọn sự kiện, hạng vé và thanh toán để nhận vé điện tử ngay sau khi cổng xác nhận.
        </p>
      </header>

      {error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-title text-foreground">Không tải được sự kiện</p>
            <p className="mt-1 text-sm text-muted-foreground">{error.message}</p>
            <Button variant="secondary" className="mt-4" onClick={() => void events.refetch()}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      ) : events.isLoading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-[164px] rounded-card" />
          ))}
        </div>
      ) : (events.data?.length ?? 0) === 0 ? (
        <Card>
          <Empty className="p-10">
            <EmptyHeader>
              <EmptyTitle>Chưa có sự kiện mở bán</EmptyTitle>
              <EmptyDescription>
                Ban tổ chức chưa công bố sự kiện nào. Quay lại sau hoặc mở lời mời bạn nhận được.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {events.data?.map((event) => {
            const availableTypes = (event.ticketTypes ?? []).filter(
              (type) => (type.available ?? (type.quota ?? 0) - (type.soldCount ?? 0)) > 0,
            );
            return (
              <li key={event.id}>
                <Card>
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="text-title text-foreground">{event.name}</p>
                      <p className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        {event.venue}
                      </p>
                      <p className="flex items-center gap-1 text-sm text-muted-foreground">
                        <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                        {formatRange(event.startTime, event.endTime)}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {availableTypes.slice(0, 3).map((type) => (
                          <Badge key={type.id} variant="secondary">
                            {type.name} · {formatMoney(type.price)}
                          </Badge>
                        ))}
                        {availableTypes.length === 0 ? (
                          <Badge variant="secondary">Hết vé</Badge>
                        ) : null}
                      </div>
                    </div>
                    <Button asChild disabled={availableTypes.length === 0}>
                      <Link to={routes.myEvent(event.id)}>
                        <Ticket className="size-4" aria-hidden="true" />
                        Mua vé
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
