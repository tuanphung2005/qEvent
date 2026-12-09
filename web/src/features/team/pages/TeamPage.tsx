import { ForbiddenScreen } from "@/app/RequireRole";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { toApiError } from "@/lib/api/errors";
import { routes } from "@/lib/routes";
import { AlertTriangle, ScanLine, UserRoundPlus, UsersRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  type ManagedUser,
  useCreateManagedUser,
  useDeleteManagedUser,
  useManagedUserAssignments,
  useTeamAccounts,
} from "../api";

const ROLE_LABEL = { HOST: "Người dẫn", STAFF: "Nhân sự soát vé" } as const;

export function TeamPage() {
  const { user } = useAuth();
  const team = useTeamAccounts();
  const create = useCreateManagedUser();
  const remove = useDeleteManagedUser();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"HOST" | "STAFF">("STAFF");
  const [formError, setFormError] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<ManagedUser | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const assignmentsQuery = useManagedUserAssignments(userToDelete?.id ?? null);
  const assignments = assignmentsQuery.data ?? [];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    create.mutate(
      { fullName: fullName.trim(), email: email.trim(), password, role },
      {
        onSuccess: () => {
          setFullName("");
          setEmail("");
          setPassword("");
          toast.success("Đã tạo tài khoản");
        },
        onError: (error) => {
          const apiError = toApiError(error);
          setFormError(
            apiError.code === "EMAIL_TAKEN"
              ? "Email này đã có tài khoản. Dùng email khác."
              : apiError.message,
          );
        },
      },
    );
  };

  if (user?.role !== "ORGANIZER") return <ForbiddenScreen />;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-display text-foreground">Đội ngũ</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tạo tài khoản HOST và STAFF, sau đó phân công từng người vào sự kiện.
          </p>
        </div>
        <Button asChild variant="secondary">
          <Link to={routes.events()}>Phân công theo sự kiện</Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tạo tài khoản mới</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit}>
            <FieldGroup className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="member-name">Họ và tên</FieldLabel>
                <Input
                  id="member-name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Nguyễn Văn An"
                  autoComplete="name"
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="member-email">Email</FieldLabel>
                <Input
                  id="member-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nhan-su@qevent.com"
                  autoComplete="off"
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="member-password">Mật khẩu ban đầu</FieldLabel>
                <Input
                  id="member-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Ít nhất 8 ký tự"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="member-role">Vai trò</FieldLabel>
                <Select value={role} onValueChange={(value) => setRole(value as "HOST" | "STAFF")}>
                  <SelectTrigger id="member-role" aria-label="Vai trò">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STAFF">Nhân sự soát vé</SelectItem>
                    <SelectItem value="HOST">Người dẫn</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>
            {formError ? <p className="mt-3 text-sm text-destructive">{formError}</p> : null}
            <Button type="submit" className="mt-4 gap-1.5" disabled={create.isPending}>
              <UserRoundPlus className="size-4" aria-hidden="true" />
              {create.isPending ? "Đang tạo…" : "Tạo tài khoản"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {team.isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Skeleton className="h-[220px] rounded-card" />
          <Skeleton className="h-[220px] rounded-card" />
        </div>
      ) : team.isError ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-title text-foreground">Không tải được đội ngũ</p>
            <Button variant="secondary" className="mt-3" onClick={() => void team.refetch()}>
              Thử lại
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <TeamList
            title="Người dẫn"
            icon={<UsersRound className="size-4" aria-hidden="true" />}
            users={team.hosts}
            empty="Chưa có tài khoản HOST. Tạo ở trên rồi phân công vào sự kiện."
            onDelete={(user) => {
              setDeleteError(null);
              setUserToDelete(user);
            }}
          />
          <TeamList
            title="Nhân sự soát vé"
            icon={<ScanLine className="size-4" aria-hidden="true" />}
            users={team.staff}
            empty="Chưa có tài khoản STAFF. Tạo ở trên rồi phân công vào sự kiện."
            onDelete={(user) => {
              setDeleteError(null);
              setUserToDelete(user);
            }}
          />
        </div>
      )}

      <AlertDialog
        open={Boolean(userToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setUserToDelete(null);
            setDeleteError(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá tài khoản?</AlertDialogTitle>
            <AlertDialogDescription>
              {userToDelete
                ? `${userToDelete.fullName} (${userToDelete.email}) sẽ bị xoá khỏi đội ngũ. Không thể hoàn tác.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {assignmentsQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Đang kiểm tra phân công sự kiện…</p>
          ) : assignmentsQuery.isError ? (
            <Alert variant="destructive">
              <AlertTriangle />
              <AlertTitle>Không tải được phân công sự kiện</AlertTitle>
              <AlertDescription className="flex flex-col items-start gap-2">
                Chưa kiểm tra được tài khoản đang phụ trách sự kiện nào.
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void assignmentsQuery.refetch()}
                >
                  Thử lại
                </Button>
              </AlertDescription>
            </Alert>
          ) : assignments.length > 0 ? (
            <Alert>
              <AlertTriangle />
              <AlertTitle>Đang được phân công vào {assignments.length} sự kiện</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {assignments.map((assignment) => (
                    <li key={`${assignment.eventId}-${assignment.role}`}>
                      {assignment.eventName} · {ROLE_LABEL[assignment.role]}
                    </li>
                  ))}
                </ul>
                Xoá tài khoản sẽ bỏ toàn bộ phân công này.
              </AlertDescription>
            </Alert>
          ) : null}

          {deleteError ? (
            <Alert variant="destructive">
              <AlertTriangle />
              <AlertTitle>Chưa xoá được tài khoản</AlertTitle>
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel className="h-8">Huỷ</AlertDialogCancel>
            <AlertDialogAction
              className="h-8 bg-destructive text-primary-foreground hover:bg-destructive/90"
              disabled={remove.isPending || assignmentsQuery.isLoading || assignmentsQuery.isError}
              onClick={(event) => {
                event.preventDefault();
                if (!userToDelete) return;
                remove.mutate(userToDelete.id, {
                  onSuccess: () => {
                    toast.success("Đã xoá tài khoản");
                    setUserToDelete(null);
                    setDeleteError(null);
                  },
                  onError: (error) => setDeleteError(toApiError(error).message),
                });
              }}
            >
              {remove.isPending ? "Đang xoá…" : "Xoá tài khoản"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TeamList({
  title,
  icon,
  users,
  empty,
  onDelete,
}: {
  title: string;
  icon: React.ReactNode;
  users: ManagedUser[];
  empty: string;
  onDelete: (user: ManagedUser) => void;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
        <Badge variant="secondary">{users.length}</Badge>
      </CardHeader>
      <CardContent>
        {users.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Chưa có tài khoản</EmptyTitle>
              <EmptyDescription>{empty}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="divide-y divide-card-border rounded-lg border border-card-border">
            {users.map((user) => (
              <li key={user.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {user.fullName.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{user.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <Badge variant="secondary">{ROLE_LABEL[user.role as "HOST" | "STAFF"]}</Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:bg-destructive-subtle hover:text-destructive"
                  onClick={() => onDelete(user)}
                >
                  Xoá
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
