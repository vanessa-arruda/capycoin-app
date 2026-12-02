/** The token from an invitation link: {app_url}/invitations/accept#token=... */
export function tokenFromUrl(url: string | null): string | null {
  const fragment = url?.split('#')[1];
  return fragment ? new URLSearchParams(fragment).get('token') : null;
}
