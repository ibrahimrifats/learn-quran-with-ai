"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { translationForLocale } from "@/lib/reader/reader-settings";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import { trackEvent } from "@/lib/analytics/google-analytics";
import { catchUpOptions, isLastTen, lastTenOptions, missedYesterday, needsCatchUp } from "@/lib/ramadan/plan-options";
import { ramadanPlanStore, ramadanPromptStore, readingEventStore, recordReading } from "@/lib/ramadan/plan-store";
import { deleteRemoteRamadanPlan } from "@/lib/ramadan/ramadan-sync";
import type { RamadanPlan } from "@/lib/ramadan/plan-types";
import { bookmarkStore } from "@/lib/reader/bookmarks";
import { loadBrowserSupabase } from "@/lib/supabase/browser";

import { RamadanSaved } from "./ramadan-saved";
import { RamadanSchedule } from "./ramadan-schedule";
import { RamadanSetup } from "./ramadan-setup";
import { CatchUpSheet, LastTenSheet } from "./ramadan-sheets";
import { RamadanToday } from "./ramadan-today";
import { ramadanCollection } from "./save-verse-sheet";
import { useRamadan } from "./use-ramadan";

export interface RamadanSurah {
  number: number;
  slug: string;
  nameTransliterated: string;
  nameArabic: string;
}

const TABS = ["today", "schedule", "saved", "plan"] as const;
type Tab = (typeof TABS)[number];

interface RamadanAppProps {
  surahs: RamadanSurah[];
  defaultTranslationId: string;
}

/**
 * The Ramadan planner. Everything is on this device (maintainer decision):
 * the server sends the same HTML to everyone and the plan appears after
 * hydration.
 */
export function RamadanApp({ surahs, defaultTranslationId }: RamadanAppProps) {
  const t = useUiText().ramadan;
  const user = useAuthUser();
  const { plan, events, mushaf, today, snapshot, isReady } = useRamadan();
  const prompts = useSyncExternalStore(ramadanPromptStore.subscribe, ramadanPromptStore.read, () => ramadanPromptStore.empty);
  const bookmarks = useSyncExternalStore(bookmarkStore.subscribe, bookmarkStore.read, () => bookmarkStore.empty);
  const locale = useCurrentLocale();
  const translationId = translationForLocale(useReaderSettings().settings, locale) ?? defaultTranslationId;
  const [tab, setTab] = useState<Tab>("today");
  const [showLastTen, setShowLastTen] = useState(false);

  const savePlan = (next: RamadanPlan, previousPages = 0) => {
    const isNew = !plan;
    ramadanPlanStore.write(next);
    if (previousPages > 0) {
      recordReading(next.id, 1, previousPages, "previous");
    }
    trackEvent(isNew ? "ramadan_plan_created" : "ramadan_plan_updated", {
      khatms: next.khatms,
      days: next.days,
      has_sessions: next.sessions.length > 0,
      has_skip_days: (next.skipDates?.length ?? 0) + (next.skipWeekdays?.length ?? 0) > 0,
      has_previous_reading: previousPages > 0,
    });
    setTab("today");
  };

  const savedSummary = useMemo(() => {
    const items = bookmarks.items.filter((item) => plan && item.collection === ramadanCollection(plan.year));
    return { count: items.length, notes: items.filter((item) => item.note).length };
  }, [bookmarks, plan]);

  const catchUp = useMemo(
    () => (plan && mushaf && snapshot && needsCatchUp(snapshot, plan, today, prompts.catchUp) ? catchUpOptions(plan, events, mushaf, today) : null),
    [plan, mushaf, snapshot, today, prompts.catchUp, events],
  );
  const lastTenDue = !!plan && isLastTen(plan, today) && !prompts.lastTen;
  const lastTen = useMemo(
    () => (plan && mushaf && (lastTenDue || showLastTen) ? lastTenOptions(plan, events, mushaf, today) : null),
    [plan, mushaf, lastTenDue, showLastTen, events, today],
  );

  if (!isReady || !mushaf) return <p role="status" className="animate-pulse text-muted">…</p>;
  if (!plan || !snapshot) return <RamadanSetup mushaf={mushaf} today={today} initial={null} onSave={savePlan} />;

  const dismissCatchUp = () => ramadanPromptStore.write({ ...ramadanPromptStore.read(), catchUp: today });
  const dismissLastTen = () => {
    ramadanPromptStore.write({ ...ramadanPromptStore.read(), lastTen: true });
    setShowLastTen(false);
  };
  const deletePlan = () => {
    if (!window.confirm(t.resetConfirm)) return;
    readingEventStore.write(readingEventStore.read().filter((event) => event.planId !== plan.id));
    ramadanPlanStore.write(null);
    trackEvent("ramadan_plan_deleted");
    if (user) {
      void loadBrowserSupabase()
        .then((supabase) => supabase && deleteRemoteRamadanPlan(supabase, user.id))
        .catch(() => {});
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl label={t.title} stretch value={tab} onChange={setTab} options={TABS.map((value) => ({ value, label: t.tabs[value] }))} />

      {tab === "today" && (
        <RamadanToday
          plan={plan}
          events={events}
          snapshot={snapshot}
          mushaf={mushaf}
          today={today}
          surahs={surahs}
          savedSummary={savedSummary}
          onOpenSaved={() => setTab("saved")}
          onOpenSchedule={() => setTab("schedule")}
        />
      )}
      {tab === "schedule" && (
        <RamadanSchedule plan={plan} snapshot={snapshot} mushaf={mushaf} showLastTenBanner={isLastTen(plan, today)} onReviewPlan={() => setShowLastTen(true)} />
      )}
      {tab === "saved" && <RamadanSaved plan={plan} surahs={surahs} translationId={translationId} />}
      {tab === "plan" && (
        <div className="flex flex-col gap-6">
          <RamadanSetup key={plan.updatedAt} mushaf={mushaf} today={today} initial={plan} onSave={savePlan} />
          <Button variant="quiet" className="w-fit text-bad" onClick={deletePlan}>
            {t.resetPlan}
          </Button>
        </div>
      )}

      {catchUp && !lastTenDue && (
        <CatchUpSheet
          open
          plan={plan}
          today={today}
          missed={missedYesterday(snapshot, plan, today)}
          options={catchUp}
          onClose={dismissCatchUp}
          onApply={(next) => {
            dismissCatchUp();
            ramadanPlanStore.write(next);
          }}
        />
      )}
      {lastTen && (lastTenDue || showLastTen) && (
        <LastTenSheet
          open
          plan={plan}
          today={today}
          snapshot={snapshot}
          options={lastTen}
          onClose={dismissLastTen}
          onApply={(next) => {
            dismissLastTen();
            ramadanPlanStore.write(next);
          }}
          onChangeTarget={() => {
            dismissLastTen();
            setTab("plan");
          }}
        />
      )}
    </div>
  );
}
