import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { colors } from '@/theme/colors';

type Props = {
  children: ReactNode;
  tone?: 'kid' | 'parent';
  // Content above the scrolling part, like a back button.
  header?: ReactNode;
  // Content pinned below the scrolling part, like the main button.
  footer?: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  className?: string;
  edges?: Edge[];
};

/**
 * A full screen with the kid or parent background. On wide screens the content
 * stays in a phone-width column.
 */
export function Screen({
  children,
  tone = 'kid',
  header,
  footer,
  scroll = true,
  refreshing = false,
  onRefresh,
  className,
  edges = ['top'],
}: Props) {
  const bg = tone === 'kid' ? colors.kid.bg : colors.parent.bg;
  const body = cn('w-full max-w-[640px] self-center gap-5 px-5 pb-6 pt-2', className);
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header ? <View className="w-full max-w-[640px] self-center px-3 pt-3">{header}</View> : null}
        {scroll ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerClassName={body}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
            }>
            {children}
          </ScrollView>
        ) : (
          <View className={cn('flex-1', body)}>{children}</View>
        )}
        {footer ? (
          <View className="w-full max-w-[640px] self-center px-5 pb-5 pt-3">{footer}</View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
