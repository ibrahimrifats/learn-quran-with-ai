import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { CLARITY_MASK } from "@/config/analytics";
import { services } from "@/data/services";
import { requireAdmin } from "@/lib/admin/require-admin";

import { FeedbackList } from "./feedback-list";
import { AdminUsersTable } from "./users-table";
import { StatCard, BarList, DailyBars } from "./stats";

const PAGE_SIZE = 50;
const FEEDBACK_PAGE_SIZE = 20;

// Operator tool: never indexed. English only; reached at /admin-dashboard.
export const metadata: Metadata = { title: "Admin dashboard", robots: { index: false, follow: false } };

type SearchParams = Promise<{ after?: string; before?: string; feedback?: string }>;

// Cache Components: anything that reads cookies or search params must sit
// inside <Suspense>, so the build can prerender the (empty) shell around it.
export default function AdminDashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted">Loading…</p>}>
      <AdminDashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminDashboard({ searchParams }: { searchParams: SearchParams }) {
  // Request-time page: opt out of prerendering before anything reads the clock.
  await connection();

  // Must run first: nothing below may read data for a non-admin.
  await requireAdmin();

  const reader = services.admin;
  if (!reader) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <h1 className="font-heading text-2xl font-semibold">Admin dashboard</h1>
        <p className="mt-3 text-muted">SUPABASE_SECRET_KEY is not set, so statistics are unavailable.</p>
      </main>
    );
  }

  const { after, before, feedback } = await searchParams;
  const request = before
    ? { cursor: before, direction: "before" as const }
    : { cursor: after ?? null, direction: "after" as const };

  let data;
  try {
    data = await Promise.all([
      reader.audienceStats(),
      reader.users(request, PAGE_SIZE),
      reader.feedback(feedback ?? null, FEEDBACK_PAGE_SIZE),
    ]);
  } catch (error) {
    // Most often the latest migration has not been run in Supabase yet.
    return (
      <main className="mx-auto max-w-3xl p-8">
        <h1 className="font-heading text-2xl font-semibold">Admin dashboard</h1>
        <p className="mt-3 text-bad">Could not load the statistics.</p>
        <p className="mt-1 text-sm text-muted">
          {error instanceof Error ? error.message : "Unknown error"}. Check that the latest migration
          (20261205000000_activity_and_feedback.sql) has been run in Supabase.
        </p>
      </main>
    );
  }
  const [stats, page, feedbackPage] = data;
  const usersQuery = before ? `before=${encodeURIComponent(before)}` : after ? `after=${encodeURIComponent(after)}` : "";

  const now = new Date().getTime();
  const today = new Date(now).toISOString().slice(0, 10);
  const dauToday = stats.dailyActive.find((entry) => entry.day === today)?.count ?? 0;
  const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
  const countryLabel = (code: string | null) => (code ? (safeRegionName(regionNames, code) ?? code) : "Not provided");

  const genderRows = [
    { label: "Male", value: stats.genders.male },
    { label: "Female", value: stats.genders.female },
    { label: "Other", value: stats.genders.other },
    { label: "Not provided", value: stats.genders.unset },
  ];

  return (
    // Masked in Clarity recordings: this page lists users' names and emails.
    <main className="mx-auto flex max-w-6xl flex-col gap-8 p-5 sm:p-8" {...CLARITY_MASK}>
      <header>
        <h1 className="font-heading text-2xl font-semibold">Admin dashboard</h1>
        <p className="mt-1 text-sm text-muted">Signed-in users only. Guests are not tracked. Days are UTC.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Totals">
        <StatCard label="Total sign-ins" value={stats.totalSignIns} />
        <StatCard label="Active today (DAU)" value={dauToday} />
        <StatCard label="Active, 30 days (MAU)" value={stats.monthlyActive} />
        <StatCard label="Feedback received" value={stats.feedbackCount} />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Panel title="Gender">
          <BarList rows={genderRows} />
        </Panel>
        <Panel title="Top countries">
          <BarList rows={stats.countries.map((row) => ({ label: countryLabel(row.code), value: row.count }))} />
        </Panel>
        <Panel title="Daily active users, last 14 days">
          <DailyBars days={stats.dailyActive} now={now} />
        </Panel>
      </section>

      <FeedbackList
        page={feedbackPage}
        pageSize={FEEDBACK_PAGE_SIZE}
        usersQuery={usersQuery}
        isOlderPage={Boolean(feedback)}
      />

      <AdminUsersTable page={page} pageSize={PAGE_SIZE} countryLabel={countryLabel} />
    </main>
  );
}

function safeRegionName(names: Intl.DisplayNames, code: string): string | undefined {
  try {
    return names.of(code);
  } catch {
    return undefined;
  }
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-muted uppercase">{title}</h2>
      {children}
    </div>
  );
}
