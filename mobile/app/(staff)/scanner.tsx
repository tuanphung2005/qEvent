import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useNetworkState } from 'expo-network';
import {
  CameraIcon,
  HistoryIcon,
  KeyboardIcon,
  QrCodeIcon,
  ScanLineIcon,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Keyboard,
  Linking,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';
import { KeyboardAwareScrollView, useKeyboardState } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { getDeviceId } from '@/auth/token-store';
import { useAuth } from '@/auth/auth-context';
import { cn } from '@/lib/utils';
import type { OfflineDb } from '@/lib/offline/db';
import { getOfflineDb } from '@/lib/offline/db';
import { countQueue } from '@/lib/offline/queue';
import { getCachedPublicKey, refreshPublicKey } from '@/lib/offline/public-key';
import { colors } from '@/theme/tokens';
import { loadStaffSelection, type StaffSelection } from '@/features/sync/staff-selection';
import { performScan, type ScanRecord, type ScanTone } from '@/features/scanner/scan-service';
import { useScanFeedback } from '@/features/scanner/use-scan-feedback';

const TONE_SURFACE: Record<ScanTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-destructive-strong',
  neutral: 'bg-secondary',
};

const TONE_TEXT: Record<ScanTone, string> = {
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  error: 'text-destructive-foreground',
  neutral: 'text-foreground',
};

const TONE_LABEL: Record<ScanTone, string> = {
  success: 'HỢP LỆ',
  warning: 'CẦN KIỂM TRA',
  error: 'TỪ CHỐI',
  neutral: 'CHƯA KẾT LUẬN',
};

const TONE_DOT: Record<ScanTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-destructive',
  neutral: 'bg-muted-foreground',
};

const FLASH_COLOR: Record<ScanTone, string> = {
  success: colors.success,
  warning: colors.warning,
  error: colors.error,
  neutral: colors.card,
};

type HistoryItem = ScanRecord & { id: string };

function scanClock(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export default function StaffScannerScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const params = useLocalSearchParams<{ qrToken?: string }>();
  const { height } = useWindowDimensions();
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const cameraHeight = keyboardVisible ? 0 : Math.max(260, Math.round(height * 0.5));
  const [permission, requestPermission] = useCameraPermissions();
  const network = useNetworkState();
  const online = network.isConnected !== false && network.isInternetReachable !== false;
  const { flash, play } = useScanFeedback();

  const [selection, setSelection] = useState<StaffSelection | null>(null);
  const [db, setDb] = useState<OfflineDb | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [publicKeyPem, setPublicKeyPem] = useState<string | null>(null);
  const [queueCount, setQueueCount] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [active, setActive] = useState(false);
  const [manual, setManual] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const busy = useRef(false);
  const lastScan = useRef<{ code: string; at: number } | null>(null);
  const autoSubmitted = useRef<string | null>(null);

  useEffect(() => {
    if (!active) return;
    const tag = 'staff-scanner';
    void activateKeepAwakeAsync(tag).catch(() => undefined);
    return () => {
      void deactivateKeepAwake(tag).catch(() => undefined);
    };
  }, [active]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const [loaded, database, device] = await Promise.all([
          loadStaffSelection(),
          getOfflineDb(),
          getDeviceId(),
        ]);
        if (!mounted) return;
        setSelection(loaded);
        setDb(database);
        setDeviceId(device);

        const cached = await getCachedPublicKey(database);
        if (mounted) setPublicKeyPem(cached?.publicKey ?? null);
        if (loaded.eventId) setQueueCount(await countQueue(database, loaded.eventId));

        void refreshPublicKey(database).then((key) => {
          if (mounted && key) setPublicKeyPem(key.publicKey);
        });
      } catch {
        if (mounted) {
          setLoadError('Không mở được bộ nhớ offline trên máy. Kiểm tra dung lượng rồi thử lại.');
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      setActive(true);
      let mounted = true;
      void loadStaffSelection()
        .then((loaded) => {
          if (!mounted) return;
          setSelection(loaded);
          if (db && loaded.eventId) {
            void countQueue(db, loaded.eventId).then((count) => {
              if (mounted) setQueueCount(count);
            });
          }
        })
        .catch(() => undefined);
      return () => {
        mounted = false;
        setActive(false);
      };
    }, [db])
  );

  useEffect(() => {
    if (result) {
      AccessibilityInfo.announceForAccessibility(`${result.title}. ${result.detail}`);
    }
  }, [result]);

  const handleToken = useCallback(
    async (raw: string) => {
      const token = raw.trim();
      if (!token || !db || !selection?.eventId || !deviceId || busy.current) return;

      Keyboard.dismiss();
      const now = Date.now();
      if (lastScan.current?.code === token && now - lastScan.current.at < 3000) return;
      lastScan.current = { code: token, at: now };
      busy.current = true;
      setSubmitting(true);

      try {
        const record = await performScan({
          db,
          eventId: selection.eventId,
          userId,
          gate: selection.gate,
          deviceId,
          qrToken: token,
          publicKeyPem,
          online,
        });
        setResult(record);
        play(record);
        setHistory((items) => [{ ...record, id: `${now}` }, ...items].slice(0, 10));
        setManual('');
        setQueueCount(await countQueue(db, selection.eventId));
      } catch {
        const failure: ScanRecord = {
          tone: 'error',
          title: 'Chưa soát được',
          detail: 'Không đọc được kết quả. Thử lại hoặc dùng nhập tay.',
          beeps: 1,
          vibrate: 400,
          ticketId: null,
          at: new Date().toISOString(),
          queued: false,
        };
        setResult(failure);
        play(failure);
      } finally {
        busy.current = false;
        setSubmitting(false);
      }
    },
    [db, selection, deviceId, publicKeyPem, online, play, userId]
  );

  function onBarcodeScanned(scan: BarcodeScanningResult) {
    void handleToken(scan.data);
  }

  // shortcut: E2E-only seam (EXPO_PUBLIC_E2E=1) so Maestro/deep links can inject
  // a 30s token without slow UI typing; never enabled in production builds.
  useEffect(() => {
    if (process.env.EXPO_PUBLIC_E2E !== '1') return;
    const token = typeof params.qrToken === 'string' ? params.qrToken : null;
    if (!token || !selection?.eventId || !db || !deviceId) return;
    if (autoSubmitted.current === token) return;
    autoSubmitted.current = token;
    const timer = setTimeout(() => void handleToken(token), 0);
    return () => clearTimeout(timer);
  }, [params.qrToken, selection, db, deviceId, handleToken]);

  if (loadError) {
    return (
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center gap-3 p-6">
          <Text className="text-center text-section text-foreground">Không mở được máy quét</Text>
          <Text className="text-center text-body text-muted-foreground">{loadError}</Text>
          <Button
            size="lg"
            className="min-h-14"
            onPress={() => router.navigate('/(staff)/events')}>
            <Text>Quay lại cài đặt cổng</Text>
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  if (!selection) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={colors.primary} />
        <Text className="mt-3 text-body text-muted-foreground">Đang mở cổng soát vé…</Text>
      </SafeAreaView>
    );
  }

  if (!selection.eventId) {
    return (
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center gap-3 p-6">
          <Icon as={ScanLineIcon} className="size-10 text-muted-foreground" />
          <Text className="text-center text-section text-foreground">Chưa chọn sự kiện</Text>
          <Text className="text-center text-body text-muted-foreground">
            Chọn sự kiện, cổng và tải cache vé trước khi quét.
          </Text>
          <Button
            size="lg"
            className="min-h-14"
            onPress={() => router.navigate('/(staff)/events')}>
            <Text>Chọn sự kiện</Text>
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} className="flex-1 bg-background">
      <View
        testID="staff-scanner-screen"
        className="flex-row items-center justify-between px-4 py-2">
        <View className="flex-1 gap-0.5">
          <Text className="text-section text-foreground">
            {selection.eventName ?? 'Cổng soát vé'}
          </Text>
          <Text className="text-label text-muted-foreground">
            {selection.gate} · {queueCount} lượt chờ đồng bộ
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Badge variant="secondary" className={online ? 'bg-success/15' : 'bg-warning/15'}>
            <Text>{online ? 'Trực tuyến' : 'Ngoại tuyến'}</Text>
          </Badge>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đổi sự kiện hoặc cổng"
            hitSlop={8}
            className="min-h-12 flex-row items-center gap-1 px-2"
            onPress={() => router.navigate('/(staff)/events')}>
            <Icon as={QrCodeIcon} className="size-4 text-primary" />
            <Text className="text-label text-primary">Đổi</Text>
          </Pressable>
        </View>
      </View>

      <View style={{ height: cameraHeight }} className="relative overflow-hidden bg-foreground">
        {!permission ? (
          <View className="flex-1 items-center justify-center gap-2">
            <ActivityIndicator color={colors.card} />
            <Text className="text-body text-primary-foreground">Đang kiểm tra quyền camera…</Text>
          </View>
        ) : !permission.granted ? (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            <Icon as={CameraIcon} className="size-9 text-primary-foreground" />
            <Text className="text-center text-section text-primary-foreground">
              Cần quyền camera
            </Text>
            <Text className="text-center text-body text-primary-foreground/80">
              Cấp quyền camera để quét QR, hoặc nhập mã thủ công bên dưới.
            </Text>
            {permission.canAskAgain ? (
              <Button className="min-h-12" onPress={() => void requestPermission()}>
                <Text>Cho phép camera</Text>
              </Button>
            ) : (
              <Button
                variant="secondary"
                className="min-h-12"
                onPress={() => void Linking.openSettings()}>
                <Text>Mở Cài đặt</Text>
              </Button>
            )}
          </View>
        ) : active ? (
          <CameraView
            className="flex-1"
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={onBarcodeScanned}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="text-body text-primary-foreground">Camera tạm dừng</Text>
          </View>
        )}

        {permission?.granted && active ? (
          <View className="pointer-events-none absolute inset-0 items-center justify-center">
            <Text className="rounded-control bg-foreground/60 px-3 py-1 text-label text-primary-foreground">
              Căn mã QR vào giữa khung hình
            </Text>
          </View>
        ) : null}

        {flash ? (
          <View
            pointerEvents="none"
            className="absolute inset-0"
            style={{ backgroundColor: FLASH_COLOR[flash], opacity: 0.45 }}
          />
        ) : null}

        {submitting ? (
          <View className="absolute bottom-3 right-3 flex-row items-center gap-2 rounded-control bg-foreground/80 px-3 py-2">
            <ActivityIndicator color={colors.card} size="small" />
            <Text className="text-label text-primary-foreground">Đang soát…</Text>
          </View>
        ) : null}
      </View>

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 12, padding: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={16}>
        {result ? (
          <View
            testID="scanner-result"
            accessibilityLiveRegion="assertive"
            className={cn('gap-1 rounded-card p-4', TONE_SURFACE[result.tone])}>
            <Text className={cn('text-label', TONE_TEXT[result.tone])}>
              {TONE_LABEL[result.tone]}
            </Text>
            <Text className={cn('text-title', TONE_TEXT[result.tone])}>{result.title}</Text>
            <Text className={cn('text-body', TONE_TEXT[result.tone])}>{result.detail}</Text>
          </View>
        ) : (
          <View className="gap-1 rounded-card bg-card p-4 shadow-sm shadow-black/5">
            <Text className="text-body text-foreground">Đưa mã QR của khách vào khung hình.</Text>
            <Text className="text-label text-muted-foreground">
              Kết quả hiện kèm đèn màu, tiếng bíp và rung.
            </Text>
          </View>
        )}

        <View className="gap-2">
          <Text className="text-label text-muted-foreground">Nhập mã thủ công</Text>
          <Input
            testID="scanner-manual-input"
            accessibilityLabel="Nội dung mã QR"
            className="min-h-12"
            placeholder="Dán nội dung mã QR vào đây"
            autoCapitalize="none"
            autoCorrect={false}
            value={manual}
            onChangeText={setManual}
            editable={!submitting}
            onSubmitEditing={() => void handleToken(manual)}
            returnKeyType="go"
          />
          <Button
            testID="scanner-submit-manual"
            size="lg"
            className="min-h-14"
            disabled={!manual.trim() || submitting}
            onPress={() => void handleToken(manual)}>
            <Icon as={KeyboardIcon} className="size-4" />
            <Text>Soát mã đã dán</Text>
          </Button>
        </View>

        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <Icon as={HistoryIcon} className="size-4 text-muted-foreground" />
            <Text className="text-label text-muted-foreground">10 lượt gần nhất</Text>
          </View>
          {history.length === 0 ? (
            <Text className="text-label text-muted-foreground">Chưa có lượt quét nào.</Text>
          ) : (
            history.map((item) => (
              <View
                key={item.id}
                className="flex-row items-center gap-2 rounded-control bg-card px-3 py-2">
                <View className={cn('size-2 rounded-full', TONE_DOT[item.tone])} />
                <View className="flex-1">
                  <Text className="text-label text-foreground">{item.title}</Text>
                  <Text className="text-label text-muted-foreground">
                    {item.ticketId ? `Vé …${item.ticketId.slice(-6).toUpperCase()}` : item.detail}
                  </Text>
                </View>
                <Text className="text-label text-muted-foreground">{scanClock(item.at)}</Text>
              </View>
            ))
          )}
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
