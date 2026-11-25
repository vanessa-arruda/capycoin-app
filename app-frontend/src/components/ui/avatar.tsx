import { View } from 'react-native';

import { avatarColors } from '@/lib/avatar';
import { cn } from '@/lib/cn';
import { initial } from '@/lib/format';

import { Text } from './text';

type Props = { id: string; name: string; size?: number; className?: string };

export function Avatar({ id, name, size = 40, className }: Props) {
  const { bg, fg } = avatarColors(id);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn('items-center justify-center rounded-full', className)}
      style={{ width: size, height: size, backgroundColor: bg }}>
      <Text weight="extrabold" style={{ color: fg, fontSize: Math.round(size * 0.4) }}>
        {initial(name)}
      </Text>
    </View>
  );
}
