import { useLocalSearchParams } from 'expo-router';
import { Building2Icon, PencilLineIcon, PlusIcon } from 'lucide-react-native';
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
  useCreateRoom,
  useOrganizerEvent,
  useUpdateRoom,
  type Room,
} from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { LoadingBlock } from '@/components/loading-state';
import { ModalSheet } from '@/components/modal-sheet';
import { Notice } from '@/components/notice';
import { eventErrorText, formatNumber } from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

type Editor = { room: Room | null };

export default function EventRoomsScreen() {
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const { user } = useAuth();
  const canEdit = user?.role === 'ORGANIZER';
  const eventQuery = useOrganizerEvent(eventId);
  const event = eventQuery.data;
  const createRoom = useCreateRoom(eventId ?? '');
  const updateRoom = useUpdateRoom(eventId ?? '');

  const [editor, setEditor] = useState<Editor | null>(null);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('100');
  const [nameError, setNameError] = useState<string | null>(null);
  const [capacityError, setCapacityError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const pending = createRoom.isPending || updateRoom.isPending;

  function openEditor(room: Room | null) {
    setEditor({ room });
    setName(room?.name ?? '');
    setCapacity(String(room?.capacity ?? 100));
    setNameError(null);
    setCapacityError(null);
    setFormError(null);
    setSuccess(null);
  }

  async function submit() {
    if (!editor) return;
    setFormError(null);
    const nextNameError = name.trim() ? null : 'Nhập tên phòng.';
    const parsedCapacity = Number(capacity);
    const nextCapacityError =
      Number.isInteger(parsedCapacity) && parsedCapacity >= 1
        ? null
        : 'Sức chứa là số nguyên từ 1 trở lên.';
    setNameError(nextNameError);
    setCapacityError(nextCapacityError);
    if (nextNameError || nextCapacityError) return;

    try {
      if (editor.room) {
        await updateRoom.mutateAsync({
          roomId: editor.room.id,
          body: { name: name.trim(), capacity: parsedCapacity },
        });
        setSuccess('Đã cập nhật phòng.');
      } else {
        await createRoom.mutateAsync({ name: name.trim(), capacity: parsedCapacity });
        setSuccess('Đã thêm phòng.');
      }
      setEditor(null);
    } catch (error) {
      const apiError = toNetworkError(error);
      setFormError(eventErrorText(apiError));
    }
  }

  const back = () => goBack(eventId ? org.event(eventId) : org.events);

  if (eventQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Phòng" backLabel="Sự kiện" onBack={back} />
        <LoadingBlock rows={3} />
      </Screen>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Phòng" backLabel="Sự kiện" onBack={back} />
        <ErrorState variant="card"
          title="Không tải được phòng"
          error={eventQuery.error}
          onRetry={() => void eventQuery.refetch()}
        />
      </Screen>
    );
  }

  const totalCapacity = event.rooms.reduce((sum, room) => sum + room.capacity, 0);

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Phòng"
        subtitle={`${formatNumber(event.rooms.length)} phòng · tổng ${formatNumber(totalCapacity)} chỗ`}
        backLabel={event.name}
        onBack={back}
        right={
          canEdit ? (
            <Button accessibilityLabel="Thêm phòng" onPress={() => openEditor(null)}>
              <Icon as={PlusIcon} className="size-4" />
              <Text>Thêm</Text>
            </Button>
          ) : undefined
        }
      />

      {success ? <Notice tone="success" message={success} /> : null}

      {event.rooms.length === 0 ? (
        <EmptyState
          icon={Building2Icon}
          title="Chưa có phòng"
          description="Thêm phòng để chia khu vực và đối chiếu sức chứa khi soát vé."
          actionLabel={canEdit ? 'Thêm phòng đầu tiên' : undefined}
          onAction={canEdit ? () => openEditor(null) : undefined}
        />
      ) : (
        event.rooms.map((room) => (
          <Card key={room.id}>
            <CardContent className="flex-row items-center gap-3 p-4">
              <View className="flex-1 gap-0.5">
                <Text className="text-body font-medium text-foreground">{room.name}</Text>
                <Text className="text-label text-muted-foreground">
                  Sức chứa {formatNumber(room.capacity)} chỗ
                </Text>
              </View>
              {canEdit ? (
                <Button
                  variant="secondary"
                  accessibilityLabel={`Sửa phòng ${room.name}`}
                  onPress={() => openEditor(room)}>
                  <Icon as={PencilLineIcon} className="size-4" />
                  <Text>Sửa</Text>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ))
      )}

      <ModalSheet
        visible={editor !== null}
        title={editor?.room ? 'Sửa phòng' : 'Thêm phòng'}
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
              <Text>{pending ? 'Đang lưu…' : editor?.room ? 'Lưu thay đổi' : 'Thêm phòng'}</Text>
            </Button>
          </>
        }>
        {formError ? <Notice tone="error" message={formError} /> : null}
        <Field label="Tên phòng" error={nameError}>
          <Input
            accessibilityLabel="Tên phòng"
            placeholder="Main Hall"
            value={name}
            onChangeText={setName}
            editable={!pending}
          />
        </Field>
        <Field
          label="Sức chứa"
          error={capacityError}
          hint="Dùng để đối chiếu khi chia khu vực soát vé.">
          <Input
            accessibilityLabel="Sức chứa phòng"
            keyboardType="number-pad"
            value={capacity}
            onChangeText={setCapacity}
            editable={!pending}
          />
        </Field>
      </ModalSheet>
    </Screen>
  );
}
