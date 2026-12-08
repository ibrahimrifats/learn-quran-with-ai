export function StatCard({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 font-heading text-3xl font-semibold tabular-nums">
        {typeof value === "number" ? value.toLocaleString("en") : value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Horizontal bars, each scaled to the largest value. Pure CSS: no chart library. */
export function BarList({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  if (rows.every((row) => row.value === 0)) return <p className="text-sm text-muted">No data yet.</p>;

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex justify-between text-sm">
            <span>{row.label}</span>
            <span className="tabular-nums text-muted">{row.value.toLocaleString("en")}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Last 14 UTC days, filling days nobody was active with 0. */
export function DailyBars({ days, now }: { days: { day: string; count: number }[]; now: number }) {
  const byDay = new Map(days.map((entry) => [entry.day, entry.count]));
  const series = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(now - (13 - index) * 86_400_000).toISOString().slice(0, 10);
    return { day: date, count: byDay.get(date) ?? 0 };
  });
  const max = Math.max(1, ...series.map((entry) => entry.count));

  return (
    <div className="flex h-32 items-end gap-1" role="img" aria-label="Daily active users, last 14 days">
      {series.map((entry) => (
        <div key={entry.day} className="flex h-full flex-1 items-end" title={`${entry.day}: ${entry.count}`}>
          <div
            className="w-full rounded-t bg-accent"
            style={{ height: `${Math.max(entry.count > 0 ? 4 : 1, (entry.count / max) * 100)}%`, opacity: entry.count ? 1 : 0.25 }}
          />
        </div>
      ))}
    </div>
  );
}
