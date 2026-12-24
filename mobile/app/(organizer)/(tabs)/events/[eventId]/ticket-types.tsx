import { useLocalSearchParams } from 'expo-router';
import { PencilLineIcon, PlusIcon, TicketIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  useCreateTicketType,
  useOrganizerEvent,
  useUpdateTicketType,
  type TicketType,
} from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { LoadingBlock } from '@/components/loading-state';
import { ModalSheet } from '@/components/modal-sheet';
import { Notice } from '@/components/notice';
import { eventErrorText, formatMoney, formatNumber } from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

type Editor = { ticketType: TicketType | null };

export default function EventTicketTypesScreen() {
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const { user } = useAuth();
  const canEdit = user?.role === 'ORGANIZER';
  const eventQuery = useOrganizerEvent(eventId);
  const event = eventQuery.data;
  const createType = useCreateTicketType(eventId ?? '');
  const updateType = useUpdateTicketType(eventId ?? '');

  const [editor, setEditor] = useState<Editor | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('0');
  const [quota, setQuota] = useState('100');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const pending = createType.isPending || updateType.isPending;

  function openEditor(ticketType: TicketType | null, preset?: { name: string; price: string }) {
    setEditor({ ticketType });
    setName(ticketType?.name ?? preset?.name ?? '');
    setPrice(String(ticketType?.price ?? preset?.price ?? 0));
    setQuota(String(ticketType?.quota ?? event?.maxCapacity ?? 100));
    setErrors({});
    setFormError(null);
    setNotice(null);
  }

  async function submit() {
    if (!editor) return;
    setFormError(null);

    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Nhập tên loại vé.';
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      next.price = 'Giá vé là số không âm.';
    }
    const parsedQuota = Number(quota);
    if (!Number.isInteger(parsedQuota) || parsedQuota < 1) {
      next.quota = 'Quota là số nguyên từ 1 trở lên.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      if (editor.ticketType) {
        await updateType.mutateAsync({
          ticketTypeId: editor.ticketType.id,
          body: { name: name.trim(), price: parsedPrice, quota: parsedQuota },
        });
        setNotice({ tone: 'success', message: 'Đã cập nhật loại vé.' });
      } else {
        await createType.mutateAsync({ name: name.trim(), price: parsedPrice, quota: parsedQuota });
        setNotice({ tone: 'success', message: 'Đã thêm loại vé.' });
      }
      setEditor(null);
    } catch (error) {
      const apiError = toNetworkError(error);
      if (apiError.code === 'QUOTA_BELOW_SOLD') {
        setErrors({ quota: eventErrorText(apiError) });
        return;
      }
      setFormError(eventErrorText(apiError));
    }
  }

  const back = () => goBack(eventId ? org.event(eventId) : org.events);

  if (eventQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Loại vé" backLabel="Sự kiện" onBack={back} />
        <LoadingBlock rows={3} />
      </Screen>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Loại vé" backLabel="Sự kiện" onBack={back} />
        <ErrorState variant="card"
          title="Không tải được loại vé"
          error={eventQuery.error}
          onRetry={() => void eventQuery.refetch()}
        />
      </Screen>
    );
  }

  const sold = event.ticketTypes.reduce((sum, type) => sum + type.soldCount, 0);
  const freeTypes = event.ticketTypes.filter((type) => type.price === 0);
  const overCapacity = event.ticketTypes.filter((type) => type.quota > event.maxCapacity);
  const quotaNumber = Number(quota);
  const showQuotaWarning =
    Boolean(editor) && Number.isFinite(quotaNumber) && quotaNumber > event.maxCapacity;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Loại vé"
        subtitle={`${formatNumber(event.ticketTypes.length)} loại · ${formatNumber(sold)} vé đã bán`}
        backLabel={event.name}
        onBack={back}
        right={
          canEdit ? (
            <Button accessibilityLabel="Thêm loại vé" onPress={() => openEditor(null)}>
              <Icon as={PlusIcon} className="size-4" />
              <Text>Thêm</Text>
            </Button>
          ) : undefined
        }
      />

      {notice ? <Notice tone={notice.tone} message={notice.message} /> : null}

      {freeTypes.length === 0 ? (
        <Notice
          tone="warning"
          title="Cần loại vé giá 0 cho lời mời"
          message='Lời mời chỉ dùng được loại vé có giá 0. Thêm loại vé "Khách mời" trước khi tạo mã mời.'
        />
      ) : (
        <Notice
          tone="success"
          message={`Có ${formatNumber(freeTypes.length)} loại vé miễn phí dùng được cho lời mời: ${freeTypes
            .map((type) => type.name)
            .join(', ')}.`}
        />
      )}

      {overCapacity.length > 0 ? (
        <Notice
          tone="warning"
          title="Có loại vé vượt sức chứa sự kiện"
          message={`${overCapacity
            .map((type) => type.name)
            .join(
              ', '
            )} có quota lớn hơn ${formatNumber(event.maxCapacity)}. Vẫn lưu được nhưng nên cân đối lại.`}
        />
      ) : null}

      {event.ticketTypes.length === 0 ? (
        <EmptyState
          icon={TicketIcon}
          title="Chưa có loại vé"
          description="Thêm loại vé với giá và quota để bắt đầu bán vé cho sự kiện."
          actionLabel={canEdit ? 'Thêm loại vé đầu tiên' : undefined}
          onAction={canEdit ? () => openEditor(null) : undefined}
        />
      ) : (
        event.ticketTypes.map((type) => (
          <Card key={type.id}>
            <CardContent className="gap-2 p-4">
              <View className="flex-row items-start gap-2">
                <View className="flex-1 gap-0.5">
                  <Text className="text-body font-medium text-foreground">{type.name}</Text>
                  <Text className="text-label text-muted-foreground">
                    {formatMoney(type.price)} · quota {formatNumber(type.quota)}
                  </Text>
                </View>
                {type.price === 0 ? <Text className="text-label text-success">Vé mời</Text> : null}
              </View>
              <Text className="text-label text-muted-foreground">
                Đã bán {formatNumber(type.soldCount)} · còn lại {formatNumber(type.available)}
              </Text>
              {canEdit ? (
                <Button
                  variant="secondary"
                  className="min-h-11 self-stretch"
                  accessibilityLabel={`Sửa loại vé ${type.name}`}
                  onPress={() => openEditor(type)}>
                  <Icon as={PencilLineIcon} className="size-4" />
                  <Text>Sửa</Text>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ))
      )}

      {canEdit && freeTypes.length === 0 ? (
        <Button
          variant="secondary"
          accessibilityLabel="Thêm loại vé Khách mời giá 0"
          onPress={() => openEditor(null, { name: 'Khách mời', price: '0' })}>
          <Icon as={PlusIcon} className="size-4" />
          <Text>Thêm loại vé Khách mời</Text>
        </Button>
      ) : null}

      <ModalSheet
        visible={editor !== null}
        title={editor?.ticketType ? 'Sửa loại vé' : 'Thêm loại vé'}
        onClose={() => setEditor(null)}
        footer={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              disabled={pending}
              onPress={() => setEditor(null)}>
              <Text>Huỷ</Text>
            </Button>
            <Button className="flex-1" disabled={pending} onPress={() => void submit()}>
              <Text>
                {pending ? 'Đang lưu…' : editor?.ticketType ? 'Lưu thay đổi' : 'Thêm loại vé'}
              </Text>
            </Button>
          </>
        }>
        {formError ? <Notice tone="error" message={formError} /> : null}
        <Field label="Tên loại vé" error={errors.name}>
          <Input
            accessibilityLabel="Tên loại vé"
            placeholder="Standard"
            value={name}
            onChangeText={setName}
            editable={!pending}
          />
        </Field>
        <Field label="Giá (₫)" error={errors.price} hint="Giá 0 dành cho vé mời.">
          <Input
            accessibilityLabel="Giá vé"
            keyboardType="number-pad"
            value={price}
            onChangeText={setPrice}
            editable={!pending}
          />
        </Field>
        <Field label="Quota" error={errors.quota} hint="Không được thấp hơn số vé đã bán.">
          <Input
            accessibilityLabel="Quota loại vé"
            keyboardType="number-pad"
            value={quota}
            onChangeText={setQuota}
            editable={!pending}
          />
        </Field>
        {showQuotaWarning ? (
          <Notice
            tone="warning"
            message={`Quota ${formatNumber(quotaNumber)} vượt sức chứa sự kiện (${formatNumber(
              event.maxCapacity
            )}). Vẫn lưu được nhưng có thể không phát hành hết vé.`}
          />
        ) : null}
      </ModalSheet>
    </Screen>
  );
}
