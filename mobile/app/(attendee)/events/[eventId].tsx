import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeftIcon,
  CalendarDaysIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  TicketIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { toNetworkError } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import {
  usePaymentProviders,
  usePlaceOrder,
  type PaymentMethod,
} from '@/features/attendee/api';
import { OptionRow } from '@/features/attendee/components';
import {
  PAYMENT_METHODS,
  ticketTypeAvailable,
} from '@/features/attendee/lib';
import { att } from '@/features/attendee/navigation';
import { formatMoney, formatRange } from '@/features/organizer/format';
import { useEvent } from '@/features/tickets/data';

function param(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : (value?.[0] ?? '');
}

type HolderInput = { name: string; email: string };

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = param(params.eventId);
  const { user } = useAuth();
  const eventQuery = useEvent(eventId);
  const event = eventQuery.data;
  const providers = usePaymentProviders();
  const placeOrder = usePlaceOrder();

  const [ticketTypeId, setTicketTypeId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [holders, setHolders] = useState<HolderInput[]>([]);
  const [method, setMethod] = useState<PaymentMethod | null>(null);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace(att.events));
  const methods = (providers.data ?? []).filter((item): item is PaymentMethod => item in PAYMENT_METHODS);
  const selectedMethod =
    method && methods.includes(method) ? method : (methods[0] ?? null);

  const selected = event?.ticketTypes.find((type) => type.id === ticketTypeId);
  const available = selected ? ticketTypeAvailable(selected) : 0;
  const maxQuantity = Math.max(1, Math.min(10, available));
  const total = selected ? selected.price * quantity : 0;

  const holderAt = (index: number): HolderInput =>
    holders[index] ?? { name: user?.fullName ?? '', email: '' };
  const setHolder = (index: number, patch: Partial<HolderInput>) => {
    setHolders((current) => {
      const next = Array.from({ length: quantity }, (_, item) =>
        current[item] ?? { name: user?.fullName ?? '', email: '' }
      );
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };
  const everyoneNamed = Array.from({ length: quantity }, (_, index) =>
    holderAt(index).name.trim()
  ).every(Boolean);

  const setTicketQuantity = (next: number) => {
    setQuantity(next);
    setHolders((current) =>
      Array.from({ length: next }, (_, index) =>
        current[index] ?? { name: user?.fullName ?? '', email: '' }
      )
    );
  };

  const submit = () => {
    if (!eventId || !selected || !selectedMethod || !everyoneNamed) return;
    placeOrder.mutate(
      {
        eventId,
        ticketTypeId: selected.id,
        quantity,
        paymentMethod: selectedMethod,
        attendees: Array.from({ length: quantity }, (_, index) => {
          const holder = holderAt(index);
          return {
            name: holder.name.trim(),
            email: holder.email.trim() || undefined,
          };
        }),
      },
      {
        onSuccess: (result) => {
          const checkoutUrl = result.payment?.checkoutUrl;
          if (checkoutUrl) {
            void Linking.openURL(checkoutUrl).catch(() => undefined);
            router.replace(att.order(result.order.id, true));
            return;
          }
          router.replace(att.order(result.order.id));
        },
      }
    );
  };

  const header = (
    <View className="flex-row items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        onPress={goBack}
        className="size-12 items-center justify-center rounded-control bg-card shadow-sm shadow-black/5 active:bg-secondary">
        <Icon as={ArrowLeftIcon} className="size-5 text-foreground" />
      </Pressable>
      <Text className="flex-1 text-title text-foreground">Mua vé</Text>
    </View>
  );

  if (eventQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        {header}
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-52 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </Screen>
    );
  }

  if (eventQuery.isError || !event) {
    const message =
      eventQuery.isError
        ? toNetworkError(eventQuery.error).message
        : 'Sự kiện không còn mở bán hoặc đường dẫn chưa đúng.';
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        {header}
        <Card className="gap-3 py-6">
          <CardContent className="items-center gap-2 px-6">
            <Text className="text-center text-section text-foreground">
              Không mở được sự kiện
            </Text>
            <Text className="text-center text-body text-muted-foreground">{message}</Text>
            <Button variant="secondary" className="mt-1 min-h-12" onPress={() => router.replace(att.events)}>
              <Text>Về danh sách sự kiện</Text>
            </Button>
          </CardContent>
        </Card>
      </Screen>
    );
  }

  const orderError = placeOrder.isError ? toNetworkError(placeOrder.error) : null;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      {header}

      <Card className="gap-3 py-4">
        <CardContent className="gap-2 px-4">
          <Text className="text-section text-foreground">{event.name}</Text>
          <View className="flex-row items-center gap-2">
            <Icon as={MapPinIcon} className="size-4 text-muted-foreground" />
            <Text className="flex-1 text-label text-muted-foreground">{event.venue}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
            <Text className="flex-1 text-label text-muted-foreground">
              {formatRange(event.startTime, event.endTime)}
            </Text>
          </View>
        </CardContent>
      </Card>

      <Card className="gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Chọn hạng vé</CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {event.ticketTypes.length === 0 ? (
            <Text className="text-body text-muted-foreground">
              Sự kiện chưa có hạng vé nào.
            </Text>
          ) : (
            event.ticketTypes.map((type) => {
              const left = ticketTypeAvailable(type);
              const active = type.id === ticketTypeId;
              return (
                <OptionRow
                  key={type.id}
                  title={type.name}
                  description={left === 0 ? 'Hết vé' : `Còn ${left} vé`}
                  trailing={formatMoney(type.price)}
                  selected={active}
                  disabled={left === 0}
                  accessibilityLabel={`Hạng vé ${type.name}, ${left === 0 ? 'hết vé' : `còn ${left} vé`}, giá ${formatMoney(type.price)}`}
                  onPress={() => {
                    setTicketTypeId(type.id);
                    setTicketQuantity(1);
                  }}
                />
              );
            })
          )}
        </CardContent>
      </Card>

      <Card className="gap-4 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Số lượng & thanh toán</CardTitle>
        </CardHeader>
        <CardContent className="gap-4 px-4">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-body text-foreground">Số lượng</Text>
            <View className="flex-row items-center gap-2">
              <Button
                variant="secondary"
                size="icon"
                accessibilityLabel="Giảm số lượng"
                disabled={!selected || quantity <= 1}
                onPress={() => setTicketQuantity(Math.max(1, quantity - 1))}>
                <Icon as={MinusIcon} className="size-4" />
              </Button>
              <Text className="w-8 text-center text-title tabular-nums text-foreground">
                {quantity}
              </Text>
              <Button
                variant="secondary"
                size="icon"
                accessibilityLabel="Tăng số lượng"
                disabled={!selected || quantity >= maxQuantity}
                onPress={() => setTicketQuantity(Math.min(maxQuantity, quantity + 1))}>
                <Icon as={PlusIcon} className="size-4" />
              </Button>
            </View>
          </View>

          <View className="gap-3">
            <View className="gap-0.5">
              <Text className="text-body text-foreground">Người nhận vé</Text>
              <Text className="text-label text-muted-foreground">
                Mỗi vé có thể đứng tên một người khác. Email là tuỳ chọn.
              </Text>
            </View>
            {Array.from({ length: quantity }, (_, index) => {
              const holder = holderAt(index);
              return (
                <View key={index} className="gap-2">
                  <Text className="text-label text-muted-foreground">Vé {index + 1}</Text>
                  <Input
                    accessibilityLabel={`Họ tên người nhận vé ${index + 1}`}
                    placeholder="Họ và tên"
                    value={holder.name}
                    onChangeText={(value) => setHolder(index, { name: value })}
                    editable={!placeOrder.isPending}
                  />
                  <Input
                    accessibilityLabel={`Email người nhận vé ${index + 1}`}
                    placeholder="Email (tuỳ chọn)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={holder.email}
                    onChangeText={(value) => setHolder(index, { email: value })}
                    editable={!placeOrder.isPending}
                  />
                </View>
              );
            })}
          </View>

          <View className="gap-2">
            <Text className="text-body text-foreground">Phương thức thanh toán</Text>
            {providers.isLoading ? (
              <Skeleton className="h-14 rounded-control" />
            ) : providers.isError ? (
              <View className="gap-2">
                <Text className="text-label text-destructive-strong">
                  {toNetworkError(providers.error).message}
                </Text>
                <Button
                  variant="secondary"
                  className="min-h-12 self-start"
                  onPress={() => void providers.refetch()}>
                  <Text>Thử lại</Text>
                </Button>
              </View>
            ) : methods.length === 0 ? (
              <Text className="text-body text-muted-foreground">
                Chưa có cổng thanh toán nào được cấu hình.
              </Text>
            ) : (
              <View className="gap-2">
                {methods.map((value) => (
                  <OptionRow
                    key={value}
                    title={PAYMENT_METHODS[value].label}
                    description={PAYMENT_METHODS[value].hint}
                    selected={selectedMethod === value}
                    accessibilityLabel={`Phương thức ${PAYMENT_METHODS[value].label}`}
                    onPress={() => setMethod(value)}
                  />
                ))}
              </View>
            )}
          </View>

          <View className="flex-row items-center justify-between rounded-control bg-primary/10 px-3 py-3">
            <Text className="text-body text-foreground">Tổng tạm tính</Text>
            <Text className="text-section tabular-nums text-primary">{formatMoney(total)}</Text>
          </View>

          {orderError ? (
            <View className="gap-1 rounded-control bg-destructive/10 px-3 py-2">
              <Text className="text-label font-semibold text-destructive-strong">
                Chưa đặt được vé
              </Text>
              <Text className="text-label text-destructive-strong">{orderError.message}</Text>
            </View>
          ) : null}

          <Button
            size="lg"
            className="min-h-14 w-full"
            disabled={
              !selected ||
              !selectedMethod ||
              available === 0 ||
              !everyoneNamed ||
              placeOrder.isPending
            }
            onPress={submit}>
            <Icon as={TicketIcon} className="size-4" />
            <Text>{placeOrder.isPending ? 'Đang giữ chỗ…' : 'Đặt vé & thanh toán'}</Text>
          </Button>
        </CardContent>
      </Card>
    </Screen>
  );
}
