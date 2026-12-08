import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { toApiError } from "@/lib/api/errors";
import { formatRange } from "@/lib/format/date";
import { routes } from "@/lib/routes";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { useInvitePreview, useRedeemInvite } from "../api";

export function JoinPage() {
  const { code } = useParams<{ code: string }>();
  const { status, user, logout } = useAuth();
  const preview = useInvitePreview(code);
  const redeem = useRedeemInvite(code ?? "");
  const navigate = useNavigate();
  const error = preview.isError ? toApiError(preview.error) : null;
  const target = code ? routes.join(code) : routes.myTickets();

  if (!code) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-4">
        <Card className="w-full max-w-[520px]">
          <Empty className="p-8">
            <EmptyHeader>
              <EmptyTitle>Thiếu mã mời</EmptyTitle>
              <EmptyDescription>
                Đường dẫn chưa có mã. Mở lại liên kết từ ban tổ chức.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[520px]">
        <div className="mb-5 flex items-center gap-3">
          <img src="/icon-192.png" alt="" width={40} height={40} className="size-10 rounded-lg" />
          <div>
            <p className="text-sm font-semibold text-foreground">qEvent</p>
            <p className="text-xs text-muted-foreground">Lời mời tham dự</p>
          </div>
        </div>

        {preview.isLoading ? (
          <Card>
            <CardContent className="flex flex-col gap-3 p-6">
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <Empty className="p-8">
              <EmptyHeader>
                <EmptyTitle>
                  {error.status === 404
                    ? "Không tìm thấy lời mời"
                    : error.status === 410
                      ? "Lời mời không còn dùng được"
                      : "Không mở được lời mời"}
                </EmptyTitle>
                <EmptyDescription>
                  {error.code === "INVITE_EXPIRED"
                    ? "Lời mời đã hết hạn. Liên hệ ban tổ chức để nhận mã mới."
                    : error.code === "INVITE_REVOKED"
                      ? "Ban tổ chức đã thu hồi lời mời này."
                      : error.code === "INVITE_EXHAUSTED"
                        ? "Lời mời đã dùng hết lượt."
                        : error.message}
                </EmptyDescription>
              </EmptyHeader>
              <Button asChild variant="secondary">
                <Link to={routes.login()}>Về trang đăng nhập</Link>
              </Button>
            </Empty>
          </Card>
        ) : preview.data ? (
          <Card>
            <CardHeader>
              <p className="text-label uppercase text-muted-foreground">Bạn được mời tham dự</p>
              <CardTitle className="text-headline">{preview.data.event.name}</CardTitle>
              <CardDescription>
                {preview.data.invite.label ?? "Khách mời của ban tổ chức"}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 text-sm text-foreground">
                <span className="flex items-center gap-2">
                  <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
                  {preview.data.event.venue}
                </span>
                <span className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-muted-foreground" aria-hidden="true" />
                  {formatRange(preview.data.event.startTime, preview.data.event.endTime)}
                </span>
                <span className="flex items-center gap-2">
                  <Ticket className="size-4 text-muted-foreground" aria-hidden="true" />
                  {preview.data.invite.ticketTypeName}
                  <Badge variant="secondary">Miễn phí</Badge>
                </span>
              </div>

              <p className="rounded-control bg-secondary px-3 py-2 text-sm text-muted-foreground">
                Còn {preview.data.invite.remainingUses} lượt nhận. Mỗi tài khoản nhận một vé.
              </p>

              {redeem.isError ? (
                <Alert variant="destructive">
                  <AlertTitle>Chưa nhận được vé</AlertTitle>
                  <AlertDescription>{toApiError(redeem.error).message}</AlertDescription>
                </Alert>
              ) : null}

              {status === "authenticated" && user?.role === "ATTENDEE" ? (
                <Button
                  size="lg"
                  disabled={redeem.isPending}
                  onClick={() =>
                    redeem.mutate(undefined, {
                      onSuccess: (data) =>
                        navigate(routes.myTicket(data.ticket.id), { replace: true }),
                    })
                  }
                >
                  {redeem.isPending ? "Đang nhận vé…" : "Nhận vé miễn phí"}
                </Button>
              ) : status === "authenticated" ? (
                <div className="flex flex-col gap-2">
                  <Alert>
                    <AlertTitle>Đang đăng nhập bằng tài khoản nhân sự</AlertTitle>
                    <AlertDescription>
                      Lời mời chỉ dành cho tài khoản khách tham dự. Đăng xuất rồi đăng nhập hoặc
                      đăng ký tài khoản khách.
                    </AlertDescription>
                  </Alert>
                  <Button variant="secondary" onClick={logout}>
                    Đăng xuất để dùng tài khoản khách
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button asChild size="lg">
                    <Link to={routes.register()} state={{ from: target }}>
                      Tạo tài khoản và nhận vé
                    </Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link to={routes.login()} state={{ from: target }}>
                      Đã có tài khoản
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Mã mời chỉ dùng một lần cho mỗi tài khoản. Không chia sẻ mã với người khác.
        </p>
      </div>
    </main>
  );
}
