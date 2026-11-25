import type { Href } from 'expo-router';

import type { Schemas } from '@/api/client';
import { coins, plural, signedCoins } from '@/lib/format';

export type Notification = Schemas['NotificationResponse'];

export type Described = {
  icon: 'yes' | 'not-yet' | 'coins' | 'task' | 'prize';
  title: string;
  note: string | null;
  amount: string;
  amountTone: 'plus' | 'minus' | 'neutral';
  href: Href;
};

/** The words, icon and link for a notification, from the subject it carries. */
export function describe(n: Notification): Described {
  const s = n.subject;
  const title = s.title ?? '';
  switch (n.type) {
    case 'task_submitted':
      return {
        icon: 'task',
        title: `${s.kid_display_name} finished ${title}`,
        note: s.note,
        amount: signedCoins(s.amount),
        amountTone: 'plus',
        href: { pathname: '/parent/review/[kind]/[id]', params: { kind: 'submission', id: s.id } },
      };
    case 'prize_claimed':
      return {
        icon: 'prize',
        title: `${s.kid_display_name} wants ${title}`,
        note: null,
        amount: coins(s.amount),
        amountTone: 'neutral',
        href: { pathname: '/parent/review/[kind]/[id]', params: { kind: 'claim', id: s.id } },
      };
    case 'task_approved':
      return {
        icon: 'yes',
        title: `Yes! ${title} is done`,
        note: s.note,
        amount: signedCoins(s.amount),
        amountTone: 'plus',
        href: '/kid/wallet',
      };
    case 'task_denied':
      return { icon: 'not-yet', title: `Not yet: ${title}`, note: s.note, amount: '', amountTone: 'neutral', href: '/kid' };
    case 'prize_claim_approved':
      return {
        icon: 'yes',
        title: `You got ${title}!`,
        note: s.note,
        amount: signedCoins(-s.amount),
        amountTone: 'minus',
        href: '/kid/wallet',
      };
    case 'prize_claim_denied':
      return {
        icon: 'not-yet',
        title: `Not this time: ${title}`,
        note: s.note ?? 'Your coins are back in your wallet.',
        amount: '',
        amountTone: 'neutral',
        href: '/kid/store',
      };
    case 'credits_adjusted':
      return {
        icon: 'coins',
        title:
          s.amount > 0
            ? `${plural(s.amount, 'coin')} added`
            : `${plural(Math.abs(s.amount), 'coin')} taken away`,
        note: s.note,
        amount: signedCoins(s.amount),
        amountTone: s.amount > 0 ? 'plus' : 'minus',
        href: '/kid/wallet',
      };
  }
}
