import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from './text';

type Props = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/** A panel that slides up from the bottom, over a dimmed screen. */
export function Sheet({ visible, title, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-[rgba(20,32,43,0.45)]">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          className="absolute inset-0"
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          className="w-full max-w-[640px] self-center gap-4 rounded-t-[28px] bg-white px-6 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) + 16 }}>
          <View className="h-[5px] w-10 self-center rounded-full bg-[#D5DCE1]" />
          <Text weight="extrabold" accessibilityRole="header" className="text-2xl">
            {title}
          </Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}
