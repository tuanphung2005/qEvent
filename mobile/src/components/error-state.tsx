import { AlertCircleIcon, RefreshCwIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { toNetworkError } from '@/api/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type ErrorStateProps = {
  variant?: 'page' | 'card' | 'inline';
  title?: string;
  message?: string;
  error?: unknown;
  onRetry?: () => void;
  retryLabel?: string;
};

export function ErrorState({
  variant = 'page',
  title,
  message,
  error,
  onRetry,
  retryLabel = 'Thử lại',
}: ErrorStateProps) {
  const apiError = error != null ? toNetworkError(error) : null;
  const forbidden = apiError?.status === 403;
  const heading = forbidden
    ? 'Bạn không có quyền xem dữ liệu này'
    : (title ?? 'Không tải được dữ liệu');
  const detail =
    message ??
    (apiError
      ? `${apiError.code !== 'UNKNOWN' ? `${apiError.code} · ` : ''}${apiError.message}`
      : undefined);

  if (variant === 'card') {
    return (
      <Card className="border border-destructive/30 bg-destructive/5">
        <CardContent className="gap-3 p-4">
          <Text className="text-section text-destructive-strong">{heading}</Text>
          {detail ? (
            <Text className="text-label text-destructive-strong">{detail}</Text>
          ) : null}
          {onRetry ? (
            <Button
              variant="secondary"
              className="self-stretch"
              accessibilityLabel="Thử tải lại"
              onPress={onRetry}>
              <Text>{retryLabel}</Text>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  if (variant === 'inline') {
    return (
      <View className="gap-2 rounded-card bg-destructive/10 p-3">
        {detail ? <Text className="text-body text-destructive-strong">{detail}</Text> : null}
        {onRetry ? (
          <Button variant="outline" className="min-h-11 self-stretch" onPress={onRetry}>
            <Icon as={RefreshCwIcon} className="size-4" />
            <Text>{retryLabel}</Text>
          </Button>
        ) : null}
      </View>
    );
  }

  return (
    <View className="flex-1 items-center justify-center gap-3 px-6">
      <View className="size-12 items-center justify-center rounded-full bg-destructive/10">
        <Icon as={AlertCircleIcon} className="size-6 text-destructive-strong" />
      </View>
      <Text className="text-center text-section text-foreground">{heading}</Text>
      {detail ? (
        <Text className="text-center text-body text-muted-foreground">{detail}</Text>
      ) : null}
      {onRetry ? (
        <Button className="mt-2 min-h-12" onPress={onRetry}>
          <Text>{retryLabel}</Text>
        </Button>
      ) : null}
    </View>
  );
}
