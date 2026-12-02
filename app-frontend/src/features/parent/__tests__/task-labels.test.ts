import { dayIn, possessive, taskMeta } from '../task-labels';

describe('dayIn', () => {
  it('gives the calendar day in the time zone', () => {
    // 23:59 in Stockholm is 22:59 UTC in winter.
    expect(dayIn('2026-11-28T22:59:00Z', 'Europe/Stockholm')).toBe('2026-11-28');
    expect(dayIn('2026-11-28T23:30:00Z', 'Europe/Stockholm')).toBe('2026-11-29');
    expect(dayIn('2026-11-28T03:00:00Z', 'America/New_York')).toBe('2026-11-27');
  });
});

describe('taskMeta', () => {
  const tz = 'Europe/Stockholm';
  const due = '2026-11-28T22:59:00Z';

  it('names the repeat and the last day', () => {
    expect(taskMeta({ recurrence: 'daily', due_at: null, archived_at: null }, tz)).toBe('Every day');
    expect(taskMeta({ recurrence: 'none', due_at: null, archived_at: null }, tz)).toBe('Once');
    expect(taskMeta({ recurrence: 'none', due_at: due, archived_at: null }, tz)).toBe('Once · by Nov 28');
    expect(taskMeta({ recurrence: 'weekly', due_at: due, archived_at: null }, tz)).toBe('Every week · stops Nov 28');
  });

  it('says when an archived task was archived', () => {
    expect(taskMeta({ recurrence: 'daily', due_at: due, archived_at: '2026-10-30T10:00:00Z' }, tz)).toBe(
      'Archived Oct 30',
    );
  });
});

describe('possessive', () => {
  it('adds an apostrophe', () => {
    expect(possessive('The Capys')).toBe("The Capys'");
    expect(possessive('Anna')).toBe("Anna's");
  });
});
