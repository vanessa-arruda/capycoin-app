import { calendarDay } from '@/lib/format';

import type { Task } from './queries';

/** The calendar day (YYYY-MM-DD) of a moment in a time zone. */
export function dayIn(iso: string | Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(iso),
  );
}

const REPEATS: Record<Task['recurrence'], string> = {
  none: 'Once',
  daily: 'Every day',
  weekly: 'Every week',
  monthly: 'Every month',
};

/** Every day, Once · by Nov 28, Every week · stops Nov 30, or Archived Nov 2. */
export function taskMeta(task: Pick<Task, 'recurrence' | 'due_at' | 'archived_at'>, timeZone: string): string {
  if (task.archived_at) return `Archived ${calendarDay(dayIn(task.archived_at, timeZone))}`;
  const repeat = REPEATS[task.recurrence];
  if (!task.due_at) return repeat;
  const due = calendarDay(dayIn(task.due_at, timeZone));
  return task.recurrence === 'none' ? `${repeat} · by ${due}` : `${repeat} · stops ${due}`;
}

/** The Capys' or Anna's. */
export function possessive(name: string): string {
  return name.endsWith('s') ? `${name}'` : `${name}'s`;
}
