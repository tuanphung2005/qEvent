import { router } from 'expo-router';
import {
  CalendarDaysIcon,
  ChevronRightIcon,
  MapPinIcon,
  RadioIcon,
  UsersIcon,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { PanelHeader } from '@/components/panel-header';
import { Screen } from '@/components/screen';
import { StatusPill } from '@/components/status-pill';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useHostEvents, type HostEvent, type HostSession } from '@/features/host/api';
import {
  eventSessions,
  firstHostSession,
  hostErrorText,
  liveSessionCount,
} from '@/features/host/lib';

function openSession(event: HostEvent, session: HostSession) {
  router.navigate({
    pathname: '/(host)/(tabs)/engagement',
    params: { eventId: event.id, sessionId: session.id },
  });
}

export default function HostEventsScreen() {
  const eventsQuery = useHostEvents();
  const events = eventsQuery.data ?? [];

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Sự kiện được phân công"
        subtitle="Mở phiên đang diễn ra để điều khiển Hỏi & Đáp, bình chọn và quiz."
      />

      <PanelHeader
        icon={CalendarDaysIcon}
        title="Sự kiện"
        count={events.length}
        onRefresh={() => void eventsQuery.refetch()}
        refreshing={eventsQuery.isFetching}
      />

      {eventsQuery.isPending ? (
        <LoadingBlock rows={3} label="Đang tải sự kiện" />
      ) : eventsQuery.isError ? (
        <ErrorState
          variant="inline"
          message={hostErrorText(
            eventsQuery.error,
            'Không tải được danh sách sự kiện. Thử lại sau ít phút.'
          )}
          onRetry={() => void eventsQuery.refetch()}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDaysIcon}
          title="Chưa được phân công sự kiện"
          description="Liên hệ ban tổ chức để được gán vào sự kiện bạn phụ trách."
        />
      ) : (
        events.map((event) => {
          const sessions = eventSessions(event);
          const liveCount = liveSessionCount(event);
          const primarySession = firstHostSession(event);

          return (
            <Card key={event.id} className="gap-3 py-4">
              <CardHeader className="gap-2 px-4">
                <View className="flex-row items-start gap-2">
                  <CardTitle className="flex-1 text-section text-foreground">
                    {event.name}
                  </CardTitle>
                  <StatusPill
                    label={liveCount > 0 ? `${liveCount} đang diễn ra` : 'Chưa diễn ra'}
                    tone={liveCount > 0 ? 'success' : 'neutral'}
                  />
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Icon as={MapPinIcon} className="size-4 text-muted-foreground" />
                  <Text className="flex-1 text-label text-muted-foreground">{event.venue}</Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
                  <Text className="flex-1 text-label text-muted-foreground">
                    {formatDateTime(event.startTime)} – {formatDateTime(event.endTime)}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Icon as={UsersIcon} className="size-4 text-muted-foreground" />
                  <Text className="text-label text-muted-foreground">
                    {sessions.length} phiên · {liveCount} đang diễn ra
                  </Text>
                </View>
              </CardHeader>

              <CardContent className="gap-2 px-4">
                {sessions.length === 0 ? (
                  <Text className="text-body text-muted-foreground">
                    Sự kiện chưa có phiên nào được thiết lập.
                  </Text>
                ) : (
                  sessions.map((session) => (
                    <Pressable
                      key={session.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Mở tương tác phiên ${session.title}`}
                      onPress={() => openSession(event, session)}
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

                <Button
                  className="min-h-12"
                  disabled={!primarySession}
                  accessibilityLabel={`Mở tương tác sự kiện ${event.name}`}
                  onPress={() => {
                    if (primarySession) openSession(event, primarySession);
                  }}>
                  <Icon as={RadioIcon} className="size-4" />
                  <Text>{liveCount > 0 ? 'Mở phiên đang diễn ra' : 'Mở phiên tương tác'}</Text>
                </Button>
              </CardContent>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
