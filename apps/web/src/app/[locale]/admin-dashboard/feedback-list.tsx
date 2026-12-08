"use client";

import { useState } from "react";

import type { AdminFeedbackPage, AdminFeedbackRow } from "@/types/admin";

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso));

const TYPE_META: Record<NonNullable<AdminFeedbackRow["feedbackType"]>, { label: string; badgeClass: string }> = {
  idea: { label: "Idea", badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  bug: { label: "Bug", badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300" },
  content: { label: "Ayah / translation", badgeClass: "bg-amber-500/15 text-amber-800 dark:text-amber-300" },
  praise: { label: "Something nice", badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
};

const RATING_FACES: Record<number, string> = {
  1: "😞",
  2: "😕",
  3: "😐",
  4: "🙂",
  5: "🤩",
};

interface FeedbackListProps {
  initialPage: AdminFeedbackPage;
  pageSize: number;
  totalCount: number;
}

/**
 * Feedback messages, newest first, showing every stored parameter.
 * Loads the newest 25 on initial render; the admin can click "Load 25 more"
 * repeatedly until every entry is loaded.
 */
export function FeedbackList({ initialPage, pageSize, totalCount }: FeedbackListProps) {
  const [items, setItems] = useState<AdminFeedbackRow[]>(initialPage.items);
  const [nextCursor, setNextCursor] = useState<string | null>(initialPage.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMore = async () => {
    if (!nextCursor || loading) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ cursor: nextCursor, limit: String(pageSize) });
      const response = await fetch(`/api/admin/feedback?${params.toString()}`, { cache: "no-store" });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Request failed (${response.status})`);
      }
      const next = (await response.json()) as AdminFeedbackPage;
      setItems((current) => {
        const seen = new Set(current.map((entry) => entry.id));
        const fresh = next.items.filter((entry) => !seen.has(entry.id));
        return [...current, ...fresh];
      });
      setNextCursor(next.nextCursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load more feedback.");
    } finally {
      setLoading(false);
    }
  };

  const displayTotal = Math.max(totalCount, items.length);

  return (
    <section id="feedback" className="scroll-mt-4 rounded-2xl border border-line bg-surface p-5" aria-label="Feedback">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">
          Feedback (newest first, {pageSize} per batch)
        </h2>
        <p className="text-xs text-muted tabular-nums">
          Showing {items.length.toLocaleString("en")} of {displayTotal.toLocaleString("en")}
        </p>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-muted">No feedback yet.</p>
      ) : (
        <ul className="flex flex-col">
          {items.map((item) => {
            const typeMeta = item.feedbackType ? TYPE_META[item.feedbackType] : null;
            const deviceEntries = item.deviceInfo
              ? Object.entries(item.deviceInfo).filter(([, value]) => value !== null && value !== undefined && value !== "")
              : [];

            return (
              <li key={item.id} className="flex flex-col gap-2 border-t border-line py-4 first:border-t-0 first:pt-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm">
                  {typeMeta && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${typeMeta.badgeClass}`}>
                      {typeMeta.label}
                    </span>
                  )}
                  {item.area && (
                    <span className="rounded-full border border-line-2 bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-text">
                      {item.area}
                    </span>
                  )}
                  {item.email ? (
                    <a href={`mailto:${item.email}`} className="font-semibold text-text hover:text-accent">
                      {item.email}
                    </a>
                  ) : (
                    <span className="font-semibold text-muted">No email</span>
                  )}
                  {item.name && <span className="text-text">{item.name}</span>}
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">
                    {item.userId ? "Signed in" : "Guest"}
                  </span>
                  {item.rating !== null && (
                    <span
                      className="inline-flex items-center gap-1 text-gold"
                      aria-label={`${item.rating} of 5 stars`}
                    >
                      {RATING_FACES[item.rating] && <span aria-hidden="true">{RATING_FACES[item.rating]}</span>}
                      <span>{"★".repeat(item.rating)}</span>
                      <span className="text-line-2">{"★".repeat(5 - item.rating)}</span>
                      <span className="text-xs text-muted tabular-nums">({item.rating}/5)</span>
                    </span>
                  )}
                  <span className="ms-auto whitespace-nowrap text-xs text-muted">{formatDate(item.createdAt)}</span>
                </div>

                {(item.ayahRef || item.translationName) && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-surface-2 px-3 py-2 text-xs">
                    {item.ayahRef && (
                      <span>
                        <span className="text-muted">Ayah:</span> <strong className="font-semibold">{item.ayahRef}</strong>
                      </span>
                    )}
                    {item.translationName && (
                      <span>
                        <span className="text-muted">Translation:</span>{" "}
                        <strong className="font-semibold">{item.translationName}</strong>
                      </span>
                    )}
                  </div>
                )}

                {item.message && (
                  <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">{item.message}</p>
                )}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                  {item.pagePath && <span>Page: {item.pagePath}</span>}
                  {item.locale && <span>Locale: {item.locale}</span>}
                  {item.userId && <span className="font-mono">User: {item.userId}</span>}
                  <span className="font-mono">ID: {item.id.slice(0, 8)}</span>
                </div>

                {deviceEntries.length > 0 && (
                  <details className="text-xs text-muted">
                    <summary className="cursor-pointer select-none hover:text-text">
                      Device info ({deviceEntries.length} fields)
                    </summary>
                    <dl className="mt-1.5 grid gap-1 rounded-xl bg-surface-2 p-3 font-mono text-[11px] sm:grid-cols-2">
                      {deviceEntries.map(([key, value]) => (
                        <div key={key} className="min-w-0 break-all">
                          <dt className="inline font-semibold text-text">{key}: </dt>
                          <dd className="inline">{typeof value === "string" ? value : JSON.stringify(value)}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-4 text-center text-sm text-bad">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-col items-center gap-2 border-t border-line pt-4">
        {nextCursor ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="rounded-full border border-line-2 bg-surface-2 px-5 py-2.5 text-sm font-semibold text-text transition-colors hover:bg-surface disabled:opacity-50"
          >
            {loading ? "Loading…" : `Load ${pageSize} more`}
          </button>
        ) : (
          items.length > 0 && (
            <p className="text-xs text-muted">All {items.length.toLocaleString("en")} feedback entries loaded.</p>
          )
        )}
      </div>
    </section>
  );
}
