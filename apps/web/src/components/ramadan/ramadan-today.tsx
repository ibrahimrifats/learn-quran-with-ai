"use client";

import { Bookmark, BookOpen, Check, Headphones, Mic } from "lucide-react";
import { useId, useState } from "react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { countPagesWithin, firstUnreadPage } from "@/lib/ramadan/page-ranges";
import { finishesAfterRamadan } from "@/lib/ramadan/plan-options";
import { adjustSessionPages, juzOfPage, mushafPage, ramadanDay, resolveSessionPages, type PlanSnapshot } from "@/lib/ramadan/plan-math";
import { ramadanPlanStore, recordReading } from "@/lib/ramadan/plan-store";
import type { RamadanPlan, ReadingEvent } from "@/lib/ramadan/plan-types";
import { formatDay } from "@/lib/ramadan/ramadan-calendar";
import { cn } from "@/lib/utils";
import type { MushafPagesFile } from "@/types/mushaf";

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
  onOpenSchedule: () => void;
}

const cardClass = "min-w-0 rounded-[28px] border border-line bg-surface p-5.5";

const heroClass =
  "relative overflow-hidden rounded-[32px] border border-white/70 p-6 text-[#1B1030] shadow-[0_30px_80px_rgba(60,30,140,0.28),inset_0_2px_0_rgba(255,255,255,0.8)] desktop:px-10 desktop:py-9 [background:radial-gradient(70%_120%_at_0%_0%,#CDBBFF_0%,rgba(205,187,255,0)_62%),radial-gradient(60%_110%_at_50%_130%,#FFFFFF_0%,rgba(255,255,255,0)_70%),radial-gradient(60%_120%_at_100%_0%,#FFD28A_0%,rgba(255,210,138,0)_62%),radial-gradient(60%_120%_at_100%_100%,#FFA977_0%,rgba(255,169,119,0)_66%),#F7F3FF]";

function saveSessionPages(plan: RamadanPlan, current: readonly number[], index: number, nextValue: number, target: number) {
  const adjusted = adjustSessionPages(current, index, nextValue, target);
  ramadanPlanStore.write({
    ...plan,
    sessions: plan.sessions.map((item, idx) => ({ ...item, pages: adjusted[idx] })),
    updatedAt: Date.now(),
  });
}

function formatEstimate(pagesLeft: number): string {
  const mins = Math.max(1, Math.round(pagesLeft * 2.5));
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${hrs} hr ${rem} min` : `${hrs} hr`;
}

function dateParts(isoDate: string, locale: string): { dayNum: string; monthShort: string } {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const monthShort = new Intl.DateTimeFormat(locale, { month: "short" }).format(date);
  return { dayNum: String(d), monthShort };
}

/**
 * Ramadan Today dashboard matching `Ramadan dashboard · Desktop / Tablet / Mobile`.
 * Responsive 1-column on phone/tablet and asymmetric 2-column grid on desktop.
 */
export function RamadanToday({
  plan,
  events,
  snapshot,
  mushaf,
  today,
  surahs,
  savedSummary,
  onOpenSaved,
  onOpenSchedule,
}: RamadanTodayProps) {
  const text = useUiText();
  const t = text.ramadan;
  const locale = useCurrentLocale();
  const [isEditingSessions, setIsEditingSessions] = useState(false);
  const grainId = useId();
  const ringGradId = useId();
  const day = ramadanDay(plan, today);

  if (day < 1) return <p className={cn(cardClass, "text-[17px]")}>{t.fill(t.beforeStart, { date: formatDay(plan.startDate, locale) })}</p>;
  if (day > plan.days && snapshot.read < snapshot.total) return <p className={cn(cardClass, "text-[17px]")}>{t.afterEnd}</p>;

  const todayPlan = snapshot.today;
  const target = todayPlan?.target ?? 0;
  const read = Math.min(target, todayPlan?.read ?? 0);
  const left = Math.max(0, target - read);
  const ranges = events.map((event) => [event.fromPage, event.toPage] as const);
  const next = firstUnreadPage(ranges, snapshot.total);
  const isFinished = next > snapshot.total;
  const page = mushafPage(Math.min(next, snapshot.total), mushaf.pageCount);
  const [surahNumber, ayah] = mushaf.pageStarts[page - 1];
  const surah = surahs[surahNumber - 1];
  const ayahHash = `#ayah-${ayah}`;
  const finish = snapshot.finishDate ? formatDay(snapshot.finishDate, locale) : null;
  const sessions = resolveSessionPages(target, plan.sessions);
  const khatmCount = Math.max(1, Math.ceil(snapshot.total / mushaf.pageCount));
  const changeSessionPages = (index: number, nextValue: number) => saveSessionPages(plan, sessions, index, nextValue, target);

  // Pages read today fill sessions in order.
  const sessionRead = sessions.map((pages, index) =>
    Math.max(0, Math.min(pages, read - sessions.slice(0, index).reduce((sum, value) => sum + value, 0))),
  );

  // Hero numbers & page ticks.
  const ringPercent = target > 0 ? Math.max(read > 0 ? 2 : 0, Math.min(100, (read / target) * 100)) : 0;
  const fromMushaf = todayPlan && todayPlan.target > 0 ? mushafPage(todayPlan.fromPage, mushaf.pageCount) : page;
  const toMushaf = todayPlan && todayPlan.target > 0 ? mushafPage(todayPlan.toPage, mushaf.pageCount) : page;
  const fromJuz = juzOfPage(fromMushaf, mushaf);
  const toJuz = juzOfPage(toMushaf, mushaf);
  const todayJuzRange =
    fromJuz === toJuz ? t.fill(t.dayRange, { from: fromJuz }) : t.fill(t.dayRangeMany, { from: fromJuz, to: toJuz });

  const tickCount = target > 0 ? Math.min(target, 40) : 0;
  const filledTicks = target > 0 ? Math.round((read / target) * tickCount) : 0;

  const headline = isFinished
    ? t.finished
    : left > 0
      ? left === 1
        ? t.fill(t.pageToGo, { left })
        : t.fill(t.pagesToGo, { left })
      : t.todayDoneTitle;

  const subline =
    left > 0 && todayPlan && todayPlan.target > 0
      ? t.fill(t.todaySubline, { from: fromMushaf, to: toMushaf, juzRange: todayJuzRange, time: formatEstimate(left) })
      : target > 0
        ? t.fill(t.todayDoneSub, { read })
        : t.journey;

  // Primary Khatm card (active Khatm).
  const activeKhatmIndex = Math.min(khatmCount - 1, Math.floor(Math.max(0, next - 1) / mushaf.pageCount));
  const khatmFrom = activeKhatmIndex * mushaf.pageCount + 1;
  const khatmTo = Math.min(snapshot.total, (activeKhatmIndex + 1) * mushaf.pageCount);
  const khatmSize = Math.max(1, khatmTo - khatmFrom + 1);
  const khatmPagesRead = countPagesWithin(ranges, khatmFrom, khatmTo);
  const khatmPercent = khatmPagesRead > 0 ? Math.max(1, Math.round((khatmPagesRead / khatmSize) * 100)) : 0;
  const currentJuz = juzOfPage(page, mushaf);
  const daysRemaining = Math.max(0, plan.finishDay - day);

  // Next 3 upcoming scheduled reading days.
  const upcoming = snapshot.days.filter((entry) => entry.date > today && entry.target > 0).slice(0, 3);

  const completeSession = (index: number) => {
    if (!todayPlan || todayPlan.target <= 0) return;
    const pagesBefore = sessions.slice(0, index).reduce((sum, value) => sum + value, 0);
    const size = sessions[index];
    if (size <= 0 || sessionRead[index] >= size) return;
    const sliceStart = todayPlan.fromPage + pagesBefore;
    const sliceEnd = Math.min(todayPlan.toPage, sliceStart + size - 1);
    recordReading(plan.id, sliceStart, sliceEnd, "reader");
  };

  return (
    <div className="flex flex-col gap-4 desktop:gap-5">
      {/* Hero card */}
      <section className={heroClass} aria-label={t.tabs.today}>
        <svg className="pointer-events-none absolute inset-0 size-full opacity-40 mix-blend-multiply" aria-hidden="true">
          <filter id={grainId} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${grainId})`} />
        </svg>

        <div className="relative">
          {/* Top-right progress ring */}
          {target > 0 && (
            <div
              className="absolute end-0 top-0 size-[92px] desktop:size-[168px]"
              role="img"
              aria-label={t.fill(t.ringLabel, { read, target })}
            >
              <svg viewBox="0 0 36 36" aria-hidden="true" className="size-full -rotate-90">
                <defs>
                  <linearGradient id={ringGradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#7C5CFF" />
                    <stop offset="100%" stopColor="#FF8A3D" />
                  </linearGradient>
                </defs>
                <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(27,16,48,0.12)" strokeWidth="2.6" />
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke={`url(#${ringGradId})`}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={`${ringPercent} 100`}
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center leading-none">
                <div>
                  <b className="block font-heading text-[28px] font-bold tabular-nums desktop:text-[48px]">{read}</b>
                  <small className="mt-0.5 block text-[11px] font-medium text-[#5A4C78] desktop:text-[13px]">
                    {t.fill(t.ofPages, { target })}
                  </small>
                </div>
              </div>
            </div>
          )}

          <p className="text-[13px] font-semibold tracking-[0.04em] text-[#5A4C78]">
            {t.fill(t.dayOf, { day, days: plan.days, date: formatDay(today, locale) })}
          </p>
          <h2 className="mt-2 pe-[104px] font-heading text-[34px] leading-[1.05] font-bold tracking-tight text-[#1B1030] tablet:text-[42px] desktop:mt-2.5 desktop:pe-[200px] desktop:text-[54px]">
            {headline}
          </h2>
          <p className="mt-1.5 pe-[104px] text-[15px] text-[#5A4C78] desktop:pe-[200px] desktop:text-[17px]">{subline}</p>

          {/* Segmented page tick bar */}
          {tickCount > 0 && (
            <>
              <div className="mt-5 mb-1.5 flex gap-[3px]" role="img" aria-label={t.fill(t.ringLabel, { read, target })}>
                {Array.from({ length: tickCount }, (_, index) => (
                  <i
                    key={index}
                    className={cn(
                      "h-2.5 flex-1 rounded-[5px] desktop:h-3",
                      index < filledTicks ? "bg-linear-to-r from-[#7C5CFF] to-[#FF8A3D]" : "bg-[#1B1030]/14",
                    )}
                  />
                ))}
              </div>
              <div className="flex justify-between text-xs text-[#5A4C78] tabular-nums">
                <span>{t.fill(t.pageLabel, { page: fromMushaf })}</span>
                <span>{t.fill(t.pageLabel, { page: toMushaf })}</span>
              </div>
            </>
          )}

          {/* CTA row */}
          {surah && (
            <div className="mt-5 flex flex-wrap gap-2.5">
              <LocaleLink
                href={`${routes.surah(surah.slug)}${ayahHash}`}
                className="inline-flex h-14 flex-[1_1_220px] items-center justify-center gap-2 rounded-full bg-[#1B1030] px-6 text-base font-semibold text-white no-underline shadow-[0_10px_26px_rgba(27,16,48,0.35)] transition-transform active:scale-[0.98]"
              >
                <BookOpen aria-hidden="true" className="size-5 shrink-0" />
                <span className="truncate">
                  {left > 0 && !isFinished ? t.fill(t.continuePage, { surah: surah.nameTransliterated, page }) : t.readMore}
                </span>
              </LocaleLink>
              <LocaleLink
                href={`${routes.surahWithAi(surah.slug)}${ayahHash}`}
                className="inline-flex h-14 flex-[1_1_140px] items-center justify-center gap-2 rounded-full border border-white/90 bg-white/60 px-5 text-base font-semibold text-[#1B1030] no-underline transition-transform active:scale-[0.98]"
              >
                <Mic aria-hidden="true" className="size-5 shrink-0" />
                {t.readWithAi}
              </LocaleLink>
            </div>
          )}

          {/* Status chip + listen shortcut */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {(isFinished || finish) && (
              <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full bg-white/65 px-3 text-[13px] font-semibold text-[#1B1030]">
                <span aria-hidden="true" className="size-2 rounded-full bg-[#10B981]" />
                {isFinished
                  ? t.finished
                  : finishesAfterRamadan(plan, snapshot.finishDate)
                    ? t.fill(t.finishes, { date: finish ?? "" })
                    : t.fill(t.onTrack, { date: finish ?? "" })}
              </span>
            )}
            {surah && (
              <LocaleLink
                href={routes.surahListen(surah.slug, ayah)}
                className="inline-flex h-[30px] items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-[#1B1030]/80 no-underline transition-colors hover:bg-white/45 hover:text-[#1B1030]"
              >
                <Headphones aria-hidden="true" className="size-3.5" />
                {t.listen}
              </LocaleLink>
            )}
          </div>
        </div>
      </section>

      {/* 2-column responsive grid */}
      <div className="grid gap-4 desktop:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] desktop:gap-5">
        {/* Card 1: Today's sessions */}
        {plan.sessions.length > 0 && (
          <section className={cardClass} aria-label={t.todaySessions}>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h3 className="font-heading text-lg font-semibold">{t.todaySessions}</h3>
              {plan.sessions.length >= 2 && target > 0 && (
                <button
                  type="button"
                  onClick={() => setIsEditingSessions((open) => !open)}
                  className="cursor-pointer rounded-full px-2 py-1.5 text-[15px] font-semibold text-accent transition-colors hover:bg-surface-2"
                >
                  {isEditingSessions ? t.doneEditing : t.edit}
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {plan.sessions.map((session, index) => {
                const pages = sessions[index];
                const done = sessionRead[index];
                const isDone = pages > 0 && done >= pages;
                const pct = pages > 0 ? Math.min(100, Math.round((done / pages) * 100)) : 0;
                const note = isDone
                  ? t.statusDone
                  : done > 0
                    ? t.fill(t.sessionPartial, { read: done, pages })
                    : t.fill(t.sessionPages, { pages });

                if (isEditingSessions) {
                  return (
                    <div
                      key={session.prayer}
                      className="flex min-h-[68px] items-center justify-between gap-3 rounded-[20px] bg-surface-2 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <b className="block truncate text-base font-semibold">{t.prayers[session.prayer]}</b>
                        {session.time && <small className="block text-[13px] text-muted tabular-nums">{session.time}</small>}
                      </div>
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={t.fill(t.sessionFewer, { prayer: t.prayers[session.prayer] })}
                          disabled={pages <= 0}
                          onClick={() => changeSessionPages(index, pages - 1)}
                          className="grid size-10 place-items-center rounded-full bg-surface text-lg font-semibold disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="min-w-14 text-center text-sm text-muted tabular-nums">
                          {t.fill(t.sessionPages, { pages })}
                        </span>
                        <button
                          type="button"
                          aria-label={t.fill(t.sessionMore, { prayer: t.prayers[session.prayer] })}
                          disabled={pages >= target}
                          onClick={() => changeSessionPages(index, pages + 1)}
                          className="grid size-10 place-items-center rounded-full bg-surface text-lg font-semibold disabled:opacity-40"
                        >
                          +
                        </button>
                      </span>
                    </div>
                  );
                }

                return (
                  <button
                    key={session.prayer}
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    onClick={() => completeSession(index)}
                    className="flex min-h-[68px] w-full cursor-pointer items-center gap-3.5 rounded-[20px] bg-surface-2 py-2.5 pe-3.5 ps-2.5 text-start transition-transform active:scale-[0.98]"
                  >
                    <span
                      className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-full border-2",
                        isDone
                          ? "border-transparent bg-linear-to-br from-[#34D399] to-[#38BDF8] text-[#04130D]"
                          : "border-line-2 text-transparent",
                      )}
                    >
                      <Check aria-hidden="true" className="size-5" strokeWidth={3} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-base font-semibold">
                        {t.prayers[session.prayer]}
                        {session.time && <span className="ms-2 text-xs font-normal text-muted tabular-nums">{session.time}</span>}
                      </b>
                      <small className="block text-[13px] text-muted tabular-nums">{note}</small>
                    </span>
                    <span className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-line-2" aria-hidden="true">
                      <span
                        className="block h-full bg-linear-to-r from-[#34D399] to-[#38BDF8]"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-3.5 px-0.5 text-sm text-muted">{t.sessionHint}</p>
          </section>
        )}

        {/* Card 2: Khatm progress */}
        <section className={cardClass} aria-label={t.khatmProgress}>
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-semibold">{t.fill(t.khatmN, { n: activeKhatmIndex + 1 })}</h3>
            <span className="text-sm text-muted">{t.fill(t.madaniPages, { total: khatmSize })}</span>
          </div>

          <div className="font-heading text-[44px] leading-none font-bold tabular-nums">
            {khatmPercent}%<small className="ms-1.5 text-base font-medium text-muted">{t.completeWord}</small>
          </div>

          <div
            className="mt-3.5 mb-2 h-2 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={khatmSize}
            aria-valuenow={khatmPagesRead}
          >
            <span
              className="block h-full min-w-[6px] rounded-full bg-linear-to-r from-[#34D399] to-[#38BDF8]"
              style={{ width: `${Math.min(100, (khatmPagesRead / khatmSize) * 100)}%` }}
            />
          </div>

          <p className="text-sm text-muted tabular-nums">
            {t.fill(t.khatmPageJuz, { page: khatmPagesRead, total: khatmSize, juz: currentJuz })}
          </p>

          {/* 30 Juz dot grid (15 × 2) */}
          <div className="mt-4 grid grid-cols-15 gap-1" aria-hidden="true">
            {Array.from({ length: 30 }, (_, index) => {
              const juzNum = index + 1;
              const isDone = isFinished || juzNum < currentJuz;
              const isCurrent = !isFinished && juzNum === currentJuz;
              return (
                <i
                  key={juzNum}
                  className={cn(
                    "aspect-square rounded-full",
                    isDone ? "bg-[#34D399]" : isCurrent ? "bg-text ring-3 ring-text/20" : "bg-surface-2",
                  )}
                />
              );
            })}
          </div>

          <div className="mt-4.5 flex gap-3">
            <div className="flex-1 rounded-2xl bg-surface-2 px-3.5 py-3">
              <b className="block font-heading text-xl font-bold tabular-nums">{target}</b>
              <span className="text-xs text-muted">{t.pagesADay}</span>
            </div>
            <div className="flex-1 rounded-2xl bg-surface-2 px-3.5 py-3">
              <b className="block font-heading text-xl font-bold tabular-nums">{daysRemaining}</b>
              <span className="text-xs text-muted">{t.daysToGo}</span>
            </div>
          </div>

          {khatmCount > 1 && (
            <ul className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
              {Array.from({ length: khatmCount }, (_, index) => {
                const from = index * mushaf.pageCount + 1;
                const to = Math.min(snapshot.total, (index + 1) * mushaf.pageCount);
                const pagesRead = countPagesWithin(ranges, from, to);
                const size = to - from + 1;
                const percent = Math.round((pagesRead / size) * 100);
                return (
                  <li key={index}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{t.fill(t.khatmN, { n: index + 1 })}</span>
                      <span className="text-muted tabular-nums">
                        {pagesRead >= size ? t.completed : t.fill(t.khatmPercent, { percent, page: pagesRead, total: size })}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-linear-to-r from-[#34D399] to-[#38BDF8]" style={{ width: `${percent}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Card 3: Coming up */}
        {upcoming.length > 0 && (
          <section className={cardClass} aria-label={t.comingUp}>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h3 className="font-heading text-lg font-semibold">{t.comingUp}</h3>
              <button
                type="button"
                onClick={onOpenSchedule}
                className="cursor-pointer rounded-full px-2 py-1.5 text-[15px] font-semibold text-accent transition-colors hover:bg-surface-2"
              >
                {t.tabs.schedule}
              </button>
            </div>

            <div className="flex flex-col">
              {upcoming.map((entry) => {
                const { dayNum, monthShort } = dateParts(entry.date, locale);
                const from = mushafPage(entry.fromPage, mushaf.pageCount);
                const to = mushafPage(entry.toPage, mushaf.pageCount);
                const juzFrom = juzOfPage(from, mushaf);
                const juzTo = juzOfPage(to, mushaf);
                const juzLabel =
                  juzFrom === juzTo ? t.fill(t.dayRange, { from: juzFrom }) : t.fill(t.dayRangeMany, { from: juzFrom, to: juzTo });

                return (
                  <div key={entry.day} className="flex items-center gap-3.5 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0">
                    <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-surface-2 text-center text-[11px] leading-[1.1] text-muted">
                      <span>
                        <b className="block font-heading text-[17px] font-bold text-text tabular-nums">{dayNum}</b>
                        {monthShort}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 font-semibold">
                      {t.fill(t.dayNumber, { day: entry.day })}
                      <small className="block text-[13px] font-normal text-muted tabular-nums">
                        {t.fill(t.pagesRange, { from, to })}
                      </small>
                    </span>
                    <span className="shrink-0 text-sm text-muted tabular-nums">{juzLabel}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Card 4: Ramadan Saved Verses */}
        <section className={cardClass} aria-label={t.savedVerses}>
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-semibold">{t.savedVerses}</h3>
            <button
              type="button"
              onClick={onOpenSaved}
              className="cursor-pointer rounded-full px-2 py-1.5 text-[15px] font-semibold text-accent transition-colors hover:bg-surface-2"
            >
              {t.open}
            </button>
          </div>

          {savedSummary.count === 0 ? (
            <div className="px-1 pt-3 pb-1 text-center">
              <div className="mx-auto mb-3 grid size-14 place-items-center rounded-[18px] bg-surface-2 text-muted">
                <Bookmark aria-hidden="true" className="size-5.5" />
              </div>
              <b className="block text-base font-semibold">{t.noSavedTitle}</b>
              <p className="mx-auto mt-1 mb-3.5 max-w-[300px] text-sm text-muted">{t.noSavedBody}</p>
              {surah && (
                <LocaleLink
                  href={`${routes.surah(surah.slug)}${ayahHash}`}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-line-2 px-5 text-[15px] font-semibold text-text no-underline transition-colors hover:bg-surface-2"
                >
                  {t.openReader}
                </LocaleLink>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted">{t.savedCount(savedSummary.count, savedSummary.notes)}</p>
              <button
                type="button"
                onClick={onOpenSaved}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-line-2 px-5 text-[15px] font-semibold text-text transition-colors hover:bg-surface-2"
              >
                {t.open}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
