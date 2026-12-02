import * as Linking from 'expo-linking';

import { tokenFromUrl } from './token-from-url';

export function useInvitationToken(): string | null {
  return tokenFromUrl(Linking.useLinkingURL());
}
