import { useWindowDimensions } from 'react-native';

/** Wide enough for the parent desktop layout (sidebar and two columns). */
export function useWide(): boolean {
  return useWindowDimensions().width >= 1024;
}
