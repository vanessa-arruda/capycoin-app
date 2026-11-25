import { useState } from 'react';

import { tokenFromUrl } from './token-from-url';

/** The token from the page's URL fragment, read once so it survives navigation. */
export function useInvitationToken(): string | null {
  const [token] = useState(() => tokenFromUrl(window.location.href));
  return token;
}
