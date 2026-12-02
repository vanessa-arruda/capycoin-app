import { Image } from 'expo-image';
import { View } from 'react-native';

import logo from '@/assets/brand/capycoin-logo.svg';
import logoText from '@/assets/brand/capycoin-logo-text.svg';
import wordmark from '@/assets/brand/capycoin-text.svg';

/** The coin icon above the Capycoin name, as on the sign-in screen. */
export function BrandStack() {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="Capycoin" className="items-center gap-3">
      <Image source={logo} style={{ width: 104, height: 104 }} contentFit="contain" />
      <Image source={wordmark} style={{ width: 206, height: 48 }} contentFit="contain" />
    </View>
  );
}

/** The icon and name side by side, for headers. */
export function BrandRow({ width = 158 }: { width?: number }) {
  return (
    <Image
      source={logoText}
      accessibilityLabel="Capycoin"
      style={{ width, height: Math.round((width * 125) / 450) }}
      contentFit="contain"
    />
  );
}
