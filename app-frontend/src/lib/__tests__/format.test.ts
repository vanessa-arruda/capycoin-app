import { coins, day, daysAgo, nameFromEmail, signedCoins, spendable, today } from '../format';

describe('coins', () => {
  it('uses a real minus sign', () => {
    expect(coins(-10)).toBe('−10');
    expect(coins(120)).toBe('120');
  });

  it('adds a plus to positive changes', () => {
    expect(signedCoins(5)).toBe('+5');
    expect(signedCoins(-60)).toBe('−60');
    expect(signedCoins(0)).toBe('0');
  });
});

describe('spendable', () => {
  it('says how many coins a kid can spend', () => {
    expect(spendable(120)).toEqual({ amount: 120, label: 'coins to spend', short: false });
    expect(spendable(0)).toEqual({ amount: 0, label: 'coins to spend', short: false });
  });

  it('says how many coins short a kid is below zero', () => {
    expect(spendable(-10)).toEqual({ amount: 10, label: 'coins short', short: true });
  });
});

describe('days', () => {
  const now = new Date(2026, 10, 25, 15, 0);

  it('counts whole days back', () => {
    expect(daysAgo(new Date(2026, 10, 25, 0, 5).toISOString(), now)).toBe(0);
    expect(daysAgo(new Date(2026, 10, 24, 23, 59).toISOString(), now)).toBe(1);
  });

  it('names recent days and dates older ones', () => {
    expect(day(new Date(2026, 10, 25, 9).toISOString(), now)).toBe('Today');
    expect(day(new Date(2026, 10, 24, 9).toISOString(), now)).toBe('Yesterday');
    expect(day(new Date(2026, 10, 1, 9).toISOString(), now)).toMatch(/Nov/);
  });

  it('formats today as a calendar day', () => {
    expect(today(now)).toBe('2026-11-25');
  });
});

describe('nameFromEmail', () => {
  it('turns the start of the email into a name', () => {
    expect(nameFromEmail('anna.smith@example.com')).toBe('Anna Smith');
    expect(nameFromEmail('bruno_work+kids@example.com')).toBe('Bruno Work');
    expect(nameFromEmail('mom@example.com')).toBe('Mom');
  });
});
