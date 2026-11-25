import { twMerge } from 'tailwind-merge';

type ClassValue = string | false | null | undefined;

/** Join class names; later ones win over earlier ones of the same kind. */
export function cn(...classes: ClassValue[]): string {
  return twMerge(classes.filter(Boolean).join(' '));
}
