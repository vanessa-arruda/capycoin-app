import { tokenFromUrl } from '../token-from-url';

describe('tokenFromUrl', () => {
  it('reads the token from the URL fragment', () => {
    expect(tokenFromUrl('https://app.example.com/invitations/accept#token=abc-123')).toBe('abc-123');
  });

  it('is null without a token', () => {
    expect(tokenFromUrl('https://app.example.com/invitations/accept')).toBeNull();
    expect(tokenFromUrl(null)).toBeNull();
  });
});
