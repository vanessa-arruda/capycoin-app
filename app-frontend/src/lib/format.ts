const MINUS = '−';

/** 120, or −10 with a real minus sign. */
export function coins(amount: number): string {
  return amount < 0 ? `${MINUS}${Math.abs(amount)}` : String(amount);
}

/** +5 or −10. */
export function signedCoins(amount: number): string {
  return amount > 0 ? `+${amount}` : coins(amount);
}

/** What a kid can spend, worded for parents: "120 coins to spend", or "10 coins short" below zero. */
export function spendable(available: number): { amount: number; label: string; short: boolean } {
  const short = available < 0;
  return { amount: Math.abs(available), label: short ? 'coins short' : 'coins to spend', short };
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

const DAY = 24 * 60 * 60 * 1000;

/** Whole days between the date and today: 0 for today, 1 for yesterday. */
export function daysAgo(iso: string, now = new Date()): number {
  return Math.round((startOfDay(now) - startOfDay(new Date(iso))) / DAY);
}

export function time(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Today, Yesterday, a weekday within the last week, or a date like Nov 6. */
export function day(iso: string, now = new Date()): string {
  const ago = daysAgo(iso, now);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  const date = new Date(iso);
  if (ago > 1 && ago < 7) return date.toLocaleDateString(undefined, { weekday: 'long' });
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** Today 7:42, or the day alone for older moments. */
export function when(iso: string, now = new Date()): string {
  return daysAgo(iso, now) === 0 ? `Today ${time(iso)}` : day(iso, now);
}

/** A calendar day (YYYY-MM-DD) as Nov 9. */
export function calendarDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Today's date as YYYY-MM-DD on this device. */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A name for a new account from its email: anna.smith@x.com gives Anna Smith. */
export function nameFromEmail(email: string): string {
  const local = email.split('@')[0].split('+')[0];
  const words = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1));
  return (words.join(' ') || email).slice(0, 100);
}

export function initial(name: string): string {
  return (name.trim()[0] ?? '?').toUpperCase();
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
