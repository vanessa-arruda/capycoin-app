// Kid and parent colours from the design. Picked from the id so a person keeps
// the same colour everywhere.
const PALETTE = [
  { bg: '#FFD8A8', fg: '#7A3E00' },
  { bg: '#E3E0FF', fg: '#3F35A3' },
  { bg: '#D6ECFF', fg: '#1F5C99' },
  { bg: '#FFE0EC', fg: '#9C2459' },
  { bg: '#D3EEE7', fg: '#0A5C50' },
  { bg: '#FFE3D1', fg: '#8A3B00' },
  { bg: '#CFE3FF', fg: '#1F4E8C' },
];

export function avatarColors(id: string): { bg: string; fg: string } {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}
