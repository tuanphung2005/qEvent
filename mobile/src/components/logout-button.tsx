import { LogOutIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export function LogoutButton({ testID }: { testID?: string }) {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await logout();
    } catch {
      setError('Không đăng xuất được. Thử lại.');
      setBusy(false);
    }
  }

  function confirm() {
    Alert.alert('Đăng xuất?', 'Bạn sẽ cần đăng nhập lại để tiếp tục.', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: () => void run() },
    ]);
  }

  return (
    <>
      {error ? <Text className="text-label text-destructive-strong">{error}</Text> : null}
      <Button
        testID={testID}
        variant="outline"
        className="min-h-12"
        accessibilityLabel="Đăng xuất"
        disabled={busy}
        onPress={confirm}>
        <Icon as={LogOutIcon} className="size-5 text-destructive-strong" />
        <Text className="text-destructive-strong">{busy ? 'Đang đăng xuất…' : 'Đăng xuất'}</Text>
      </Button>
    </>
  );
}
