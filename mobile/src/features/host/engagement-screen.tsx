import { useLocalSearchParams } from 'expo-router';
import {
  BarChart3Icon,
  CalendarDaysIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  MapPinIcon,
  MessageSquareIcon,
  RadioIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { Screen } from '@/components/screen';
import { SegmentedTabs, type SegmentItem } from '@/components/segmented-tabs';
import { StatusPill } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useHostEvents, type HostEvent } from '@/features/host/api';
import {
  eventSessions,
  findEventForSession,
  firstHostSession,
  hostErrorText,
  presenterPath,
  presenterUrl,
  routeParam,
} from '@/features/host/lib';
import { PollsPanel } from '@/features/host/polls-panel';
import { QaPanel } from '@/features/host/qa-panel';
import { QuizPanel } from '@/features/host/quiz-panel';

type EngagementTab = 'qa' | 'polls' | 'quiz';

const TABS: SegmentItem<EngagementTab>[] = [
  { value: 'qa', label: 'Hỏi & Đáp', icon: MessageSquareIcon },
  { value: 'polls', label: 'Bình chọn', icon: BarChart3Icon },
  { value: 'quiz', label: 'Quiz', icon: RadioIcon },
];

type Selection = {
  eventId: string;
  sessionId: string;
};

export function HostEngagementScreen({
  backLabel,
  onBack,
}: {
  backLabel?: string;
  onBack?: () => void;
} = {}) {
  const params = useLocalSearchParams<{ eventId?: string; sessionId?: string }>();
  const paramEventId = routeParam(params.eventId);
  const paramSessionId = routeParam(params.sessionId);

  const eventsQuery = useHostEvents();
  const events = eventsQuery.data ?? [];

  const [manualSelection, setManualSelection] = useState<{
    key: string;
    selection: Selection | null;
  } | null>(null);
  const [tab, setTab] = useState<EngagementTab>('qa');
  const [linkError, setLinkError] = useState<string | null>(null);

  const paramKey = `${paramEventId}|${paramSessionId}`;

  // A deep link from the events list selects its session. A manual choice or
  // "Đổi phiên" wins until the route params change again.
  const paramSelection = useMemo<Selection | null>(() => {
    const list = eventsQuery.data;
    if (!list) return null;

    if (paramSessionId) {
      const event = findEventForSession(list, paramSessionId);
      if (event) return { eventId: event.id, sessionId: paramSessionId };
    }

    if (paramEventId) {
      const event = list.find((item) => item.id === paramEventId);
      const session = firstHostSession(event);
      if (event && session) return { eventId: event.id, sessionId: session.id };
    }

    return null;
  }, [eventsQuery.data, paramEventId, paramSessionId]);

  const selection = manualSelection?.key === paramKey ? manualSelection.selection : paramSelection;

  const selectedEvent = events.find((event) => event.id === selection?.eventId) ?? null;
  const selectedSession =
    selectedEvent?.sessions.find((session) => session.id === selection?.sessionId) ?? null;

  async function openPresenter() {
    if (!selectedSession) return;
    const url = presenterUrl(selectedSession.id);
    if (!url) return;
    setLinkError(null);
    try {
      await Linking.openURL(url);
    } catch {
      setLinkError('Không mở được trình duyệt. Kiểm tra địa chỉ web console rồi thử lại.');
    }
  }

  function chooseSession(eventId: string, sessionId: string) {
    setManualSelection({ key: paramKey, selection: { eventId, sessionId } });
    setTab('qa');
    setLinkError(null);
  }

  function openPicker() {
    setManualSelection({ key: paramKey, selection: null });
    setLinkError(null);
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Tương tác trực tiếp"
        subtitle="Điều khiển Hỏi & Đáp, bình chọn và quiz theo thời gian thực."
        backLabel={backLabel}
        onBack={onBack}
      />

      {eventsQuery.isPending ? (
        <LoadingBlock rows={3} label="Đang tải sự kiện" />
      ) : eventsQuery.isError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(
            eventsQuery.error,
            'Không tải được sự kiện được phân công. Thử lại sau ít phút.'
          )}
          onRetry={() => void eventsQuery.refetch()}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDaysIcon}
          title="Chưa được phân công sự kiện"
          description="Liên hệ ban tổ chức để được gán vào sự kiện bạn phụ trách."
        />
      ) : !selection ? (
        <SessionPicker events={events} preferredEventId={paramEventId} onChoose={chooseSession} />
      ) : !selectedEvent || !selectedSession ? (
        <View className="gap-3">
          <ErrorState
            variant="inline"
            message="Phiên đã chọn không còn tồn tại. Chọn phiên khác để tiếp tục."
            onRetry={openPicker}
            retryLabel="Chọn phiên khác"
          />
        </View>
      ) : (
        <>
          <Card className="gap-3 py-4">
            <CardContent className="gap-3 px-4">
              <View className="flex-row items-start gap-2">
                <View className="flex-1 gap-1">
                  <Text className="text-section text-foreground">{selectedSession.title}</Text>
                  <Text className="text-label text-muted-foreground">
                    {selectedEvent.name} · {selectedSession.speaker}
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
                    <Text className="text-label text-muted-foreground">
                      {formatDateTime(selectedSession.startTime)}
                    </Text>
                  </View>
                </View>
                <StatusPill
                  label={selectedSession.isLive ? 'Đang diễn ra' : 'Chưa bắt đầu'}
                  tone={selectedSession.isLive ? 'success' : 'neutral'}
                />
              </View>
              <Button
                variant="outline"
                className="min-h-11 self-stretch"
                accessibilityLabel="Chọn phiên tương tác khác"
                onPress={openPicker}>
                <Text>Đổi phiên</Text>
              </Button>
            </CardContent>
          </Card>

          <Card className="gap-2 py-4">
            <CardContent className="gap-2 px-4">
              <Text className="text-section text-foreground">Bản trình chiếu</Text>
              {presenterUrl(selectedSession.id) ? (
                <Button
                  className="min-h-12"
                  accessibilityLabel="Mở bản trình chiếu trên web"
                  onPress={() => void openPresenter()}>
                  <Icon as={ExternalLinkIcon} className="size-4" />
                  <Text>Mở bản trình chiếu trên web</Text>
                </Button>
              ) : (
                <View className="gap-2 rounded-control bg-secondary p-3">
                  <Text className="text-body text-foreground">
                    Chưa cấu hình địa chỉ web console trên ứng dụng. Mở đường dẫn này trên máy tính
                    đã đăng nhập host:
                  </Text>
                  <Text selectable className="font-mono text-body text-primary">
                    {presenterPath(selectedSession.id)}
                  </Text>
                </View>
              )}
              {linkError ? (
                <Text className="text-label text-destructive-strong">{linkError}</Text>
              ) : null}
            </CardContent>
          </Card>

          <SegmentedTabs items={TABS} value={tab} onChange={setTab} label="Chọn phần tương tác" />

          {tab === 'qa' ? (
            <QaPanel key={selectedSession.id} sessionId={selectedSession.id} />
          ) : null}
          {tab === 'polls' ? (
            <PollsPanel key={selectedSession.id} sessionId={selectedSession.id} />
          ) : null}
          {tab === 'quiz' ? (
            <QuizPanel key={selectedSession.id} sessionId={selectedSession.id} />
          ) : null}
        </>
      )}
    </Screen>
  );
}

function SessionPicker({
  events,
  preferredEventId,
  onChoose,
}: {
  events: HostEvent[];
  preferredEventId: string;
  onChoose: (eventId: string, sessionId: string) => void;
}) {
  const ordered = [...events].sort((a, b) => {
    if (a.id === preferredEventId) return -1;
    if (b.id === preferredEventId) return 1;
    return 0;
  });

  return (
    <View className="gap-3">
      <Text className="text-section text-foreground">Chọn phiên tương tác</Text>

      {ordered.map((event) => {
        const sessions = eventSessions(event);
        return (
          <Card key={event.id} className="gap-3 py-4">
            <CardContent className="gap-2 px-4">
              <Text className="text-section text-foreground">{event.name}</Text>
              <View className="flex-row items-center gap-1.5">
                <Icon as={MapPinIcon} className="size-4 text-muted-foreground" />
                <Text className="flex-1 text-label text-muted-foreground">{event.venue}</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
                <Text className="flex-1 text-label text-muted-foreground">
                  {formatDateTime(event.startTime)}
                </Text>
              </View>

              {sessions.length === 0 ? (
                <Text className="text-body text-muted-foreground">
                  Sự kiện chưa có phiên nào được thiết lập.
                </Text>
              ) : (
                sessions.map((session) => (
                  <Pressable
                    key={session.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Chọn phiên ${session.title}`}
                    onPress={() => onChoose(event.id, session.id)}
                    className="min-h-14 flex-row items-center gap-2 rounded-control bg-secondary px-3 py-2 active:opacity-70">
                    <View
                      className={cn(
                        'size-2 rounded-full',
                        session.isLive ? 'bg-success' : 'bg-muted-foreground'
                      )}
                    />
                    <View className="flex-1 gap-0.5">
                      <Text className="text-body font-semibold text-foreground">
                        {session.title}
                      </Text>
                      <Text className="text-label text-muted-foreground" numberOfLines={1}>
                        {session.speaker} · {formatDateTime(session.startTime)}
                      </Text>
                    </View>
                    <StatusPill
                      label={session.isLive ? 'Live' : 'Chưa mở'}
                      tone={session.isLive ? 'success' : 'neutral'}
                    />
                    <Icon as={ChevronRightIcon} className="size-4 text-muted-foreground" />
                  </Pressable>
                ))
              )}
            </CardContent>
          </Card>
        );
      })}
    </View>
  );
}
