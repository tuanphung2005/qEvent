import { XIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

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
          className="max-h-[92%] rounded-t-card bg-card shadow-elevation-float"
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
