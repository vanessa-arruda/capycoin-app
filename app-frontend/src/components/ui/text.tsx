import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { cn } from '@/lib/cn';

const WEIGHTS = {
  regular: 'font-nunito',
  semibold: 'font-nunito-semibold',
  bold: 'font-nunito-bold',
  extrabold: 'font-nunito-extrabold',
};

export type TextProps = NativeTextProps & {
  weight?: keyof typeof WEIGHTS;
  className?: string;
};

export function Text({ weight = 'regular', className, ...props }: TextProps) {
  return <NativeText className={cn('text-base text-ink', WEIGHTS[weight], className)} {...props} />;
}
