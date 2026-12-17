import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import {
  AlertTriangleIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  DatabaseIcon,
  MapPinIcon,
  RefreshCwIcon,
  ScanLineIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { api, getServerOffsetMs, recordServerDate } from '@/api/client';
import { unwrap } from '@/api/errors';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { formatDateTime } from '@/lib/format';
import { getMeta, META_KEYS, countCachedTickets } from '@/lib/offline/cache';
import { getOfflineDb } from '@/lib/offline/db';
import { getCachedPublicKey, refreshPublicKey } from '@/lib/offline/public-key';
import { cacheTicketsForEvent } from '@/lib/offline/staff-cache';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';
import {
  loadStaffSelection,
  saveStaffSelection,
  STAFF_GATES,
  type StaffSelection,
} from '@/features/sync/staff-selection';

type StaffEvent = {
  id: string;
  name: string;
  venue: string;
  startTime: string;
};

const ENGAGEMENT_HREF = '/(staff)/engagement' as unknown as Href;

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function StaffEventsScreen() {
  const [selection, setSelection] = useState<StaffSelection | null>(null);
  const [caching, setCaching] = useState(false);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [cacheError, setCacheError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadStaffSelection().then((value) => {
      if (active) setSelection(value);
    });
    return () => {
      active = false;
    };
  }, []);

  const eventsQuery = useQuery({
    queryKey: ['staff-events'],
    queryFn: async () => {
      const result = await api.GET('/api/events');
      recordServerDate(result.response);
      return unwrap(result, 'Không tải được danh sách sự kiện.').events as StaffEvent[];
    },
  });

  const cacheQuery = useQuery({
    queryKey: ['staff-cache', selection?.eventId, cacheVersion],
    enabled: Boolean(selection?.eventId),
    queryFn: async () => {
      const db = await getOfflineDb();
      const eventId = selection?.eventId ?? undefined;
      const [count, lastAt, lastEventId, key] = await Promise.all([
        countCachedTickets(db, eventId),
        getMeta(db, META_KEYS.lastCacheAt),
        getMeta(db, META_KEYS.lastCacheEventId),
        getCachedPublicKey(db),
      ]);
      return {
        count,
        lastAt: lastEventId === eventId ? lastAt : null,
        hasKey: Boolean(key),
      };
    },
  });

  function selectEvent(event: StaffEvent) {
    if (!selection) return;
    const next = { ...selection, eventId: event.id, eventName: event.name };
    setSelection(next);
    setCacheMessage(null);
    setCacheError(null);
    void saveStaffSelection(next);
  }

  function selectGate(gate: string) {
    if (!selection) return;
    const next = { ...selection, gate };
    setSelection(next);
    void saveStaffSelection(next);
  }

  async function handleCache() {
    if (!selection?.eventId) return;
    setCaching(true);
    setCacheError(null);
    setCacheMessage(null);
    try {
      const db = await getOfflineDb();
      await saveStaffSelection(selection);
      const result = await cacheTicketsForEvent({
        db,
        eventId: selection.eventId,
        eventName: selection.eventName,
      });
      await refreshPublicKey(db, { force: true });
      setCacheMessage(
        result.cached > 0
          ? `Đã lưu ${result.cached} vé (${result.pages} trang).`
          : 'Sự kiện chưa có vé nào — kiểm tra lại trước khi ra cổng.'
      );
      setCacheVersion((value) => value + 1);
    } catch (error) {
      setCacheError(errorText(error, 'Không tải được cache vé. Kiểm tra kết nối mạng.'));
    } finally {
      setCaching(false);
    }
  }

  const selected = selection?.eventId
    ? eventsQuery.data?.find((event) => event.id === selection.eventId)
    : null;
  const offsetSeconds = Math.round(getServerOffsetMs() / 1000);
  const offsetDrifted = Math.abs(getServerOffsetMs()) > 2 * 60 * 1000;
  const cachedCount = cacheQuery.data?.count ?? 0;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <View testID="staff-events-screen" className="gap-1">
        <Text className="text-title text-foreground">Cổng soát vé</Text>
        <Text className="text-body text-muted-foreground">
          Chọn sự kiện và cổng, tải cache vé rồi mở máy quét.
        </Text>
      </View>

      <Card className="border-0 shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Sự kiện</CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {eventsQuery.isPending ? (
            <View className="flex-row items-center gap-2 py-4">
              <ActivityIndicator color={colors.primary} />
              <Text className="text-body text-muted-foreground">Đang tải sự kiện…</Text>
            </View>
          ) : eventsQuery.isError ? (
            <View className="gap-2 py-2">
              <Text className="text-body text-destructive-strong">
                {errorText(eventsQuery.error, 'Không tải được sự kiện.')}
              </Text>
              <Button
                variant="outline"
                className="min-h-12"
                onPress={() => void eventsQuery.refetch()}>
                <Icon as={RefreshCwIcon} className="size-4" />
                <Text>Thử lại</Text>
              </Button>
            </View>
          ) : eventsQuery.data.length === 0 ? (
            <Text className="py-4 text-body text-muted-foreground">
              Chưa được phân công sự kiện nào. Liên hệ ban tổ chức để được gán vào sự kiện.
            </Text>
          ) : (
            eventsQuery.data.map((event) => {
              const isSelected = event.id === selection?.eventId;
              return (
                <Pressable
                  key={event.id}
                  testID="staff-event-option"
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Chọn sự kiện ${event.name}`}
                  onPress={() => selectEvent(event)}
                  className={cn(
                    'min-h-14 gap-1 rounded-card px-4 py-3',
                    isSelected
                      ? 'bg-primary/10'
                      : 'bg-card shadow-sm shadow-black/5 active:bg-secondary'
                  )}>
                  <View className="flex-row items-center gap-2">
                    {isSelected ? (
                      <Icon as={CheckCircle2Icon} className="size-4 text-primary" />
                    ) : null}
                    <Text className="flex-1 text-body font-semibold text-foreground">
                      {event.name}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Icon as={MapPinIcon} className="size-3 text-muted-foreground" />
                    <Text className="text-label text-muted-foreground">{event.venue}</Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Icon as={CalendarDaysIcon} className="size-3 text-muted-foreground" />
                    <Text className="text-label text-muted-foreground">
                      {formatDateTime(event.startTime)}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Cổng vào</CardTitle>
        </CardHeader>
        <CardContent className="flex-row flex-wrap gap-2 px-4">
          {STAFF_GATES.map((gate, index) => {
            const active = selection?.gate === gate;
            return (
              <Button
                key={gate}
                variant={active ? 'default' : 'outline'}
                className="min-h-12 flex-1 basis-[45%]"
                accessibilityState={{ selected: active }}
                onPress={() => selectGate(gate)}>
                <Text>{`Cổng ${index + 1}`}</Text>
              </Button>
            );
          })}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Cache vé offline</CardTitle>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <View className="flex-row flex-wrap items-center gap-2">
            <Badge variant="secondary">
              <Icon as={DatabaseIcon} className="size-3" />
              <Text>{`${cachedCount} vé trong máy`}</Text>
            </Badge>
            <Badge
              variant="secondary"
              className={cacheQuery.data?.hasKey ? undefined : 'bg-warning/15'}>
              <Text>{cacheQuery.data?.hasKey ? 'Đã có public key' : 'Chưa có public key'}</Text>
            </Badge>
          </View>

          <Text className="text-label text-muted-foreground">
            {cacheQuery.data?.lastAt
              ? `Cache lúc ${formatDateTime(cacheQuery.data.lastAt)}`
              : 'Chưa tải cache cho sự kiện này.'}
          </Text>
          <Text className="text-label text-muted-foreground">
            {offsetDrifted
              ? `Đồng hồ thiết bị lệch ${Math.abs(offsetSeconds)}s so với máy chủ — kiểm tra giờ máy.`
              : 'Đồng hồ máy chủ: trong ngưỡng an toàn.'}
          </Text>

          {cachedCount === 0 && cacheQuery.data?.lastAt ? (
            <View className="flex-row items-start gap-2 rounded-control bg-warning/15 p-3">
              <Icon as={AlertTriangleIcon} className="mt-0.5 size-4 text-warning-foreground" />
              <Text className="flex-1 text-label text-foreground">
                Cache 0 vé: quét offline sẽ chỉ xếp hàng, không kết luận xanh. Kiểm tra sự kiện đã
                có vé chưa.
              </Text>
            </View>
          ) : null}

          {cacheMessage ? <Text className="text-label text-foreground">{cacheMessage}</Text> : null}
          {cacheError ? (
            <Text className="text-label text-destructive-strong">{cacheError}</Text>
          ) : null}

          <Button
            testID="staff-cache-button"
            className="min-h-12"
            disabled={!selection?.eventId || caching}
            onPress={() => void handleCache()}>
            <Icon as={DatabaseIcon} className="size-4" />
            <Text>{caching ? 'Đang tải cache…' : 'Tải cache vé'}</Text>
          </Button>
        </CardContent>
      </Card>

      {selected || selection?.eventName ? (
        <Text className="text-label text-muted-foreground">
          Đang chọn: {selected?.name ?? selection?.eventName} · {selection?.gate}
        </Text>
      ) : (
        <Text className="text-label text-muted-foreground">Chưa chọn sự kiện.</Text>
      )}

      <Button
        variant="secondary"
        className="min-h-12"
        disabled={!selection?.eventId}
        onPress={() => router.navigate(ENGAGEMENT_HREF)}>
        <Text>Điều khiển tương tác</Text>
      </Button>

      <Button
        testID="staff-open-scanner"
        size="lg"
        className="min-h-14"
        disabled={!selection?.eventId}
        onPress={() => router.navigate('/(staff)/scanner')}>
        <Icon as={ScanLineIcon} className="size-5" />
        <Text>Mở máy quét</Text>
      </Button>
    </Screen>
  );
}
