"use client";

import { BookOpen, Check, Headphones, Mic } from "lucide-react";
import { useState } from "react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { countPagesWithin, firstUnreadPage } from "@/lib/ramadan/page-ranges";
import { finishesAfterRamadan } from "@/lib/ramadan/plan-options";
import { adjustSessionPages, juzOfPage, mushafPage, ramadanDay, resolveSessionPages, type PlanSnapshot } from "@/lib/ramadan/plan-math";
import { ramadanPlanStore } from "@/lib/ramadan/plan-store";
import type { RamadanPlan, ReadingEvent } from "@/lib/ramadan/plan-types";
import { formatDay } from "@/lib/ramadan/ramadan-calendar";
import { cn } from "@/lib/utils";
import type { MushafPagesFile } from "@/types/mushaf";

import { ProgressRing } from "./progress-ring";
import type { RamadanSurah } from "./ramadan-app";

interface RamadanTodayProps {
  plan: RamadanPlan;
  events: ReadingEvent[];
  snapshot: PlanSnapshot;
  mushaf: MushafPagesFile;
  today: string;
  surahs: RamadanSurah[];
  savedSummary: { count: number; notes: number };
  onOpenSaved: () => void;
}

const card = "rounded-3xl bg-surface p-5";

function saveSessionPages(plan: RamadanPlan, current: readonly number[], index: number, nextValue: number, target: number) {
  const adjusted = adjustSessionPages(current, index, nextValue, target);
  ramadanPlanStore.write({
    ...plan,
    sessions: plan.sessions.map((item, idx) => ({ ...item, pages: adjusted[idx] })),
    updatedAt: Date.now(),
  });
}

/** Today (design: mobile 3, tablet and desktop dashboards). */
export function RamadanToday({ plan, events, snapshot, mushaf, today, surahs, savedSummary, onOpenSaved }: RamadanTodayProps) {
  const text = useUiText();
  const t = text.ramadan;
  const locale = useCurrentLocale();
  const [isEditingSessions, setIsEditingSessions] = useState(false);
  const day = ramadanDay(plan, today);

  if (day < 1) return <p className={cn(card, "text-[17px]")}>{t.fill(t.beforeStart, { date: formatDay(plan.startDate, locale) })}</p>;
  if (day > plan.days && snapshot.read < snapshot.total) return <p className={cn(card, "text-[17px]")}>{t.afterEnd}</p>;

  const todayPlan = snapshot.today;
  const target = todayPlan?.target ?? 0;
  const read = Math.min(target, todayPlan?.read ?? 0);
  const ranges = events.map((event) => [event.fromPage, event.toPage] as const);
  const next = firstUnreadPage(ranges, snapshot.total);
  const isFinished = next > snapshot.total;
  const page = mushafPage(Math.min(next, snapshot.total), mushaf.pageCount);
  const [surahNumber, ayah] = mushaf.pageStarts[page - 1];
  const surah = surahs[surahNumber - 1];
  const ayahHash = `#ayah-${ayah}`;
  const finish = snapshot.finishDate ? formatDay(snapshot.finishDate, locale) : null;
  const sessions = resolveSessionPages(target, plan.sessions);
  const khatmCount = Math.ceil(snapshot.total / mushaf.pageCount);
  const changeSessionPages = (index: number, nextValue: number) => saveSessionPages(plan, sessions, index, nextValue, target);

  // Pages read today fill the sessions in order: the checkmarks fill in by themselves (spec).
  const sessionRead = sessions.map((pages, index) => Math.max(0, Math.min(pages, read - sessions.slice(0, index).reduce((sum, value) => sum + value, 0))));

  return (
    <div className="grid gap-4 desktop:grid-cols-2">
      <section className={cn(card, "flex flex-col gap-5")}>
        <div>
          <p className="text-sm text-muted">{t.fill(t.dayOf, { day, days: plan.days, date: formatDay(today, locale) })}</p>
          <h2 className="font-heading text-xl font-semibold">{t.journey}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <ProgressRing value={read} max={target} label={t.fill(t.ringLabel, { read, target })}>
            <span>
              <span className="block text-4xl font-semibold tabular-nums">{read}</span>
              <span className="block text-sm text-muted">{t.fill(t.ofPages, { target })}</span>
            </span>
          </ProgressRing>
          <dl className="grid gap-3">
            <div>
              <dt className="sr-only">{t.pagesLeft}</dt>
              <dd className="text-2xl font-semibold tabular-nums">
                {target - read} <span className="text-sm font-normal text-muted">{t.pagesLeft}</span>
              </dd>
            </div>
            <div>
              <dd className="text-2xl font-semibold">
                {t.fill(t.juz, { juz: juzOfPage(page, mushaf) })} <span className="text-sm font-normal text-muted">{t.youreIn}</span>
              </dd>
            </div>
          </dl>
        </div>

        {todayPlan && todayPlan.target > 0 && (
          <p className="text-sm font-medium">
            {t.fill(t.todayPages, { from: mushafPage(todayPlan.fromPage, mushaf.pageCount), to: mushafPage(todayPlan.toPage, mushaf.pageCount) })}
          </p>
        )}

        {isFinished ? (
          <p className="font-medium text-accent">{t.finished}</p>
        ) : (
          finish && (
            <p className="text-sm text-muted">
              {finishesAfterRamadan(plan, snapshot.finishDate) ? t.fill(t.finishes, { date: finish }) : t.fill(t.onTrack, { date: finish })}
            </p>
          )
        )}

        {!isFinished && surah && (
          <div className="flex flex-col gap-3 rounded-2xl bg-surface-2 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted">{t.continueFrom}</p>
                <p className="font-semibold">{t.fill(t.pageOf, { surah: surah.nameTransliterated, page })}</p>
              </div>
              <span lang="ar" dir="rtl" className="font-quran text-xl">
                {surah.nameArabic}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <LocaleLink href={`${routes.surah(surah.slug)}${ayahHash}`} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-4 font-semibold whitespace-nowrap text-on-accent no-underline">
                <BookOpen aria-hidden="true" className="size-4" />
                {t.continue}
              </LocaleLink>
              <LocaleLink href={`${routes.surahWithAi(surah.slug)}${ayahHash}`} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-surface px-4 font-semibold whitespace-nowrap text-text no-underline">
                <Mic aria-hidden="true" className="size-4" />
                {t.readWithAi}
              </LocaleLink>
            </div>
            <LocaleLink href={routes.surahListen(surah.slug, ayah)} className={cn(layoutClasses.reader.ayahAction, "-ms-3 w-fit")}>
              <Headphones aria-hidden="true" className="size-4" />
              {t.listen}
            </LocaleLink>
          </div>
        )}
      </section>

      <div className="flex flex-col gap-4">
        {plan.sessions.length > 0 && (
          <section className={card}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-semibold">{t.todaySessions}</h3>
              {plan.sessions.length >= 2 && target > 0 && (
                <button
                  type="button"
                  onClick={() => setIsEditingSessions((open) => !open)}
                  className="min-h-11 rounded-full px-3 text-sm font-medium text-accent hover:bg-surface-2"
                >
                  {isEditingSessions ? t.doneEditing : t.edit}
                </button>
              )}
            </div>
            <ul className="flex flex-col gap-1">
              {plan.sessions.map((session, index) => {
                const pages = sessions[index];
                const done = sessionRead[index];
                const isDone = pages > 0 && done >= pages;
                return (
                  <li key={session.prayer} className="flex min-h-11 items-center justify-between gap-3">
                    <span className="flex items-center gap-3">
                      <span className={cn("grid size-6 place-items-center rounded-full border", isDone ? "border-accent bg-accent text-white" : "border-line")}>
                        {isDone && <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />}
                      </span>
                      {t.prayers[session.prayer]}
                      {session.time && <span className="text-sm text-muted tabular-nums">{session.time}</span>}
                    </span>
                    {isEditingSessions ? (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={t.fill(t.sessionFewer, { prayer: t.prayers[session.prayer] })}
                          disabled={pages <= 0}
                          onClick={() => changeSessionPages(index, pages - 1)}
                          className="grid size-11 place-items-center rounded-full bg-surface-2 text-lg font-semibold disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="min-w-14 text-center text-sm tabular-nums text-muted">{t.fill(t.sessionPages, { pages })}</span>
                        <button
                          type="button"
                          aria-label={t.fill(t.sessionMore, { prayer: t.prayers[session.prayer] })}
                          disabled={pages >= target}
                          onClick={() => changeSessionPages(index, pages + 1)}
                          className="grid size-11 place-items-center rounded-full bg-surface-2 text-lg font-semibold disabled:opacity-40"
                        >
                          +
                        </button>
                      </span>
                    ) : (
                      <span className="text-sm text-muted tabular-nums">
                        {done > 0 && !isDone ? t.fill(t.sessionPartial, { read: done, pages }) : t.fill(t.sessionPages, { pages })}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className={card}>
          <h3 className="mb-3 font-semibold">{t.khatmProgress}</h3>
          <ul className="flex flex-col gap-3">
            {Array.from({ length: khatmCount }, (_, index) => {
              const from = index * mushaf.pageCount + 1;
              const to = Math.min(snapshot.total, (index + 1) * mushaf.pageCount);
              const pagesRead = countPagesWithin(ranges, from, to);
              const size = to - from + 1;
              const percent = Math.round((pagesRead / size) * 100);
              return (
                <li key={index}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{t.fill(t.khatmN, { n: index + 1 })}</span>
                    <span className="text-muted tabular-nums">{pagesRead >= size ? t.completed : t.fill(t.khatmPercent, { percent, page: pagesRead, total: size })}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <button type="button" onClick={onOpenSaved} className={cn(card, "text-start transition-colors hover:bg-surface-2")}>
          <span className="block font-semibold">{t.savedVerses}</span>
          <span className="block text-sm text-muted">{t.savedCount(savedSummary.count, savedSummary.notes)}</span>
        </button>
      </div>
    </div>
  );
}
