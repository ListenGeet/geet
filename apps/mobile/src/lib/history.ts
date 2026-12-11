/** Groups history rows by day: Today, Yesterday, then the date (doc 05). */
export interface DayGroup<T> {
  label: string;
  items: T[];
}

const startOfDay = (d: Date): number =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function groupByDay<T extends { played_at: string }>(
  items: T[],
  now: Date = new Date(),
  locale = 'en-GB',
  labels = { today: 'Today', yesterday: 'Yesterday' },
): DayGroup<T>[] {
  const today = startOfDay(now);
  const day = 86_400_000;
  const groups: DayGroup<T>[] = [];
  for (const item of items) {
    const played = new Date(item.played_at);
    const start = startOfDay(played);
    const label =
      start === today
        ? labels.today
        : start === today - day
          ? labels.yesterday
          : played.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
