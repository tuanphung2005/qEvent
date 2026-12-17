import { ArrowLeftIcon, ChevronDownIcon, ChevronRightIcon, XIcon } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, toNetworkError } from '@/api/errors';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { TONE_SURFACE, TONE_TEXT, type Tone } from './format';
import type { Event } from './api';

export function asApiError(error: unknown): ApiError {
  return toNetworkError(error);
}

export function ScreenHeader({
  title,
  subtitle,
  backLabel,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <View className="gap-2">
      {backLabel && onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          className="min-h-11 flex-row items-center gap-1 self-start pr-3">
          <Icon as={ArrowLeftIcon} className="size-4 text-muted-foreground" />
          <Text className="text-label text-muted-foreground">{backLabel}</Text>
        </Pressable>
      ) : null}
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-display text-foreground">{title}</Text>
          {subtitle ? <Text className="text-body text-muted-foreground">{subtitle}</Text> : null}
        </View>
        {right}
      </View>
    </View>
  );
}

export function ErrorNotice({
  title = 'Không tải được dữ liệu',
  error,
  onRetry,
}: {
  title?: string;
  error: unknown;
  onRetry?: () => void;
}) {
  const apiError = asApiError(error);
  const forbidden = apiError.status === 403;
  return (
    <Card className="border border-destructive/30 bg-destructive/5 shadow-none">
      <CardContent className="gap-3 p-4">
        <Text className="text-section text-destructive-strong">
          {forbidden ? 'Bạn không có quyền xem dữ liệu này' : title}
        </Text>
        <Text className="text-label text-destructive-strong">
          {apiError.code !== 'UNKNOWN' ? `${apiError.code} · ` : ''}
          {apiError.message}
        </Text>
        {onRetry ? (
          <Button
            variant="secondary"
            className="self-start"
            accessibilityLabel="Thử tải lại"
            onPress={onRetry}>
            <Text>Thử lại</Text>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function EmptyNotice({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: LucideIcon;
}) {
  return (
    <Card className="border border-dashed border-border bg-card shadow-none">
      <CardContent className="items-center gap-2 p-6">
        {icon ? <Icon as={icon} className="size-8 text-muted-foreground" /> : null}
        <Text className="text-center text-section text-foreground">{title}</Text>
        <Text className="text-center text-label text-muted-foreground">{description}</Text>
        {actionLabel && onAction ? (
          <Button variant="secondary" className="mt-2 self-center" onPress={onAction}>
            <Text>{actionLabel}</Text>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <View className="gap-3">
      {Array.from({ length: rows }, (_, index) => (
        <Card key={index} className="shadow-none">
          <CardContent className="gap-2 p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </CardContent>
        </Card>
      ))}
    </View>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | null;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-1.5">
      <Label>{label}</Label>
      {children}
      {hint ? <Text className="text-label text-muted-foreground">{hint}</Text> : null}
      {error ? (
        <Text accessibilityLiveRegion="polite" className="text-label text-destructive-strong">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Notice({
  tone = 'info',
  title,
  message,
}: {
  tone?: Tone;
  title?: string;
  message: string;
}) {
  return (
    <View className={cn('gap-1 rounded-control px-3 py-2', TONE_SURFACE[tone])}>
      {title ? (
        <Text className={cn('text-label font-semibold', TONE_TEXT[tone])}>{title}</Text>
      ) : null}
      <Text className={cn('text-label', TONE_TEXT[tone])}>{message}</Text>
    </View>
  );
}

export function StatTile({
  label,
  value,
  hint,
  valueClassName,
}: {
  label: string;
  value: string;
  hint?: string;
  valueClassName?: string;
}) {
  return (
    <Card className="min-w-0 flex-1 shadow-none">
      <CardContent className="gap-1 p-3">
        <Text className="text-label uppercase text-muted-foreground">{label}</Text>
        <Text className={cn('text-title tabular-nums text-foreground', valueClassName)}>
          {value}
        </Text>
        {hint ? <Text className="text-label text-muted-foreground">{hint}</Text> : null}
      </CardContent>
    </Card>
  );
}

export function BadgeTone({ label, tone }: { label: string; tone: Tone }) {
  return (
    <Badge variant="secondary" className={TONE_SURFACE[tone]}>
      <Text className={TONE_TEXT[tone]}>{label}</Text>
    </Badge>
  );
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={label}
      contentContainerStyle={{ gap: 8 }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={cn(
              'min-h-11 items-center justify-center rounded-full px-3',
              selected ? 'bg-primary' : 'bg-secondary'
            )}>
            <Text
              className={cn(
                'text-label',
                selected ? 'text-primary-foreground' : 'text-foreground'
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function ModalSheet({
  visible,
  title,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-foreground/40">
        <Pressable
          className="absolute inset-0"
          accessibilityRole="button"
          accessibilityLabel="Đóng bảng"
          onPress={onClose}
        />
        <View
          className="max-h-[92%] rounded-t-card bg-card"
          style={{ paddingBottom: Math.max(insets.bottom, 8) }}>
          <View className="flex-row items-center justify-between gap-3 px-4 py-3">
            <Text className="flex-1 text-section text-foreground">{title}</Text>
            <Button variant="ghost" size="icon" accessibilityLabel="Đóng" onPress={onClose}>
              <Icon as={XIcon} className="size-5 text-muted-foreground" />
            </Button>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 12, padding: 16 }}>
            {children}
          </ScrollView>
          {footer ? <View className="flex-row gap-2 px-4 py-3">{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function EventPicker({
  events,
  eventId,
  onSelect,
  loading,
  label = 'Sự kiện đang xem',
}: {
  events: Event[];
  eventId: string | null;
  onSelect: (eventId: string) => void;
  loading?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = events.find((event) => event.id === eventId) ?? null;
  const disabled = loading || events.length === 0;

  return (
    <View className="gap-1.5">
      <Text className="text-label text-muted-foreground">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selected ? `Đổi sự kiện, đang chọn ${selected.name}` : 'Chọn sự kiện'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={cn(
          'min-h-14 flex-row items-center gap-3 rounded-control bg-card px-3 py-2',
          disabled && 'opacity-60'
        )}>
        <View className="flex-1 gap-0.5">
          <Text className="text-body font-medium text-foreground" numberOfLines={1}>
            {loading ? 'Đang tải sự kiện…' : (selected?.name ?? 'Chọn sự kiện')}
          </Text>
          <Text className="text-label text-muted-foreground" numberOfLines={1}>
            {selected
              ? selected.venue
              : events.length === 0
                ? 'Chưa có sự kiện nào'
                : 'Bấm để chọn'}
          </Text>
        </View>
        <Icon as={ChevronDownIcon} className="size-5 text-muted-foreground" />
      </Pressable>

      <ModalSheet visible={open} title="Chọn sự kiện" onClose={() => setOpen(false)}>
        {events.length === 0 ? (
          <Text className="text-label text-muted-foreground">Chưa có sự kiện nào.</Text>
        ) : (
          events.map((event) => {
            const isSelected = event.id === eventId;
            return (
              <Pressable
                key={event.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onSelect(event.id);
                  setOpen(false);
                }}
                className={cn(
                  'min-h-14 justify-center gap-0.5 rounded-control px-3 py-2',
                  isSelected ? 'bg-primary/10' : 'bg-secondary'
                )}>
                <Text className="text-body font-medium text-foreground">{event.name}</Text>
                <Text className="text-label text-muted-foreground">{event.venue}</Text>
              </Pressable>
            );
          })
        )}
      </ModalSheet>
    </View>
  );
}

export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View className="flex-row items-start justify-between gap-3 py-1">
      <Text className="text-label text-muted-foreground">{label}</Text>
      {typeof value === 'string' ? (
        <Text className="flex-1 text-right text-label text-foreground">{value}</Text>
      ) : (
        <View className="flex-1 items-end">{value}</View>
      )}
    </View>
  );
}

export function ActionRow({
  icon,
  title,
  description,
  onPress,
  badge,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  onPress: () => void;
  badge?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={description ? `${title}. ${description}` : title}
      onPress={onPress}
      className="min-h-14 flex-row items-center gap-3 rounded-control bg-secondary px-3 py-2">
      <Icon as={icon} className="size-5 text-primary" />
      <View className="flex-1 gap-0.5">
        <Text className="text-body font-medium text-foreground">{title}</Text>
        {description ? (
          <Text className="text-label text-muted-foreground">{description}</Text>
        ) : null}
      </View>
      {badge ? (
        <Badge variant="secondary">
          <Text>{badge}</Text>
        </Badge>
      ) : null}
      <Icon as={ChevronRightIcon} className="size-4 text-muted-foreground" />
    </Pressable>
  );
}

export function InlineLoading({ label }: { label: string }) {
  return (
    <View className="flex-row items-center gap-2 py-3">
      <ActivityIndicator />
      <Text className="text-label text-muted-foreground">{label}</Text>
    </View>
  );
}
