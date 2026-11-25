import { Pressable, View } from 'react-native';

import { avatarColors } from '@/lib/avatar';
import { cn } from '@/lib/cn';
import { initial } from '@/lib/format';

import { Text } from './text';

type Props = { id: string; name: string; selected: boolean; onPress: () => void };

/** A kid that can be picked, as in "Who does it?". */
export function KidChip({ id, name, selected, onPress }: Props) {
  const { bg, fg } = avatarColors(id);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={name}
      onPress={onPress}
      className={cn(
        'h-12 flex-row items-center gap-2 rounded-full pl-2.5 pr-4',
        selected ? 'border-2 border-teal bg-teal-soft' : 'border-[1.5px] border-border bg-white',
      )}>
      <View className="h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: bg }}>
        <Text weight="extrabold" className="text-[13px]" style={{ color: fg }}>
          {initial(name)}
        </Text>
      </View>
      <Text weight={selected ? 'extrabold' : 'bold'} className={cn('text-[15px]', selected ? 'text-teal-dark' : 'text-ink')}>
        {name}
      </Text>
    </Pressable>
  );
}
