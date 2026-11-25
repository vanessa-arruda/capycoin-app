import { Image } from 'expo-image';

import coin from '@/assets/brand/coin.svg';

/** The coin image. Decorative: say "coins" in the text next to it. */
export function Coin({ size = 24 }: { size?: number }) {
  return (
    <Image
      source={coin}
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      contentFit="contain"
    />
  );
}
