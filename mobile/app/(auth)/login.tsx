import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { EyeIcon, EyeOffIcon, LockIcon, MailIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Image, Pressable, View } from 'react-native';
import { z } from 'zod';

import { ApiError } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { postAuthTarget } from '@/auth/home';
import { att } from '@/features/attendee/navigation';
import { Screen } from '@/components/screen';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';

const schema = z.object({
  email: z.email('Email không hợp lệ'),
  password: z.string().min(1, 'Nhập mật khẩu'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginScreen() {
  const { login } = useAuth();
  const params = useLocalSearchParams<{ returnTo?: string; eventId?: string }>();
  const returnTo = typeof params.returnTo === 'string' ? params.returnTo : '';
  const eventId = typeof params.eventId === 'string' ? params.eventId : '';
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await login(values.email, values.password);
      router.replace(postAuthTarget(user.role, { eventId, returnTo }));
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : 'Không thể đăng nhập. Kiểm tra kết nối mạng rồi thử lại.'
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
          <CardTitle className="text-title">Đăng nhập</CardTitle>
        </CardHeader>
        <CardContent className="gap-4">
          {formError ? (
            <Alert icon={LockIcon} variant="destructive" className="border-0 bg-destructive/10">
              <AlertTitle>Đăng nhập thất bại</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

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
            <View className="justify-center">
              <Controller
                control={control}
                name="password"
                render={({ field }) => (
                  <Input
                    id="password"
                    accessibilityLabel="Mật khẩu"
                    className="min-h-12 border-0 bg-secondary pr-12 text-body"
                    placeholder="Nhập mật khẩu"
                    secureTextEntry={!showPassword}
                    autoComplete="current-password"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    editable={!isSubmitting}
                    onSubmitEditing={onSubmit}
                    returnKeyType="go"
                  />
                )}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute inset-y-0 right-0 w-12 items-center justify-center"
                onPress={() => setShowPassword((value) => !value)}>
                <Icon
                  as={showPassword ? EyeOffIcon : EyeIcon}
                  className="size-5 text-muted-foreground"
                />
              </Pressable>
            </View>
            {errors.password ? (
              <Text className="text-label text-destructive-strong">{errors.password.message}</Text>
            ) : null}
          </View>

          <Button
            size="lg"
            className="mt-2 min-h-12 rounded-control"
            disabled={isSubmitting}
            onPress={onSubmit}>
            <Text>{isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}</Text>
          </Button>
        </CardContent>
      </Card>

      <View className="flex-row items-center justify-center gap-1">
        <Text className="text-body text-muted-foreground">Chưa có tài khoản?</Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Đăng ký tài khoản khách tham dự"
          onPress={() =>
            router.push({
              pathname: '/(auth)/register',
              params: {
                ...(returnTo ? { returnTo } : {}),
                ...(eventId ? { eventId } : {}),
              },
            })
          }>
          <Text className="text-body font-semibold text-primary">Đăng ký</Text>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Khám phá sự kiện đang mở bán"
        className="items-center py-3"
        onPress={() => router.push(att.discover)}>
        <Text className="text-body font-semibold text-primary">Khám phá sự kiện</Text>
      </Pressable>
    </Screen>
  );
}
