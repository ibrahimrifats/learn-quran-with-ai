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
const FEEDBACK_PAGE_SIZE = 25;

// Operator tool: never indexed. English only; reached at /admin-dashboard.
export const metadata: Metadata = { title: "Admin dashboard", robots: { index: false, follow: false } };

type SearchParams = Promise<{ after?: string; before?: string }>;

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

  const { after, before } = await searchParams;
  const request = before
    ? { cursor: before, direction: "before" as const }
    : { cursor: after ?? null, direction: "after" as const };

  let data;
  try {
    data = await Promise.all([
      reader.audienceStats(),
      reader.users(request, PAGE_SIZE),
      reader.feedback(null, FEEDBACK_PAGE_SIZE),
    ]);
  } catch (error) {
    // Most often the latest migration has not been run in Supabase yet.
    return (
      <main className="mx-auto max-w-3xl p-8">
        <h1 className="font-heading text-2xl font-semibold">Admin dashboard</h1>
        <p className="mt-3 text-bad">Could not load the statistics.</p>
        <p className="mt-1 text-sm text-muted">
          {error instanceof Error ? error.message : "Unknown error"}. Check that the latest migrations
          (20261208000000_ramadan_plans.sql, 20261208010000_feedback_v2.sql) have been run in Supabase.
        </p>
      </main>
    );
  }
  const [stats, page, feedbackPage] = data;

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

  const fb = stats.feedbackStats;
  const feedbackTypeRows = [
    { label: "Idea", value: fb.byType.idea },
    { label: "Bug", value: fb.byType.bug },
    { label: "Ayah / translation", value: fb.byType.content },
    { label: "Something nice", value: fb.byType.praise },
    { label: "Uncategorised", value: fb.byType.unset },
  ];
  const feedbackRatingRows = [
    { label: "5 ★", value: fb.byRating["5"] },
    { label: "4 ★", value: fb.byRating["4"] },
    { label: "3 ★", value: fb.byRating["3"] },
    { label: "2 ★", value: fb.byRating["2"] },
    { label: "1 ★", value: fb.byRating["1"] },
  ];

  return (
    // Masked in Clarity recordings: this page lists users' names and emails.
    <main className="mx-auto flex max-w-6xl flex-col gap-8 p-5 sm:p-8" {...CLARITY_MASK}>
      <header>
        <h1 className="font-heading text-2xl font-semibold">Admin dashboard</h1>
        <p className="mt-1 text-sm text-muted">Signed-in users only. Guests are not tracked. Days are UTC.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Totals">
        <StatCard label="Total sign-ins" value={stats.totalSignIns} />
        <StatCard label="Active today (DAU)" value={dauToday} />
        <StatCard label="Active, 30 days (MAU)" value={stats.monthlyActive} />
        <StatCard label="Ramadan plans" value={stats.ramadanPlanCount ?? 0} />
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

      <section className="flex flex-col gap-4" aria-label="Feedback statistics">
        <h2 className="font-heading text-lg font-semibold">Feedback statistics</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Average rating"
            value={fb.averageRating !== null ? `${fb.averageRating.toFixed(1)} / 5` : "—"}
            hint={`${fb.ratedCount.toLocaleString("en")} rated`}
          />
          <StatCard label="Last 7 days" value={fb.last7Days} hint="New submissions" />
          <StatCard
            label="Signed-in / Guest"
            value={`${fb.signedInCount.toLocaleString("en")} / ${fb.guestCount.toLocaleString("en")}`}
            hint="By sender type"
          />
          <StatCard
            label="With message"
            value={fb.withMessageCount}
            hint={`of ${fb.total.toLocaleString("en")} total`}
          />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Panel title="Feedback by type">
            <BarList rows={feedbackTypeRows} />
          </Panel>
          <Panel title="Feedback by area">
            <BarList rows={fb.byArea.map((row) => ({ label: row.area, value: row.count }))} />
          </Panel>
          <Panel title="Ratings breakdown">
            <BarList rows={feedbackRatingRows} />
          </Panel>
        </div>
      </section>

      <FeedbackList initialPage={feedbackPage} pageSize={FEEDBACK_PAGE_SIZE} totalCount={stats.feedbackCount} />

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
