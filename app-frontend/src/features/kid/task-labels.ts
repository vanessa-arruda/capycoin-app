import type { Schemas } from '@/api/client';

export type KidTask = Schemas['KidTaskResponse'];

const REPEATS: Record<KidTask['recurrence'], string> = {
  none: 'Once',
  daily: 'Every day',
  weekly: 'Every week',
  monthly: 'Every month',
};

function localDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Every week · by Sunday, Once · by Nov 28, Every day. */
export function repeatLabel(task: KidTask): string {
  const repeat = REPEATS[task.recurrence];
  if (task.recurrence === 'weekly' && task.period_end) {
    const weekday = localDate(task.period_end).toLocaleDateString(undefined, { weekday: 'long' });
    return `${repeat} · by ${weekday}`;
  }
  if (task.recurrence === 'monthly' && task.period_end) {
    const day = localDate(task.period_end).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return `${repeat} · by ${day}`;
  }
  if (task.recurrence === 'none') {
    if (!task.due_at) return 'Any time';
    const due = new Date(task.due_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return `${repeat} · by ${due}`;
  }
  return repeat;
}

export type TaskState = 'todo' | 'waiting' | 'done' | 'not-yet';

export function taskState(task: KidTask): TaskState {
  switch (task.submission?.status) {
    case 'pending':
      return 'waiting';
    case 'approved':
      return 'done';
    case 'denied':
      return 'not-yet';
    default:
      return 'todo';
  }
}
