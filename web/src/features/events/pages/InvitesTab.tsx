import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  type EventInvite,
  useCreateInvite,
  useEventInvites,
  useRevokeInvite,
} from "@/features/invites/api";
import { toApiError } from "@/lib/api/errors";
import { copyText } from "@/lib/clipboard";
import { formatDate } from "@/lib/format/date";
import { routes } from "@/lib/routes";
import { Copy, Link2, TicketPlus } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";
import { toast } from "sonner";
import type { EventTabContext } from "../types";

function statusLabel(invite: EventInvite) {
  switch (invite.status) {
    case "ACTIVE":
      return "Đang mở";
    case "REVOKED":
      return "Đã thu hồi";
    case "EXPIRED":
      return "Hết hạn";
    default:
      return "Hết lượt";
  }
}

export function InvitesTab() {
  const { event } = useOutletContext<EventTabContext>();
  const invites = useEventInvites(event.id);
  const create = useCreateInvite(event.id);
  const revoke = useRevokeInvite(event.id);

  const freeTypes = event.ticketTypes.filter((type) => type.price === 0);
  const [ticketTypeId, setTicketTypeId] = useState(freeTypes[0]?.id ?? "");
  const [label, setLabel] = useState("");
  const [maxUses, setMaxUses] = useState("1");
  const [expiresAt, setExpiresAt] = useState("");
  const [created, setCreated] = useState<{ code: string; invite: EventInvite } | null>(null);

  const submit = () => {
    if (!ticketTypeId) return;
    create.mutate(
      {
        eventId: event.id,
        ticketTypeId,
        label: label.trim() || undefined,
        maxUses: Number(maxUses) || 1,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      },
      {
        onSuccess: (data) => {
          setCreated({ code: data.code, invite: data.invite });
          setLabel("");
          setMaxUses("1");
          setExpiresAt("");
          toast.success("Đã tạo lời mời");
        },
        onError: (error) => toast.error(toApiError(error).message),
      },
    );
  };

  const copy = async (value: string, message: string) => {
    try {
      await copyText(value);
      toast.success(message);
    } catch {
      toast.error("Không copy được. Chọn nội dung và copy tay.");
    }
  };

  const joinUrl = created ? `${window.location.origin}${routes.join(created.code)}` : "";

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tạo lời mời</CardTitle>
          <p className="text-sm text-muted-foreground">
            Lời mời cấp một vé miễn phí. Chỉ loại vé giá 0 mới dùng được.
          </p>
        </CardHeader>
        <CardContent>
          {freeTypes.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Chưa có loại vé miễn phí</EmptyTitle>
                <EmptyDescription>
                  Tạo một loại vé có giá 0 trong tab “Loại vé” trước khi mở lời mời.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <form
              onSubmit={(formEvent) => {
                formEvent.preventDefault();
                submit();
              }}
            >
              <FieldGroup className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="invite-type">Loại vé</FieldLabel>
                  <Select value={ticketTypeId} onValueChange={setTicketTypeId}>
                    <SelectTrigger id="invite-type" aria-label="Loại vé">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {freeTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="invite-label">Nhãn</FieldLabel>
                  <Input
                    id="invite-label"
                    value={label}
                    onChange={(event) => setLabel(event.target.value)}
                    placeholder="Khách của ban tổ chức"
                    maxLength={120}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="invite-uses">Số lượt</FieldLabel>
                  <Input
                    id="invite-uses"
                    type="number"
                    min={1}
                    max={1000}
                    value={maxUses}
                    onChange={(event) => setMaxUses(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="invite-expiry">Hết hạn</FieldLabel>
                  <Input
                    id="invite-expiry"
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(event) => setExpiresAt(event.target.value)}
                  />
                </Field>
              </FieldGroup>
              <Button
                type="submit"
                className="mt-4 gap-1.5"
                disabled={create.isPending || !ticketTypeId}
              >
                <TicketPlus className="size-4" aria-hidden="true" />
                {create.isPending ? "Đang tạo…" : "Tạo lời mời"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">Lời mời của sự kiện</CardTitle>
          <Badge variant="secondary">{invites.data?.invites.length ?? 0}</Badge>
        </CardHeader>
        <CardContent>
          {invites.isLoading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : invites.isError ? (
            <p className="text-sm text-destructive">{toApiError(invites.error).message}</p>
          ) : (invites.data?.invites.length ?? 0) === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Chưa có lời mời</EmptyTitle>
                <EmptyDescription>Tạo lời mời đầu tiên để gửi khách tham dự.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="divide-y divide-card-border rounded-lg border border-card-border">
              {invites.data?.invites.map((invite) => {
                const code = invite.code;
                const link = code ? `${window.location.origin}${routes.join(code)}` : null;
                return (
                  <li key={invite.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {invite.label ?? "Không nhãn"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {invite.usedCount}/{invite.maxUses} lượt ·{" "}
                        {invite.expiresAt
                          ? `hết hạn ${formatDate(invite.expiresAt)}`
                          : "không hết hạn"}
                      </p>
                      {link ? (
                        <p className="mt-1 break-all text-xs text-muted-foreground">{link}</p>
                      ) : (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Mã cũ không xem lại được — tạo lời mời mới nếu cần chia sẻ lại.
                        </p>
                      )}
                    </div>
                    <Badge variant="secondary">{statusLabel(invite)}</Badge>
                    {code ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => void copy(code, "Đã copy mã mời")}
                      >
                        <Copy className="size-4" aria-hidden="true" />
                        Copy mã
                      </Button>
                    ) : null}
                    {link ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => void copy(link, "Đã copy liên kết")}
                      >
                        <Link2 className="size-4" aria-hidden="true" />
                        Copy link
                      </Button>
                    ) : null}
                    {invite.status === "ACTIVE" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={revoke.isPending}
                        onClick={() =>
                          revoke.mutate(invite.id, {
                            onSuccess: () => toast.success("Đã thu hồi lời mời"),
                            onError: () => toast.error("Không thu hồi được lời mời"),
                          })
                        }
                      >
                        Thu hồi
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(created)} onOpenChange={(open) => !open && setCreated(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lời mời đã sẵn sàng</DialogTitle>
            <DialogDescription>
              Mã và liên kết vẫn xem lại được trong danh sách lời mời bên dưới.
            </DialogDescription>
          </DialogHeader>
          {created ? (
            <div className="flex flex-col gap-3">
              <div className="rounded-control bg-secondary p-3">
                <p className="text-label uppercase text-muted-foreground">Mã mời</p>
                <p className="mt-1 break-all font-mono text-sm text-foreground">{created.code}</p>
              </div>
              <div className="rounded-control bg-secondary p-3">
                <p className="text-label uppercase text-muted-foreground">Liên kết tham gia</p>
                <p className="mt-1 break-all text-sm text-foreground">{joinUrl}</p>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button
              variant="secondary"
              className="gap-1.5"
              onClick={() => created && void copy(created.code, "Đã copy mã mời")}
            >
              <Copy className="size-4" aria-hidden="true" />
              Copy mã
            </Button>
            <Button className="gap-1.5" onClick={() => void copy(joinUrl, "Đã copy liên kết")}>
              <Link2 className="size-4" aria-hidden="true" />
              Copy liên kết
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
