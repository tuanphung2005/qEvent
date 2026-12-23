import { useNetworkState } from 'expo-network';
import { useFocusEffect } from 'expo-router';
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ClockIcon,
  CloudUploadIcon,
  InboxIcon,
  RefreshCwIcon,
  Trash2Icon,
  WifiOffIcon,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { messageFor } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { partitionQueue } from '@/features/sync/queue-view';
import { loadStaffSelection, type StaffSelection } from '@/features/sync/staff-selection';
import { SYNC_TIMEOUT_MS } from '@/features/sync/sync-timeout';
import { withTimeout } from '@/lib/with-timeout';
import { formatDateTime } from '@/lib/format';
import type { OfflineDb } from '@/lib/offline/db';
import { getOfflineDb } from '@/lib/offline/db';
import { listQueue, removeFromQueue, type QueuedScan } from '@/lib/offline/queue';
import { syncQueue, type SyncSummary } from '@/lib/offline/sync';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

const QUEUE_PAGE = 500;

const RESULT_ROWS = [
  { key: 'synced', label: 'Đã đồng bộ', tone: 'success' },
  { key: 'conflicts', label: 'Xung đột', tone: 'warning' },
  { key: 'duplicates', label: 'Quét trùng', tone: 'neutral' },
  { key: 'errors', label: 'Lỗi', tone: 'error' },
  { key: 'transient', label: 'Chưa gửi', tone: 'neutral' },
] as const;

const TONE_TEXT: Record<string, string> = {
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  neutral: 'text-foreground',
  error: 'text-destructive-strong',
};

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function rowError(item: QueuedScan): string | null {
  if (!item.lastError) return null;
  return messageFor(item.lastError, item.lastError);
}

function scanClock(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function SyncScreen({
  onLeave,
  backLabel,
  onBack,
}: {
  onLeave: () => void;
  backLabel?: string;
  onBack?: () => void;
}) {
  const network = useNetworkState();
  const online = network.isConnected !== false && network.isInternetReachable !== false;
  const { user } = useAuth();

  const [selection, setSelection] = useState<StaffSelection | null>(null);
  const [db, setDb] = useState<OfflineDb | null>(null);
  const [queue, setQueue] = useState<QueuedScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [summary, setSummary] = useState<SyncSummary | null>(null);
  const [summaryEventId, setSummaryEventId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<QueuedScan | null>(null);
  const [deleting, setDeleting] = useState(false);

  // One automatic attempt per (event, queue size) while online. A failed sync
  // leaves the size unchanged, so this cannot spin; a successful batch shrinks
  // the queue and the next batch runs once.
  const autoSyncedFor = useRef<string | null>(null);

  const eventId = selection?.eventId ?? null;

  const refreshQueue = useCallback(async (database: OfflineDb, forEventId: string | null) => {
    if (!forEventId) {
      setQueue([]);
      return;
    }
    setQueue(await listQueue(database, forEventId, QUEUE_PAGE));
  }, []);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const [loaded, database] = await Promise.all([loadStaffSelection(), getOfflineDb()]);
        if (!mounted) return;
        setSelection(loaded);
        setDb(database);
        await refreshQueue(database, loaded.eventId);
      } catch {
        if (mounted) {
          setLoadError('Không mở được hàng đợi trên máy. Kiểm tra dung lượng rồi thử lại.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshQueue]);

  useFocusEffect(
    useCallback(() => {
      if (!db) return;
      let mounted = true;
      void loadStaffSelection()
        .then((loaded) => {
          if (!mounted) return;
          setSelection(loaded);
          void refreshQueue(db, loaded.eventId).catch(() => undefined);
        })
        .catch(() => undefined);
      return () => {
        mounted = false;
      };
    }, [db, refreshQueue])
  );

  const runSync = useCallback(async () => {
    if (!db || !eventId || syncing) return;
    if (!online) {
      setSyncError('Không có mạng. Hàng đợi vẫn được giữ trên máy và sẽ tự đồng bộ khi có kết nối.');
      return;
    }

    setSyncing(true);
    setSyncError(null);
    try {
      const result = await withTimeout(
        syncQueue({ db, eventId, userId: user?.id }),
        SYNC_TIMEOUT_MS,
        'Đồng bộ quá lâu. Kiểm tra kết nối tới máy chủ rồi thử lại.'
      );
      setSummary(result);
      setSummaryEventId(eventId);
    } catch (error) {
      setSyncError(errorText(error, 'Đồng bộ thất bại. Thử lại khi mạng ổn định.'));
    } finally {
      // Even a timed-out request may have cleared rows server-side; re-read.
      await refreshQueue(db, eventId);
      setSyncing(false);
    }
  }, [db, eventId, online, refreshQueue, syncing, user?.id]);

  const buckets = partitionQueue(queue);
  const exhaustedIds = new Set(buckets.exhausted.map((item) => item.ticketId));
  const queuedCount = queue.length;
  const foreignCount = queue.filter(
    (item) => item.userId && item.userId !== user?.id
  ).length;

  useEffect(() => {
    if (!online) {
      autoSyncedFor.current = null;
      return;
    }
    // A drained queue must re-arm the automatic attempt for the next scan.
    if (queuedCount === 0) {
      autoSyncedFor.current = null;
      return;
    }
    if (!db || !eventId || syncing) return;
    if (buckets.retryable.length === 0) return;
    const key = `${eventId}:${queuedCount}`;
    if (autoSyncedFor.current === key) return;
    autoSyncedFor.current = key;
    void runSync();
  }, [online, db, eventId, queuedCount, syncing, buckets.retryable.length, runSync]);

  function switchEvent() {
    onLeave();
  }

  async function confirmDelete() {
    if (!db || !pendingDelete) return;
    setDeleting(true);
    try {
      await removeFromQueue(db, [pendingDelete.ticketId]);
      await refreshQueue(db, eventId);
      setPendingDelete(null);
    } catch (error) {
      setSyncError(errorText(error, 'Không xoá được lượt quét. Thử lại.'));
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <Screen contentClassName="items-center justify-center" edges={['top', 'left', 'right']}>
        <ActivityIndicator color={colors.primary} />
        <Text className="mt-3 text-body text-muted-foreground">Đang mở hàng đợi…</Text>
      </Screen>
    );
  }

  if (loadError) {
    return (
      <Screen contentClassName="items-center justify-center gap-3" edges={['top', 'left', 'right']}>
        <Text className="text-center text-section text-foreground">Không mở được đồng bộ</Text>
        <Text className="text-center text-body text-muted-foreground">{loadError}</Text>
        <Button size="lg" className="min-h-14" onPress={switchEvent}>
          <Text>Quay lại cổng soát vé</Text>
        </Button>
      </Screen>
    );
  }

  if (!eventId) {
    return (
      <Screen contentClassName="items-center justify-center gap-3" edges={['top', 'left', 'right']}>
        <Icon as={InboxIcon} className="size-10 text-muted-foreground" />
        <Text className="text-center text-section text-foreground">Chưa chọn sự kiện</Text>
        <Text className="text-center text-body text-muted-foreground">
          Chọn sự kiện và tải cache trước khi đồng bộ lượt quét offline.
        </Text>
        <Button size="lg" className="min-h-14" onPress={switchEvent}>
          <Text>Chọn sự kiện</Text>
        </Button>
      </Screen>
    );
  }

  const summaryForThisEvent = summaryEventId === eventId ? summary : null;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        testID="staff-sync-screen"
        title="Đồng bộ offline"
        subtitle={`${selection?.eventName ?? 'Sự kiện đã chọn'} · ${selection?.gate ?? '—'}`}
        backLabel={backLabel}
        onBack={onBack}
      />

      <Card className="border-0">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Hàng đợi trên máy</CardTitle>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <View className="flex-row flex-wrap items-center gap-2">
            <Badge variant="secondary">
              <Icon as={CloudUploadIcon} className="size-3" />
              <Text>{`${queuedCount} lượt chờ`}</Text>
            </Badge>
            <Badge variant="secondary" className={online ? 'bg-success/15' : 'bg-warning/15'}>
              <Icon as={online ? CloudUploadIcon : WifiOffIcon} className="size-3" />
              <Text>{online ? 'Đang có mạng' : 'Ngoại tuyến'}</Text>
            </Badge>
            {buckets.exhausted.length > 0 ? (
              <Badge variant="secondary" className="bg-destructive/10">
                <Icon as={AlertTriangleIcon} className="size-3" />
                <Text className="text-destructive-strong">
                  {`${buckets.exhausted.length} lỗi cần xử lý`}
                </Text>
              </Badge>
            ) : null}
          </View>

          <Text className="text-label text-muted-foreground">
            {online
              ? 'Có mạng: hệ thống tự đồng bộ khi mở màn hình, hoặc bấm nút bên dưới.'
              : 'Không có mạng: lượt quét vẫn nằm trong máy, tự đồng bộ khi có kết nối trở lại.'}
          </Text>

          {foreignCount > 0 ? (
            <View className="flex-row items-start gap-2 rounded-control bg-warning/15 p-3">
              <Icon as={AlertTriangleIcon} className="mt-0.5 size-4 text-warning-foreground" />
              <Text className="flex-1 text-label text-foreground">
                {`${foreignCount} lượt thuộc tài khoản khác. Chỉ đồng bộ được khi đăng nhập lại đúng tài khoản đã quét.`}
              </Text>
            </View>
          ) : null}

          <Button
            testID="staff-sync-run"
            size="lg"
            className="min-h-14"
            disabled={!online || queuedCount === 0 || syncing}
            onPress={() => void runSync()}>
            <Icon as={syncing ? RefreshCwIcon : CloudUploadIcon} className="size-5" />
            <Text>{syncing ? 'Đang đồng bộ…' : 'Đồng bộ ngay'}</Text>
          </Button>

          {!online && queuedCount > 0 ? (
            <Text className="text-label text-warning-foreground">
              Chưa đồng bộ được khi ngoại tuyến — không mất lượt nào.
            </Text>
          ) : null}
          {syncError ? (
            <Text className="text-label text-destructive-strong">{syncError}</Text>
          ) : null}
        </CardContent>
      </Card>

      {summaryForThisEvent ? (
        <Card className="border-0">
          <CardHeader className="px-4">
            <CardTitle className="text-section">Kết quả lần đồng bộ gần nhất</CardTitle>
          </CardHeader>
          <CardContent className="gap-2 px-4">
            <View className="flex-row flex-wrap gap-2">
              {RESULT_ROWS.map((row) => (
                <View
                  key={row.key}
                  className={cn(
                    'min-w-[45%] flex-1 gap-0.5 rounded-control px-3 py-2',
                    row.key === 'synced' && 'bg-success/15',
                    row.key === 'conflicts' && 'bg-warning/15',
                    row.key === 'duplicates' && 'bg-secondary',
                    row.key === 'errors' && 'bg-destructive/10',
                    row.key === 'transient' && 'bg-secondary'
                  )}>
                  <Text className={cn('text-label', TONE_TEXT[row.tone])}>{row.label}</Text>
                  <Text className={cn('text-title', TONE_TEXT[row.tone])}>
                    {summaryForThisEvent[row.key]}
                  </Text>
                </View>
              ))}
            </View>
            <View className="flex-row items-center gap-2">
              <Icon as={ClockIcon} className="size-3 text-muted-foreground" />
              <Text className="text-label text-muted-foreground">
                {summaryForThisEvent.processed > 0
                  ? `Đã xử lý ${summaryForThisEvent.processed} lượt trong lần này.`
                  : 'Chưa có lượt nào được gửi lên máy chủ.'}
              </Text>
            </View>
            {summaryForThisEvent.results.some((result) => result.status === 'CONFLICT') ? (
              <Text className="text-label text-foreground">
                Xung đột: vé đã được soát ở thiết bị khác. Giữ nguyên trạng thái trên máy chủ.
              </Text>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-0">
        <CardHeader className="px-4">
          <CardTitle className="text-section">
            {queuedCount === 0 ? 'Hàng đợi trống' : `Chi tiết ${queuedCount} lượt`}
          </CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {queuedCount === 0 ? (
            <View className="items-center gap-2 py-4">
              <Icon as={CheckCircle2Icon} className="size-8 text-success" />
              <Text className="text-center text-body text-foreground">
                Không có lượt quét nào cần đồng bộ.
              </Text>
              <Text className="text-center text-label text-muted-foreground">
                Lượt quét offline sẽ xuất hiện ở đây cho tới khi máy chủ xác nhận.
              </Text>
            </View>
          ) : (
            queue.map((item) => {
              const exhausted = exhaustedIds.has(item.ticketId);
              return (
                <View
                  key={item.ticketId}
                  testID="staff-sync-item"
                  className="gap-1 rounded-control bg-card px-3 py-2 shadow-elevation-card">
                  <View className="flex-row items-center gap-2">
                    <View
                      className={cn(
                        'size-2 rounded-full',
                        exhausted ? 'bg-destructive' : 'bg-warning'
                      )}
                    />
                    <Text className="flex-1 text-body text-foreground">
                      {`Vé …${item.ticketId.slice(-6).toUpperCase()}`}
                    </Text>
                    <Text className="text-label text-muted-foreground">
                      {scanClock(item.scannedAt)}
                    </Text>
                  </View>
                  <Text className="text-label text-muted-foreground">
                    {`${item.userId && item.userId !== user?.id ? 'Tài khoản khác · ' : ''}${item.gate ?? 'chưa rõ cổng'} · thử ${item.attempts}/3`}
                  </Text>
                  {rowError(item) ? (
                    <Text className={cn('text-label', exhausted && 'text-destructive-strong')}>
                      {rowError(item)}
                    </Text>
                  ) : null}
                  {exhausted ? (
                    <Button
                      testID="staff-sync-delete"
                      variant="outline"
                      className="mt-1 min-h-12"
                      onPress={() => setPendingDelete(item)}>
                      <Icon as={Trash2Icon} className="size-4 text-destructive-strong" />
                      <Text>Xoá lượt lỗi</Text>
                    </Button>
                  ) : null}
                </View>
              );
            })
          )}

          {buckets.exhausted.length > 0 ? (
            <Text className="text-label text-muted-foreground">
              Lượt lỗi quá 3 lần không tự đồng bộ nữa. Xoá rồi quét lại vé đó để ghi nhận mới.
            </Text>
          ) : null}
        </CardContent>
      </Card>

      {pendingDelete ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !deleting) setPendingDelete(null);
          }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Xoá lượt quét lỗi?</DialogTitle>
              <DialogDescription>
                {`Lượt quét vé …${pendingDelete.ticketId.slice(-6).toUpperCase()} sẽ bị xoá khỏi máy và không đồng bộ nữa. Quét lại vé để ghi nhận lượt mới.`}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                className="min-h-12"
                disabled={deleting}
                onPress={() => setPendingDelete(null)}>
                <Text>Giữ lại</Text>
              </Button>
              <Button
                variant="destructive"
                className="min-h-12"
                disabled={deleting}
                onPress={() => void confirmDelete()}>
                <Text>{deleting ? 'Đang xoá…' : 'Xoá'}</Text>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {summaryForThisEvent && summaryForThisEvent.remaining > 0 ? (
        <Text className="text-center text-label text-muted-foreground">
          {`Còn ${summaryForThisEvent.remaining} lượt trong hàng đợi toàn máy · cập nhật ${formatDateTime(new Date())}`}
        </Text>
      ) : null}
    </Screen>
  );
}
