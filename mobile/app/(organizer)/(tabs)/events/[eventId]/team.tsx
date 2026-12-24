import { useLocalSearchParams } from 'expo-router';
import {
  ScanLineIcon,
  Trash2Icon,
  UserRoundPlusIcon,
  UsersRoundIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  useAssignEventHost,
  useAssignEventStaff,
  useCreateManagedUser,
  useDeleteManagedUser,
  useEventHosts,
  useEventStaff,
  useManagedUserAssignments,
  useManagedUsers,
  useOrganizerEvent,
  useUnassignEventHost,
  useUnassignEventStaff,
  type ManagedUser,
} from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { LoadingBlock } from '@/components/loading-state';
import { ModalSheet } from '@/components/modal-sheet';
import { Notice } from '@/components/notice';
import { StatusPill } from '@/components/status-pill';
import { eventErrorText, formatNumber } from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

const ROLE_LABEL = { HOST: 'Người dẫn', STAFF: 'Nhân sự soát vé' } as const;

export default function EventTeamScreen() {
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const { user } = useAuth();
  const canEdit = user?.role === 'ORGANIZER';

  const eventQuery = useOrganizerEvent(eventId);
  const event = eventQuery.data;
  const hostsQuery = useEventHosts(eventId ?? '');
  const staffQuery = useEventStaff(eventId ?? '');
  const hostAccounts = useManagedUsers('HOST');
  const staffAccounts = useManagedUsers('STAFF');

  const assignHost = useAssignEventHost(eventId ?? '');
  const unassignHost = useUnassignEventHost(eventId ?? '');
  const assignStaff = useAssignEventStaff(eventId ?? '');
  const unassignStaff = useUnassignEventStaff(eventId ?? '');
  const createUser = useCreateManagedUser();
  const deleteUser = useDeleteManagedUser();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'HOST' | 'STAFF'>('STAFF');
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const assignmentsQuery = useManagedUserAssignments(deleteTarget?.id ?? null);
  const assignments = assignmentsQuery.data ?? [];

  function openDelete(account: ManagedUser) {
    setDeleteError(null);
    setDeleteTarget(account);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleteError(null);
    const name = deleteTarget.fullName;
    try {
      await deleteUser.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      setNotice({ tone: 'success', message: `Đã xoá tài khoản ${name}.` });
    } catch (error) {
      setDeleteError(eventErrorText(toNetworkError(error)));
    }
  }

  const mutationPending =
    assignHost.isPending ||
    unassignHost.isPending ||
    assignStaff.isPending ||
    unassignStaff.isPending;

  const hosts = hostsQuery.data ?? [];
  const staff = staffQuery.data ?? [];
  const hostUsers = hostAccounts.data ?? [];
  const staffUsers = staffAccounts.data ?? [];
  const hostById = new Map(hostUsers.map((account) => [account.id, account]));
  const staffById = new Map(staffUsers.map((account) => [account.id, account]));
  const availableHosts = hostUsers.filter(
    (account) => !hosts.some((host) => host.userId === account.id)
  );
  const availableStaff = staffUsers.filter(
    (account) => !staff.some((member) => member.userId === account.id)
  );

  async function assignHostToEvent(account: ManagedUser) {
    setNotice(null);
    try {
      await assignHost.mutateAsync(account.id);
      setNotice({ tone: 'success', message: `Đã phân công ${account.fullName} làm host.` });
    } catch (error) {
      setNotice({ tone: 'error', message: eventErrorText(toNetworkError(error)) });
    }
  }

  async function assignStaffToEvent(account: ManagedUser) {
    setNotice(null);
    try {
      await assignStaff.mutateAsync(account.id);
      setNotice({
        tone: 'success',
        message: `Đã phân công ${account.fullName} vào nhân sự soát vé.`,
      });
    } catch (error) {
      setNotice({ tone: 'error', message: eventErrorText(toNetworkError(error)) });
    }
  }

  function confirmRemove(kind: 'HOST' | 'STAFF', account: ManagedUser | undefined, userId: string) {
    const name = account?.fullName ?? `người dùng ${userId.slice(-6)}`;
    Alert.alert(
      kind === 'HOST' ? 'Bỏ phân công host?' : 'Bỏ phân công nhân sự?',
      kind === 'HOST'
        ? `${name} sẽ không còn mở được màn trình chiếu hoặc sửa nội dung sự kiện này.`
        : `${name} sẽ không còn thấy sự kiện hoặc soát vé tại sự kiện này.`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Bỏ phân công',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setNotice(null);
              try {
                if (kind === 'HOST') await unassignHost.mutateAsync(userId);
                else await unassignStaff.mutateAsync(userId);
                setNotice({ tone: 'success', message: 'Đã bỏ phân công.' });
              } catch (error) {
                setNotice({ tone: 'error', message: eventErrorText(toNetworkError(error)) });
              }
            })();
          },
        },
      ]
    );
  }

  async function submitAccount() {
    setNotice(null);
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Nhập họ và tên.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Nhập email hợp lệ.';
    if (password.length < 8) next.password = 'Mật khẩu ít nhất 8 ký tự.';
    setCreateErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      const created = await createUser.mutateAsync({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
      setFullName('');
      setEmail('');
      setPassword('');
      setNotice({
        tone: 'success',
        message: `Đã tạo tài khoản ${ROLE_LABEL[role]} cho ${created.fullName}. Phân công ngay bên dưới.`,
      });
    } catch (error) {
      const apiError = toNetworkError(error);
      if (apiError.code === 'EMAIL_TAKEN') {
        setCreateErrors({ email: eventErrorText(apiError) });
        return;
      }
      setNotice({ tone: 'error', message: eventErrorText(apiError) });
    }
  }

  const back = () => goBack(eventId ? org.event(eventId) : org.events);

  if (eventQuery.isLoading || hostsQuery.isLoading || staffQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Đội ngũ" backLabel="Sự kiện" onBack={back} />
        <LoadingBlock rows={3} />
      </Screen>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Đội ngũ" backLabel="Sự kiện" onBack={back} />
        <ErrorState variant="card"
          title="Không tải được đội ngũ"
          error={eventQuery.error}
          onRetry={() => void eventQuery.refetch()}
        />
      </Screen>
    );
  }

  const queryError =
    hostsQuery.error ?? staffQuery.error ?? hostAccounts.error ?? staffAccounts.error;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Đội ngũ"
        subtitle={`${event.name} · ${formatNumber(hosts.length)} host · ${formatNumber(staff.length)} nhân sự`}
        backLabel={event.name}
        onBack={back}
      />

      {notice ? <Notice tone={notice.tone} message={notice.message} /> : null}

      {queryError ? (
        <ErrorState variant="card"
          title="Không tải được một phần dữ liệu đội ngũ"
          error={queryError}
          onRetry={() => {
            void hostsQuery.refetch();
            void staffQuery.refetch();
            void hostAccounts.refetch();
            void staffAccounts.refetch();
          }}
        />
      ) : null}

      {canEdit ? (
        <Card>
          <CardHeader className="px-4">
            <CardTitle className="text-section">Tạo tài khoản</CardTitle>
          </CardHeader>
          <CardContent className="gap-3 px-4">
            <Text className="text-label text-muted-foreground">
              Tạo tài khoản HOST hoặc STAFF, sau đó phân công vào sự kiện bên dưới.
            </Text>
            <Field label="Họ và tên" error={createErrors.fullName}>
              <Input
                accessibilityLabel="Họ và tên tài khoản mới"
                placeholder="Nguyễn Văn An"
                autoComplete="name"
                value={fullName}
                onChangeText={setFullName}
                editable={!createUser.isPending}
              />
            </Field>
            <Field label="Email" error={createErrors.email}>
              <Input
                accessibilityLabel="Email tài khoản mới"
                placeholder="nhan-su@qevent.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                value={email}
                onChangeText={setEmail}
                editable={!createUser.isPending}
              />
            </Field>
            <Field label="Mật khẩu ban đầu" error={createErrors.password}>
              <Input
                accessibilityLabel="Mật khẩu ban đầu"
                placeholder="Ít nhất 8 ký tự"
                secureTextEntry
                autoComplete="new-password"
                value={password}
                onChangeText={setPassword}
                editable={!createUser.isPending}
              />
            </Field>
            <Field label="Vai trò">
              <View className="flex-row gap-2">
                {(['STAFF', 'HOST'] as const).map((value) => {
                  const selected = role === value;
                  return (
                    <Button
                      key={value}
                      variant={selected ? 'default' : 'secondary'}
                      className="min-h-11 flex-1"
                      accessibilityState={{ selected }}
                      onPress={() => setRole(value)}>
                      <Text>{ROLE_LABEL[value]}</Text>
                    </Button>
                  );
                })}
              </View>
            </Field>
            <Button
              className="self-stretch"
              disabled={createUser.isPending}
              onPress={() => void submitAccount()}>
              <Icon as={UserRoundPlusIcon} className="size-4" />
              <Text>{createUser.isPending ? 'Đang tạo…' : 'Tạo tài khoản'}</Text>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 px-4">
          <View className="flex-row items-center gap-2">
            <Icon as={UsersRoundIcon} className="size-4 text-primary" />
            <CardTitle className="text-section">Người dẫn (HOST)</CardTitle>
          </View>
          <StatusPill label={`${formatNumber(hosts.length)} host`} tone="info" />
        </CardHeader>
        <CardContent className="gap-2 px-4">
          <Text className="text-label text-muted-foreground">
            Host chỉ mở được màn trình chiếu và sửa nội dung của sự kiện này.
          </Text>

          {hosts.length === 0 ? (
            <Text className="text-label text-muted-foreground">Chưa phân công host.</Text>
          ) : (
            hosts.map((host) => {
              const account = hostById.get(host.userId);
              return (
                <View
                  key={host.id}
                  className="flex-row items-center gap-2 rounded-control bg-secondary px-3 py-2">
                  <View className="flex-1 gap-0.5">
                    <Text className="text-body font-medium text-foreground">
                      {account?.fullName ?? `Người dùng ${host.userId.slice(-6)}`}
                    </Text>
                    <Text className="text-label text-muted-foreground">
                      {account?.email ?? host.userId}
                    </Text>
                  </View>
                  {canEdit ? (
                    <>
                      <Button
                        variant="ghost"
                        className="min-h-11"
                        accessibilityLabel={`Bỏ phân công host ${account?.fullName ?? host.userId}`}
                        disabled={mutationPending}
                        onPress={() => confirmRemove('HOST', account, host.userId)}>
                        <Text>Bỏ</Text>
                      </Button>
                      {account ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          accessibilityLabel={`Xoá tài khoản host ${account.fullName}`}
                          disabled={deleteUser.isPending}
                          onPress={() => openDelete(account)}>
                          <Icon as={Trash2Icon} className="size-4 text-destructive-strong" />
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </View>
              );
            })
          )}

          {canEdit ? (
            <View className="gap-1.5 pt-1">
              <Text className="text-label font-medium text-foreground">Thêm host vào sự kiện</Text>
              {availableHosts.length === 0 ? (
                <Text className="text-label text-muted-foreground">
                  Không còn tài khoản HOST để phân công. Tạo tài khoản ở trên nếu cần.
                </Text>
              ) : (
                availableHosts.map((account) => (
                  <View
                    key={account.id}
                    className="flex-row items-center gap-2 rounded-control bg-card px-3 py-2">
                    <View className="flex-1 gap-0.5">
                      <Text className="text-body text-foreground">{account.fullName}</Text>
                      <Text className="text-label text-muted-foreground">{account.email}</Text>
                    </View>
                    <Button
                      variant="secondary"
                      className="min-h-11"
                      accessibilityLabel={`Phân công host ${account.fullName}`}
                      disabled={mutationPending}
                      onPress={() => void assignHostToEvent(account)}>
                      <Text>Phân công</Text>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      accessibilityLabel={`Xoá tài khoản host ${account.fullName}`}
                      disabled={deleteUser.isPending}
                      onPress={() => openDelete(account)}>
                      <Icon as={Trash2Icon} className="size-4 text-destructive-strong" />
                    </Button>
                  </View>
                ))
              )}
            </View>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 px-4">
          <View className="flex-row items-center gap-2">
            <Icon as={ScanLineIcon} className="size-4 text-primary" />
            <CardTitle className="text-section">Nhân sự soát vé (STAFF)</CardTitle>
          </View>
          <StatusPill label={`${formatNumber(staff.length)} nhân sự`} tone="info" />
        </CardHeader>
        <CardContent className="gap-2 px-4">
          <Text className="text-label text-muted-foreground">
            STAFF chỉ thấy sự kiện này và chỉ soát được vé của sự kiện được phân công.
          </Text>

          {staff.length === 0 ? (
            <Text className="text-label text-muted-foreground">Chưa phân công nhân sự.</Text>
          ) : (
            staff.map((member) => {
              const account = staffById.get(member.userId);
              return (
                <View
                  key={member.id}
                  className="flex-row items-center gap-2 rounded-control bg-secondary px-3 py-2">
                  <View className="flex-1 gap-0.5">
                    <Text className="text-body font-medium text-foreground">
                      {account?.fullName ?? `Người dùng ${member.userId.slice(-6)}`}
                    </Text>
                    <Text className="text-label text-muted-foreground">
                      {account?.email ?? member.userId}
                    </Text>
                  </View>
                  {canEdit ? (
                    <>
                      <Button
                        variant="ghost"
                        className="min-h-11"
                        accessibilityLabel={`Bỏ phân công nhân sự ${account?.fullName ?? member.userId}`}
                        disabled={mutationPending}
                        onPress={() => confirmRemove('STAFF', account, member.userId)}>
                        <Text>Bỏ</Text>
                      </Button>
                      {account ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          accessibilityLabel={`Xoá tài khoản nhân sự ${account.fullName}`}
                          disabled={deleteUser.isPending}
                          onPress={() => openDelete(account)}>
                          <Icon as={Trash2Icon} className="size-4 text-destructive-strong" />
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </View>
              );
            })
          )}

          {canEdit ? (
            <View className="gap-1.5 pt-1">
              <Text className="text-label font-medium text-foreground">
                Thêm nhân sự vào sự kiện
              </Text>
              {availableStaff.length === 0 ? (
                <Text className="text-label text-muted-foreground">
                  Không còn tài khoản STAFF để phân công. Tạo tài khoản ở trên nếu cần.
                </Text>
              ) : (
                availableStaff.map((account) => (
                  <View
                    key={account.id}
                    className="flex-row items-center gap-2 rounded-control bg-card px-3 py-2">
                    <View className="flex-1 gap-0.5">
                      <Text className="text-body text-foreground">{account.fullName}</Text>
                      <Text className="text-label text-muted-foreground">{account.email}</Text>
                    </View>
                    <Button
                      variant="secondary"
                      className="min-h-11"
                      accessibilityLabel={`Phân công nhân sự ${account.fullName}`}
                      disabled={mutationPending}
                      onPress={() => void assignStaffToEvent(account)}>
                      <Text>Phân công</Text>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      accessibilityLabel={`Xoá tài khoản nhân sự ${account.fullName}`}
                      disabled={deleteUser.isPending}
                      onPress={() => openDelete(account)}>
                      <Icon as={Trash2Icon} className="size-4 text-destructive-strong" />
                    </Button>
                  </View>
                ))
              )}
            </View>
          ) : null}
        </CardContent>
      </Card>

      <ModalSheet
        visible={deleteTarget !== null}
        title="Xoá tài khoản?"
        onClose={() => {
          if (!deleteUser.isPending) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        footer={
          <>
            <Button
              variant="secondary"
              className="min-h-12 flex-1"
              disabled={deleteUser.isPending}
              onPress={() => {
                setDeleteTarget(null);
                setDeleteError(null);
              }}>
              <Text>Huỷ</Text>
            </Button>
            <Button
              variant="destructive"
              className="min-h-12 flex-1"
              disabled={
                deleteUser.isPending || assignmentsQuery.isLoading || assignmentsQuery.isError
              }
              onPress={() => void confirmDelete()}>
              <Text>{deleteUser.isPending ? 'Đang xoá…' : 'Xoá tài khoản'}</Text>
            </Button>
          </>
        }>
        {deleteTarget ? (
          <>
            <Text className="text-body text-muted-foreground">
              {`${deleteTarget.fullName} (${deleteTarget.email}) sẽ bị xoá khỏi đội ngũ. Không thể hoàn tác.`}
            </Text>
            {assignmentsQuery.isLoading ? (
              <Text className="text-label text-muted-foreground">
                Đang kiểm tra phân công sự kiện…
              </Text>
            ) : assignmentsQuery.isError ? (
              <View className="gap-2">
                <Notice
                  tone="error"
                  title="Không tải được phân công sự kiện"
                  message="Chưa kiểm tra được tài khoản đang phụ trách sự kiện nào."
                />
                <Button
                  variant="secondary"
                  className="min-h-12 self-start"
                  onPress={() => void assignmentsQuery.refetch()}>
                  <Text>Thử lại</Text>
                </Button>
              </View>
            ) : assignments.length > 0 ? (
              <Notice
                tone="warning"
                title={`Đang được phân công vào ${assignments.length} sự kiện`}
                message={`${assignments
                  .map((assignment) => `${assignment.eventName} · ${ROLE_LABEL[assignment.role]}`)
                  .join('\n')}\nXoá tài khoản sẽ bỏ toàn bộ phân công này.`}
              />
            ) : null}
            {deleteError ? (
              <Notice tone="error" title="Chưa xoá được tài khoản" message={deleteError} />
            ) : null}
          </>
        ) : null}
      </ModalSheet>
    </Screen>
  );
}
