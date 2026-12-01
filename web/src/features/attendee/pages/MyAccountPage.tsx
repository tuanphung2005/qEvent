import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/auth-context";
import { statusLabel, statusTone, statusToneClass } from "@/lib/format/status-label";

export function MyAccountPage() {
  const { user, logout } = useAuth();

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-display text-foreground">Tài khoản</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Thông tin dùng để nhận vé và tham gia tương tác tại sự kiện.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-title">Thông tin cá nhân</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-label uppercase text-muted-foreground">Họ tên</dt>
              <dd className="text-sm text-foreground">{user?.fullName ?? "—"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-label uppercase text-muted-foreground">Email</dt>
              <dd className="text-sm text-foreground">{user?.email ?? "—"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-label uppercase text-muted-foreground">Vai trò</dt>
              <dd>
                {user ? (
                  <Badge variant="secondary" className={statusToneClass(statusTone(user.role))}>
                    {statusLabel(user.role)}
                  </Badge>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>
          <div>
            <Button variant="secondary" onClick={logout}>
              Đăng xuất
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
