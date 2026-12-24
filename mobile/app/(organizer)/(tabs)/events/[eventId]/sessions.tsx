import { useLocalSearchParams } from 'expo-router';
import { PencilLineIcon, PlusIcon, PresentationIcon, RadioIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  useCreateSession,
  useOrganizerEvent,
  useUpdateSession,
  type Session,
} from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { LoadingBlock } from '@/components/loading-state';
import { ModalSheet } from '@/components/modal-sheet';
import { Notice } from '@/components/notice';
import { StatusPill } from '@/components/status-pill';
import {
  eventErrorText,
  formatDateTime,
  fromLocalDateTimeInput,
  toLocalDateTimeInput,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

type Editor = { session: Session | null };

export default function EventSessionsScreen() {
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const { user } = useAuth();
  const canEdit = user?.role === 'ORGANIZER';
  const eventQuery = useOrganizerEvent(eventId);
  const event = eventQuery.data;
  const createSession = useCreateSession(eventId ?? '');
  const updateSession = useUpdateSession(eventId ?? '');

  const [editor, setEditor] = useState<Editor | null>(null);
  const [title, setTitle] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const pending = createSession.isPending || updateSession.isPending;

  function openEditor(session: Session | null) {
    setEditor({ session });
    setTitle(session?.title ?? '');
    setSpeaker(session?.speaker ?? '');
    setStartTime(
      session ? toLocalDateTimeInput(session.startTime) : toLocalDateTimeInput(event?.startTime)
    );
    setEndTime(
      session ? toLocalDateTimeInput(session.endTime) : toLocalDateTimeInput(event?.endTime)
    );
    setIsLive(session?.isLive ?? false);
    setErrors({});
    setFormError(null);
    setNotice(null);
  }

  async function submit() {
    if (!editor) return;
    setFormError(null);

    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Nhập tiêu đề phiên.';
    if (!speaker.trim()) next.speaker = 'Nhập tên diễn giả.';
    const startIso = fromLocalDateTimeInput(startTime);
    const endIso = fromLocalDateTimeInput(endTime);
    if (!startIso) next.startTime = 'Sai định dạng YYYY-MM-DDTHH:mm.';
    if (!endIso) next.endTime = 'Sai định dạng YYYY-MM-DDTHH:mm.';
    if (startIso && endIso && Date.parse(endIso) <= Date.parse(startIso)) {
      next.endTime = 'Giờ kết thúc phải sau giờ bắt đầu.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !startIso || !endIso) return;

    try {
      if (editor.session) {
        await updateSession.mutateAsync({
          sessionId: editor.session.id,
          body: {
            title: title.trim(),
            speaker: speaker.trim(),
            startTime: startIso,
            endTime: endIso,
            isLive,
          },
        });
        setNotice({ tone: 'success', message: 'Đã cập nhật phiên.' });
      } else {
        await createSession.mutateAsync({
          title: title.trim(),
          speaker: speaker.trim(),
          startTime: startIso,
          endTime: endIso,
          isLive,
        });
        setNotice({ tone: 'success', message: 'Đã thêm phiên.' });
      }
      setEditor(null);
    } catch (error) {
      setFormError(eventErrorText(toNetworkError(error)));
    }
  }

  async function toggleLive(session: Session) {
    setNotice(null);
    try {
      await updateSession.mutateAsync({
        sessionId: session.id,
        body: { isLive: !session.isLive },
      });
      setNotice({
        tone: 'success',
        message: session.isLive ? 'Đã tắt live phiên.' : 'Đã bật live phiên.',
      });
    } catch (error) {
      setNotice({ tone: 'error', message: eventErrorText(toNetworkError(error)) });
    }
  }

  const back = () => goBack(eventId ? org.event(eventId) : org.events);

  if (eventQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Phiên" backLabel="Sự kiện" onBack={back} />
        <LoadingBlock rows={3} />
      </Screen>
    );
  }

  if (eventQuery.isError || !event) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Phiên" backLabel="Sự kiện" onBack={back} />
        <ErrorState variant="card"
          title="Không tải được phiên"
          error={eventQuery.error}
          onRetry={() => void eventQuery.refetch()}
        />
      </Screen>
    );
  }

  const liveCount = event.sessions.filter((session) => session.isLive).length;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Phiên"
        subtitle={`${event.sessions.length} phiên · ${liveCount} đang live`}
        backLabel={event.name}
        onBack={back}
        right={
          canEdit ? (
            <Button accessibilityLabel="Thêm phiên" onPress={() => openEditor(null)}>
              <Icon as={PlusIcon} className="size-4" />
              <Text>Thêm</Text>
            </Button>
          ) : undefined
        }
      />

      {notice ? <Notice tone={notice.tone} message={notice.message} /> : null}

      {event.sessions.length === 0 ? (
        <EmptyState
          icon={PresentationIcon}
          title="Chưa có phiên"
          description="Thêm phiên để host Q&A, poll và quiz với người tham dự."
          actionLabel={canEdit ? 'Thêm phiên đầu tiên' : undefined}
          onAction={canEdit ? () => openEditor(null) : undefined}
        />
      ) : (
        event.sessions.map((session) => (
          <Card key={session.id}>
            <CardContent className="gap-2 p-4">
              <View className="flex-row items-start gap-2">
                <View className="flex-1 gap-0.5">
                  <Text className="text-body font-medium text-foreground">{session.title}</Text>
                  <Text className="text-label text-muted-foreground">{session.speaker}</Text>
                </View>
                <StatusPill
                  label={session.isLive ? 'Đang diễn ra' : 'Chưa live'}
                  tone={session.isLive ? 'success' : 'neutral'}
                />
              </View>
              <Text className="text-label text-muted-foreground">
                {formatDateTime(session.startTime)} – {formatDateTime(session.endTime)}
              </Text>
              {canEdit ? (
                <View className="flex-row gap-2">
                  <Button
                    variant="secondary"
                    className="min-h-11 flex-1"
                    accessibilityLabel={`Sửa phiên ${session.title}`}
                    onPress={() => openEditor(session)}>
                    <Icon as={PencilLineIcon} className="size-4" />
                    <Text>Sửa</Text>
                  </Button>
                  <Button
                    variant="secondary"
                    className="min-h-11 flex-1"
                    accessibilityLabel={
                      session.isLive
                        ? `Tắt live phiên ${session.title}`
                        : `Bật live phiên ${session.title}`
                    }
                    disabled={updateSession.isPending}
                    onPress={() => void toggleLive(session)}>
                    <Icon as={RadioIcon} className="size-4" />
                    <Text>{session.isLive ? 'Tắt live' : 'Bật live'}</Text>
                  </Button>
                </View>
              ) : null}
            </CardContent>
          </Card>
        ))
      )}

      <ModalSheet
        visible={editor !== null}
        title={editor?.session ? 'Sửa phiên' : 'Thêm phiên'}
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
              <Text>{pending ? 'Đang lưu…' : editor?.session ? 'Lưu thay đổi' : 'Thêm phiên'}</Text>
            </Button>
          </>
        }>
        {formError ? <Notice tone="error" message={formError} /> : null}
        <Field label="Tiêu đề" error={errors.title}>
          <Input
            accessibilityLabel="Tiêu đề phiên"
            placeholder="Opening Keynote"
            value={title}
            onChangeText={setTitle}
            editable={!pending}
          />
        </Field>
        <Field label="Diễn giả" error={errors.speaker}>
          <Input
            accessibilityLabel="Tên diễn giả"
            placeholder="Alex Nguyen"
            value={speaker}
            onChangeText={setSpeaker}
            editable={!pending}
          />
        </Field>
        <Field label="Bắt đầu" error={errors.startTime} hint="Giờ Việt Nam, YYYY-MM-DDTHH:mm.">
          <Input
            accessibilityLabel="Giờ bắt đầu phiên"
            autoCapitalize="none"
            autoCorrect={false}
            value={startTime}
            onChangeText={setStartTime}
            editable={!pending}
          />
        </Field>
        <Field label="Kết thúc" error={errors.endTime} hint="Phải sau giờ bắt đầu.">
          <Input
            accessibilityLabel="Giờ kết thúc phiên"
            autoCapitalize="none"
            autoCorrect={false}
            value={endTime}
            onChangeText={setEndTime}
            editable={!pending}
          />
        </Field>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isLive }}
          accessibilityLabel="Bật live phiên"
          onPress={() => setIsLive((value) => !value)}
          className="min-h-12 flex-row items-center gap-3 rounded-control bg-secondary px-3">
          <View
            className={`size-5 items-center justify-center rounded border-2 ${
              isLive ? 'border-primary bg-primary' : 'border-muted-foreground bg-transparent'
            }`}>
            {isLive ? <View className="size-2 rounded-sm bg-primary-foreground" /> : null}
          </View>
          <Text className="flex-1 text-body text-foreground">Bật live ngay</Text>
        </Pressable>
      </ModalSheet>
    </Screen>
  );
}
