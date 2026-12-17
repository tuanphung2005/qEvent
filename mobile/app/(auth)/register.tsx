import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { LockIcon, MailIcon, UserRoundIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Image, Pressable, View } from 'react-native';
import { z } from 'zod';

import { ApiError } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { postAuthTarget } from '@/auth/home';
import { Screen } from '@/components/screen';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';

const schema = z
  .object({
    fullName: z.string().trim().min(2, 'Nhập họ và tên'),
    email: z.email('Email không hợp lệ'),
    password: z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự'),
    confirm: z.string().min(1, 'Nhập lại mật khẩu'),
  })
  .refine((value) => value.password === value.confirm, {
    path: ['confirm'],
    message: 'Mật khẩu nhập lại chưa khớp',
  });

type FormValues = z.infer<typeof schema>;

function param(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : (value?.[0] ?? '');
}

export default function RegisterScreen() {
  const { register } = useAuth();
  const params = useLocalSearchParams<{ returnTo?: string; eventId?: string }>();
  const returnTo = param(params.returnTo);
  const eventId = param(params.eventId);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await register(values.fullName, values.email, values.password);
      router.replace(postAuthTarget(user.role, { eventId, returnTo }));
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.code === 'EMAIL_TAKEN'
          ? 'Email này đã có tài khoản. Đăng nhập hoặc dùng email khác.'
          : error instanceof ApiError
            ? error.message
            : 'Không thể tạo tài khoản. Kiểm tra kết nối mạng rồi thử lại.'
      );
    }
  });

  return (
    <Screen scroll contentClassName="justify-center gap-6 py-8">
      <View className="items-center gap-3">
        <Image
          source={require('../../assets/images/icon.png')}
          accessibilityLabel="qEvent"
          className="size-16 rounded-card"
          resizeMode="contain"
        />
        <Text className="text-display text-foreground">qEvent</Text>
      </View>

      <Card className="rounded-card border-0 shadow-none">
        <CardHeader>
          <CardTitle className="text-title">Tạo tài khoản</CardTitle>
          <Text className="text-body text-muted-foreground">
            Nhận vé, mở mã QR tại cổng và tham gia hoạt động trong phiên live.
          </Text>
        </CardHeader>
        <CardContent className="gap-4">
          {formError ? (
            <Alert icon={LockIcon} variant="destructive" className="border-0 bg-destructive/10">
              <AlertTitle>Chưa tạo được tài khoản</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <View className="gap-2">
            <Label htmlFor="fullName">Họ và tên</Label>
            <View className="relative justify-center">
              <View className="absolute left-3 z-10">
                <Icon as={UserRoundIcon} className="size-4 text-muted-foreground" />
              </View>
              <Controller
                control={control}
                name="fullName"
                render={({ field }) => (
                  <Input
                    id="fullName"
                    accessibilityLabel="Họ và tên"
                    className="min-h-12 border-0 bg-secondary pl-10 text-body"
                    placeholder="Nguyễn Văn An"
                    autoComplete="name"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    editable={!isSubmitting}
                  />
                )}
              />
            </View>
            {errors.fullName ? (
              <Text className="text-label text-destructive-strong">{errors.fullName.message}</Text>
            ) : null}
          </View>

          <View className="gap-2">
            <Label htmlFor="email">Email</Label>
            <View className="relative justify-center">
              <View className="absolute left-3 z-10">
                <Icon as={MailIcon} className="size-4 text-muted-foreground" />
              </View>
              <Controller
                control={control}
                name="email"
                render={({ field }) => (
                  <Input
                    id="email"
                    accessibilityLabel="Email"
                    className="min-h-12 border-0 bg-secondary pl-10 text-body"
                    placeholder="ban@example.com"
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    autoCorrect={false}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    editable={!isSubmitting}
                  />
                )}
              />
            </View>
            {errors.email ? (
              <Text className="text-label text-destructive-strong">{errors.email.message}</Text>
            ) : null}
          </View>

          <View className="gap-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <Input
                  id="password"
                  accessibilityLabel="Mật khẩu"
                  className="min-h-12 border-0 bg-secondary text-body"
                  placeholder="Ít nhất 8 ký tự"
                  secureTextEntry
                  autoComplete="new-password"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  editable={!isSubmitting}
                />
              )}
            />
            {errors.password ? (
              <Text className="text-label text-destructive-strong">{errors.password.message}</Text>
            ) : null}
          </View>

          <View className="gap-2">
            <Label htmlFor="confirm">Nhập lại mật khẩu</Label>
            <Controller
              control={control}
              name="confirm"
              render={({ field }) => (
                <Input
                  id="confirm"
                  accessibilityLabel="Nhập lại mật khẩu"
                  className="min-h-12 border-0 bg-secondary text-body"
                  placeholder="Nhập lại mật khẩu"
                  secureTextEntry
                  autoComplete="new-password"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  editable={!isSubmitting}
                  onSubmitEditing={onSubmit}
                  returnKeyType="go"
                />
              )}
            />
            {errors.confirm ? (
              <Text className="text-label text-destructive-strong">{errors.confirm.message}</Text>
            ) : null}
          </View>

          <Button
            size="lg"
            className="mt-2 min-h-12 rounded-control"
            disabled={isSubmitting}
            onPress={onSubmit}>
            <Text>{isSubmitting ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}</Text>
          </Button>
        </CardContent>
      </Card>

      <View className="flex-row items-center justify-center gap-1">
        <Text className="text-body text-muted-foreground">Đã có tài khoản?</Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Đăng nhập"
          onPress={() =>
            router.replace({
              pathname: '/(auth)/login',
              params: {
                ...(returnTo ? { returnTo } : {}),
                ...(eventId ? { eventId } : {}),
              },
            })
          }>
          <Text className="text-body font-semibold text-primary">Đăng nhập</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
