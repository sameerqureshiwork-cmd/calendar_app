import type { EventType, SyllabusEvent } from '@/types';

export const TYPE_STYLES: Record<EventType, string> = {
  Exam: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 ring-rose-500/20',
  Assignment: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 ring-blue-500/20',
  Lecture: 'bg-slate-200 text-slate-700 dark:bg-slate-700/50 dark:text-slate-300 ring-slate-500/20',
  Project: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 ring-amber-500/20',
  Reading: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 ring-emerald-500/20',
  Other: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 ring-violet-500/20',
};

export const TYPE_OPTIONS: EventType[] = ['Exam', 'Assignment', 'Lecture', 'Project', 'Reading', 'Other'];

export function TypeBadge({ type }: { type: EventType }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TYPE_STYLES[type]}`}>
      {type}
    </span>
  );
}
