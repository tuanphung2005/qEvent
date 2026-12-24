import { useLocalSearchParams, useRouter } from 'expo-router';
import { Share2Icon, TicketPlusIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Share, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  useCreateInvite,
  useEventInvites,
  useOrganizerEvent,
  useRevokeInvite,
  type EventInvite,
} from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { FilterChips } from '@/components/filter-chips';
import { LoadingBlock } from '@/components/loading-state';
import { ModalSheet } from '@/components/modal-sheet';
import { Notice } from '@/components/notice';
import { StatusPill } from '@/components/status-pill';
import {
  eventErrorText,
  formatDate,
  formatNumber,
  fromLocalDateTimeInput,
  inviteStatus,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

type CreatedInvite = { code: string; invite: EventInvite };

export default function EventInvitesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;

  const eventQuery = useOrganizerEvent(eventId);
  const event = eventQuery.data;
  const invitesQuery = useEventInvites(eventId ?? '');
  const createInvite = useCreateInvite(eventId ?? '');
  const revokeInvite = useRevokeInvite(eventId ?? '');

  const [ticketTypeId, setTicketTypeId] = useState('');
  const [label, setLabel] = useState('');
  const [maxUses, setMaxUses] = useState('1');
  const [expiresAt, setExpiresAt] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const freeTypes = (event?.ticketTypes ?? []).filter((type) => type.price === 0);
  const invites = invitesQuery.data ?? [];
  const selectableTypeId = freeTypes.some((type) => type.id === ticketTypeId)
    ? ticketTypeId
    : (freeTypes[0]?.id ?? '');
  const back = () => goBack(eventId ? org.event(eventId) : org.events);

  async function submit() {
    setFormError(null);
    setNotice(null);
    if (!selectableTypeId) {
      setFormError('Chọn loại vé giá 0 trước khi tạo lời mời.');
      return;
    }

    const next: Record<string, string> = {};
    const uses = Number(maxUses);
    if (!Number.isInteger(uses) || uses < 1 || uses > 1000) {
      next.maxUses = 'Số lượt là số nguyên từ 1 đến 1000.';
    }
    let expiryIso: string | undefined;
    if (expiresAt.trim()) {
      const parsed = fromLocalDateTimeInput(expiresAt);
      if (!parsed) {
        next.expiresAt = 'Sai định dạng YYYY-MM-DDTHH:mm.';
      } else if (Date.parse(parsed) <= Date.now()) {
        next.expiresAt = 'Thời điểm hết hạn phải ở tương lai.';
      } else {
        expiryIso = parsed;
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      const result = await createInvite.mutateAsync({
        eventId: eventId ?? '',
        ticketTypeId: selectableTypeId,
        label: label.trim() || undefined,
        maxUses: uses,
        expiresAt: expiryIso,
      });
      setCreated({ code: result.code, invite: result.invite });
      setLabel('');
      setMaxUses('1');
      setExpiresAt('');
    } catch (error) {
      setFormError(eventErrorText(toNetworkError(error)));
    }
  }

  async function shareInvite(code: string) {
    const link = `qevent://join/${code}`;
    const message = event
      ? `Tham gia ${event.name} trên qEvent\nMã mời: ${code}\nLiên kết: ${link}`
      : `Mã mời qEvent: ${code}\nLiên kết: ${link}`;
    try {
      await Share.share({ message, title: 'Lời mời sự kiện' });
    } catch {
      setNotice({ tone: 'error', message: 'Không mở được chia sẻ. Chọn mã và sao chép thủ công.' });
    }
  }

  function confirmRevoke(invite: EventInvite) {
    Alert.alert(
      'Thu hồi lời mời?',
      'Mã này sẽ không dùng được nữa. Vé đã phát hành từ lời mời vẫn giữ nguyên.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Thu hồi',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setNotice(null);
              try {
                await revokeInvite.mutateAsync(invite.id);
                setNotice({ tone: 'success', message: 'Đã thu hồi lời mời.' });
              } catch (error) {
                setNotice({ tone: 'error', message: eventErrorText(toNetworkError(error)) });
              }
            })();
          },
        },
      ]
    );
  }

  if (eventQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Lời mời" backLabel="Sự kiện" onBack={back} />
        <LoadingBlock rows={3} />
      </Screen>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Lời mời" backLabel="Sự kiện" onBack={back} />
        <ErrorState variant="card"
          title="Không tải được lời mời"
          error={eventQuery.error}
          onRetry={() => void eventQuery.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Lời mời"
        subtitle={`${event.name} · ${formatNumber(invites.length)} lời mời`}
        backLabel={event.name}
        onBack={back}
      />

      {notice ? <Notice tone={notice.tone} message={notice.message} /> : null}

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Tạo lời mời</CardTitle>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <Text className="text-label text-muted-foreground">
            Lời mời cấp một vé miễn phí mỗi lượt. Chỉ loại vé giá 0 mới dùng được, nên hãy tạo loại
            vé “Khách mời” trước.
          </Text>

          {freeTypes.length === 0 ? (
            <EmptyState
              title="Chưa có loại vé miễn phí"
              description="Tạo một loại vé có giá 0 trong mục Loại vé trước khi mở lời mời."
              actionLabel="Mở loại vé"
              onAction={() => router.push(org.eventTicketTypes(event.id))}
            />
          ) : (
            <>
              {formError ? <Notice tone="error" message={formError} /> : null}
              <Field label="Loại vé" hint="Chỉ hiện các loại vé có giá 0.">
                <FilterChips
                  label="Chọn loại vé miễn phí"
                  options={freeTypes.map((type) => ({ value: type.id, label: type.name }))}
                  value={selectableTypeId}
                  onChange={setTicketTypeId}
                />
              </Field>
              <Field label="Nhãn" hint="Không bắt buộc. Ví dụ: Khách của ban tổ chức.">
                <Input
                  accessibilityLabel="Nhãn lời mời"
                  placeholder="Khách của ban tổ chức"
                  maxLength={120}
                  value={label}
                  onChangeText={setLabel}
                  editable={!createInvite.isPending}
                />
              </Field>
              <Field label="Số lượt" error={errors.maxUses} hint="Từ 1 đến 1000.">
                <Input
                  accessibilityLabel="Số lượt dùng lời mời"
                  keyboardType="number-pad"
                  value={maxUses}
                  onChangeText={setMaxUses}
                  editable={!createInvite.isPending}
                />
              </Field>
              <Field
                label="Hết hạn"
                error={errors.expiresAt}
                hint="Không bắt buộc. Giờ Việt Nam, YYYY-MM-DDTHH:mm.">
                <Input
                  accessibilityLabel="Thời điểm hết hạn lời mời"
                  placeholder="2026-12-19T23:59"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={expiresAt}
                  onChangeText={setExpiresAt}
                  editable={!createInvite.isPending}
                />
              </Field>
              <Button
                className="self-start"
                disabled={createInvite.isPending || !selectableTypeId}
                onPress={() => void submit()}>
                <Icon as={TicketPlusIcon} className="size-4" />
                <Text>{createInvite.isPending ? 'Đang tạo…' : 'Tạo lời mời'}</Text>
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 px-4">
          <CardTitle className="text-section">Lời mời của sự kiện</CardTitle>
          <Text className="text-label text-muted-foreground">{formatNumber(invites.length)}</Text>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {invitesQuery.isLoading ? <LoadingBlock rows={2} /> : null}

          {invitesQuery.isError ? (
            <ErrorState variant="card"
              title="Không tải được lời mời"
              error={invitesQuery.error}
              onRetry={() => void invitesQuery.refetch()}
            />
          ) : null}

          {!invitesQuery.isLoading && !invitesQuery.isError && invites.length === 0 ? (
            <Text className="text-label text-muted-foreground">
              Chưa có lời mời. Tạo lời mời đầu tiên để gửi khách tham dự.
            </Text>
          ) : null}

          {invites.map((invite) => {
            const state = inviteStatus(invite.status);
            return (
              <View key={invite.id} className="gap-2 rounded-control bg-secondary px-3 py-2">
                <View className="flex-row items-start gap-2">
                  <View className="flex-1 gap-0.5">
                    <Text className="text-body font-medium text-foreground">
                      {invite.label ?? 'Không nhãn'}
                    </Text>
                    <Text className="text-label text-muted-foreground">
                      {formatNumber(invite.usedCount)}/{formatNumber(invite.maxUses)} lượt ·{' '}
                      {invite.expiresAt
                        ? `hết hạn ${formatDate(invite.expiresAt)}`
                        : 'không hết hạn'}
                    </Text>
                  </View>
                  <StatusPill label={state.label} tone={state.tone} />
                </View>
                {invite.status === 'ACTIVE' ? (
                  <Button
                    variant="ghost"
                    className="min-h-11 self-start"
                    accessibilityLabel={`Thu hồi lời mời ${invite.label ?? invite.id}`}
                    disabled={revokeInvite.isPending}
                    onPress={() => confirmRevoke(invite)}>
                    <Text>Thu hồi</Text>
                  </Button>
                ) : null}
              </View>
            );
          })}
        </CardContent>
      </Card>

      <ModalSheet
        visible={created !== null}
        title="Lời mời đã sẵn sàng"
        onClose={() => setCreated(null)}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onPress={() => setCreated(null)}>
              <Text>Đóng</Text>
            </Button>
            <Button
              className="flex-1"
              disabled={!created}
              onPress={() => created && void shareInvite(created.code)}>
              <Icon as={Share2Icon} className="size-4" />
              <Text>Chia sẻ</Text>
            </Button>
          </>
        }>
        <Notice
          tone="warning"
          title="Mã chỉ hiện một lần"
          message="Sao chép hoặc chia sẻ ngay. Đóng bảng này là không xem lại được mã."
        />
        {created ? (
          <>
            <View className="gap-1 rounded-control bg-secondary p-3">
              <Text className="text-label uppercase text-muted-foreground">Mã mời</Text>
              <Text selectable className="font-mono text-body text-foreground">
                {created.code}
              </Text>
            </View>
            <View className="gap-1 rounded-control bg-secondary p-3">
              <Text className="text-label uppercase text-muted-foreground">Liên kết tham gia</Text>
              <Text selectable className="text-body text-foreground">
                qevent://join/{created.code}
              </Text>
            </View>
            <Text className="text-label text-muted-foreground">
              {created.invite.label ?? 'Không nhãn'} · {created.invite.maxUses} lượt
            </Text>
          </>
        ) : null}
      </ModalSheet>
    </Screen>
  );
}
