import Link from "next/link";

import type { AdminFeedbackPage } from "@/types/admin";

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso));

interface FeedbackListProps {
  page: AdminFeedbackPage;
  pageSize: number;
  /** The users table's cursor, kept so paging feedback doesn't reset it. */
  usersQuery: string;
  /** True when this isn't the newest page (a "Newest" link is shown). */
  isOlderPage: boolean;
}

/** Feedback messages, newest first: who sent it, the rating, the message and the page. */
export function FeedbackList({ page, pageSize, usersQuery, isOlderPage }: FeedbackListProps) {
  const linkClass = "rounded-full border border-line-2 px-4 py-2 text-sm no-underline hover:bg-surface-2";
  const href = (feedbackCursor: string | null) => {
    const params = new URLSearchParams(usersQuery);
    if (feedbackCursor) params.set("feedback", feedbackCursor);
    else params.delete("feedback");
    const query = params.toString();
    return `/admin-dashboard${query ? `?${query}` : ""}#feedback`;
  };

  return (
    <section id="feedback" className="scroll-mt-4 rounded-2xl border border-line bg-surface p-5" aria-label="Feedback">
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-muted uppercase">
        Feedback (newest first, {pageSize} per page)
      </h2>

      {page.items.length === 0 ? (
        <p className="py-6 text-center text-muted">No feedback yet.</p>
      ) : (
        <ul className="flex flex-col">
          {page.items.map((item) => (
            <li key={item.id} className="flex flex-col gap-1.5 border-t border-line py-4 first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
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
                  <span className="text-gold" aria-label={`${item.rating} of 5 stars`}>
                    {"★".repeat(item.rating)}
                    <span className="text-line-2">{"★".repeat(5 - item.rating)}</span>
                  </span>
                )}
                <span className="ms-auto whitespace-nowrap text-xs text-muted">{formatDate(item.createdAt)}</span>
              </div>

              {item.message && <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">{item.message}</p>}

              <p className="text-xs text-muted">
                {[item.pagePath, item.locale, item.userId && `User ID ${item.userId}`].filter(Boolean).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      )}

      {(isOlderPage || page.nextCursor) && (
        <nav className="mt-4 flex items-center justify-between" aria-label="Feedback pages">
          {isOlderPage ? (
            <Link className={linkClass} href={href(null)}>
              ← Newest
            </Link>
          ) : (
            <span />
          )}
          {page.nextCursor && (
            <Link className={linkClass} href={href(page.nextCursor)}>
              Older →
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
