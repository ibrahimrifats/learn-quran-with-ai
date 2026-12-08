"use client";

import { X } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import { EMPTY_ACTIVITY } from "@/lib/activity/activity-log";
import { activityStore } from "@/lib/activity/activity-store";
import { addDays } from "@/lib/ramadan/dates";
import {
  adjustSessionPages,
  estimatedMinutes,
  pagesPerDay,
  planSnapshot,
  readingDaysLeft,
  resolveSessionPages,
  secondsPerPageFromActivity,
} from "@/lib/ramadan/plan-math";
import { PRAYERS, type Prayer, type RamadanPlan, type ReadingEvent } from "@/lib/ramadan/plan-types";
import { daysUntilRamadan, formatDay, isRamadanSeason, RAMADAN } from "@/lib/ramadan/ramadan-calendar";
import { cn } from "@/lib/utils";
import type { MushafPagesFile } from "@/types/mushaf";

const TARGETS = [1, 2, 3, 4] as const;
const LENGTH_PRESETS = [10, 20, 25, 30] as const;
const PAGE_COUNT = 604;
const JUZ_PAGES = 20;
const MAX_PER_DAY = 200;
const MAX_DAYS = 365;

interface RamadanSetupProps {
  mushaf: MushafPagesFile;
  today: string;
  /** Editing an existing plan (Plan tab); null for a new one. */
  initial: RamadanPlan | null;
  onSave: (plan: RamadanPlan, previousPages?: number) => void;
}

function defaultStartDate(today: string): string {
  if (!today) return RAMADAN.startDate;
  const until = daysUntilRamadan(today);
  // Inside Ramadan (or within 4 weeks before it): default to the 1st of Ramadan; otherwise start today.
  if (isRamadanSeason(today) && until >= -RAMADAN.days && until <= 28) return RAMADAN.startDate;
  return today;
}

function newPlan(khatms: number, today: string): RamadanPlan {
  const now = Date.now();
  return {
    v: 1,
    id: crypto.randomUUID(),
    year: RAMADAN.year,
    khatms,
    unit: "pages",
    mushafEdition: "madani-604",
    startDate: defaultStartDate(today),
    days: RAMADAN.days,
    sessions: [],
    skipDates: [],
    skipWeekdays: [],
    finishDay: RAMADAN.days,
    fixedDaily: null,
    skippedPages: 0,
    extraToday: null,
    createdAt: now,
    updatedAt: now,
  };
}

function weekdayLabels(locale: string): string[] {
  const fmt = new Intl.DateTimeFormat(locale, { weekday: "short" });
  // 2027-01-03 is a Sunday (day 0).
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2027, 0, 3 + i)));
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-3 py-3">
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}

/**
 * Welcome and target, then Your plan (mobile steps; tablet/desktop two-pane
 * with a live effort summary). Works any time of year with flexible lengths
 * (10, 20, 25, 30 or custom 1–365 days), rest days, and previous reading.
 */
export function RamadanSetup({ mushaf, today, initial, onSave }: RamadanSetupProps) {
  const text = useUiText();
  const t = text.ramadan;
  const locale = useCurrentLocale();
  const [step, setStep] = useState<"target" | "plan">(initial ? "plan" : "target");
  const [draft, setDraft] = useState<RamadanPlan | null>(initial);
  const isInitialCustom = !!initial && !TARGETS.includes(initial.khatms as 1);
  const [isCustom, setIsCustom] = useState(isInitialCustom);
  const [customPerDay, setCustomPerDay] = useState(
    isInitialCustom && initial ? pagesPerDay(initial.khatms, initial.days, PAGE_COUNT) : 10,
  );
  const [isCustomLength, setIsCustomLength] = useState(
    !!initial && !LENGTH_PRESETS.includes(initial.days as 30),
  );
  const [previousJuz, setPreviousJuz] = useState(0);
  const [skipDateInput, setSkipDateInput] = useState("");

  const update = (changes: Partial<RamadanPlan>) =>
    setDraft((plan) =>
      plan ? { ...plan, ...changes, finishDay: changes.days ?? plan.finishDay } : plan,
    );
  const chooseTarget = (khatms: number) =>
    setDraft((plan) => (plan ? { ...plan, khatms } : newPlan(khatms, today)));

  const setPerDay = (pages: number) => {
    const clamped = Math.min(MAX_PER_DAY, Math.max(1, pages));
    setCustomPerDay(clamped);
    const days = draft?.days ?? RAMADAN.days;
    chooseTarget(Math.round(((clamped * days) / PAGE_COUNT) * 100) / 100);
  };

  const previousPages = useMemo(() => {
    if (initial || previousJuz <= 0) return 0;
    // End of Juz N = page before Juz N+1 starts (or pageCount for Juz 30).
    return previousJuz < mushaf.juzStartPages.length
      ? mushaf.juzStartPages[previousJuz] - 1
      : mushaf.pageCount;
  }, [initial, previousJuz, mushaf]);

  const previewEvents: ReadingEvent[] = useMemo(
    () =>
      previousPages > 0 && draft
        ? [{ id: "preview-prev", planId: draft.id, fromPage: 1, toPage: previousPages, source: "previous", at: 0 }]
        : [],
    [previousPages, draft],
  );

  const activity = useSyncExternalStore(activityStore.subscribe, activityStore.read, () => EMPTY_ACTIVITY);
  const pace = useMemo(() => secondsPerPageFromActivity(activity, mushaf.pageCount), [activity, mushaf.pageCount]);
  const preview = useMemo(
    () => (draft ? planSnapshot(draft, previewEvents, mushaf, today < draft.startDate ? today : draft.startDate) : null),
    [draft, previewEvents, mushaf, today],
  );

  const activeDays = draft ? readingDaysLeft(draft, 1) : RAMADAN.days;
  const remainingTotal = Math.max(0, (preview?.total ?? 0) - previousPages);
  const daily = draft ? Math.ceil(remainingTotal / Math.max(1, activeDays)) : 0;
  const weekdays = useMemo(() => weekdayLabels(locale), [locale]);
  const inSeason = isRamadanSeason(today);

  if (step === "target" || !draft) {
    return (
      <section className="flex flex-col gap-5">
        {inSeason && (
          <p className="text-sm font-semibold text-accent">
            {t.fill(t.badge, { year: RAMADAN.year, date: formatDay(RAMADAN.startDate, locale) })}
          </p>
        )}
        <div>
          <h2 className="font-heading text-2xl font-semibold">{inSeason ? t.almostHere : t.homePlanTitle}</h2>
          <p className="text-muted">{inSeason ? t.prepare : t.homePlanBody}</p>
        </div>
        <p className="text-[17px] font-medium">{t.targetQuestion}</p>
        <div role="radiogroup" className="flex flex-col gap-2">
          {TARGETS.map((khatms) => {
            const pages = pagesPerDay(khatms, RAMADAN.days, PAGE_COUNT);
            const isChosen = !isCustom && draft?.khatms === khatms;
            return (
              <button
                key={khatms}
                type="button"
                role="radio"
                aria-checked={isChosen}
                onClick={() => {
                  setIsCustom(false);
                  chooseTarget(khatms);
                }}
                className={cn(
                  "flex min-h-16 items-center justify-between gap-3 rounded-2xl border bg-surface px-4 py-3 text-start",
                  isChosen ? "border-accent ring-1 ring-accent" : "border-line",
                )}
              >
                <span>
                  <span className="block font-semibold">{t.khatms(khatms)}</span>
                  <span className="block text-sm text-muted">{t.fill(t.perDay, { pages, juz: Math.round(pages / JUZ_PAGES) })}</span>
                </span>
                {khatms === 1 && (
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-accent">{t.gentleStart}</span>
                )}
              </button>
            );
          })}
          <div className={cn("rounded-2xl border bg-surface px-4 py-3", isCustom ? "border-accent ring-1 ring-accent" : "border-line")}>
            <button
              type="button"
              role="radio"
              aria-checked={isCustom}
              onClick={() => {
                setIsCustom(true);
                setPerDay(customPerDay);
              }}
              className="block w-full text-start"
            >
              <span className="block font-semibold">{t.custom}</span>
              <span className="block text-sm text-muted">{t.customHint}</span>
            </button>
            {isCustom && (
              <div className="mt-3 flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={t.fewerPages}
                    onClick={() => setPerDay(customPerDay - 1)}
                    className="grid size-11 place-items-center rounded-full bg-surface-2 text-xl font-semibold"
                  >
                    −
                  </button>
                  <span aria-live="polite" className="min-w-16 text-center">
                    <span className="block text-2xl font-semibold tabular-nums">{customPerDay}</span>
                    <span className="block text-xs text-muted">{t.customPerDay}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={t.morePages}
                    onClick={() => setPerDay(customPerDay + 1)}
                    className="grid size-11 place-items-center rounded-full bg-surface-2 text-xl font-semibold"
                  >
                    +
                  </button>
                </div>
                <p className="text-sm text-muted">
                  {t.fill(t.customAbout, { khatms: Math.round(((customPerDay * RAMADAN.days) / PAGE_COUNT) * 10) / 10, days: RAMADAN.days })}
                </p>
              </div>
            )}
          </div>
        </div>
        <p className="text-sm text-muted">{t.fill(t.basedOn, { days: RAMADAN.days })}</p>
        <div className="rounded-2xl bg-surface-2 px-4 py-3">
          <p className="font-semibold">{t.startSmallTitle}</p>
          <p className="text-sm text-muted">{t.startSmallBody}</p>
        </div>
        <Button variant="gradient" disabled={!draft} onClick={() => setStep("plan")}>
          {t.continue}
        </Button>
      </section>
    );
  }

  const endDate = addDays(draft.startDate, draft.days - 1);
  const sessionPages = resolveSessionPages(daily, draft.sessions);
  const skipWeekdays = draft.skipWeekdays ?? [];
  const skipDates = draft.skipDates ?? [];

  const togglePrayer = (prayer: Prayer, isOn: boolean) => {
    const nextSessions = isOn
      ? PRAYERS.filter((item) => item === prayer || draft.sessions.some((session) => session.prayer === item)).map(
          (item) => draft.sessions.find((session) => session.prayer === item) ?? { prayer: item, time: null },
        )
      : draft.sessions.filter((session) => session.prayer !== prayer);
    update({ sessions: nextSessions.map(({ prayer: p, time }) => ({ prayer: p, time, pages: null })) });
  };

  const changeSessionPages = (sessionIndex: number, nextValue: number) => {
    const adjusted = adjustSessionPages(sessionPages, sessionIndex, nextValue, daily);
    update({ sessions: draft.sessions.map((item, idx) => ({ ...item, pages: adjusted[idx] })) });
  };

  const toggleWeekday = (weekday: number) => {
    const exists = skipWeekdays.includes(weekday);
    // Keep at least 1 reading weekday so a plan can always make progress.
    if (!exists && skipWeekdays.length >= 6) return;
    update({ skipWeekdays: exists ? skipWeekdays.filter((w) => w !== weekday) : [...skipWeekdays, weekday].sort() });
  };

  const addSkipDate = (value: string) => {
    if (!value || skipDates.includes(value)) return;
    update({ skipDates: [...skipDates, value].sort() });
    setSkipDateInput("");
  };

  const removeSkipDate = (value: string) => update({ skipDates: skipDates.filter((d) => d !== value) });

  const summaryCard = (
    <aside className="flex flex-col gap-4 rounded-3xl bg-surface p-5 tablet:sticky tablet:top-4">
      <div>
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">{t.liveSummary}</p>
        <p className="mt-1 font-heading text-lg font-semibold">
          {t.fill(t.planTitle, { khatms: t.khatms(draft.khatms), days: draft.days })}
        </p>
        <p className="text-xs text-muted">
          {t.fill(t.planRange, { from: formatDay(draft.startDate, locale), to: formatDay(endDate, locale, true) })}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat value={t.fill(t.pagesEachDay, { pages: daily })} label={t.eachDay} />
        <Stat value={t.fill(t.juzEachDay, { juz: Math.round((daily / JUZ_PAGES) * 10) / 10 })} label={t.eachDay} />
        <Stat
          value={t.fill(t.minutes, { minutes: estimatedMinutes(daily, pace.secondsPerPage) })}
          label={pace.isEstimate ? t.atYourPace : t.atYourPaceMeasured}
        />
        <Stat value={remainingTotal.toLocaleString(locale)} label={t.pagesTotal} />
      </div>

      <p className="text-xs text-muted">{t.fill(t.readingDaysCount, { count: activeDays })}</p>
      {preview?.finishDate && (
        <p className="text-sm text-muted">
          {t.expectedFinish} <span className="font-semibold text-text">{formatDay(preview.finishDate, locale)}</span>
        </p>
      )}
    </aside>
  );

  return (
    <div className="grid gap-6 tablet:grid-cols-[minmax(0,1fr)_320px] tablet:items-start">
      <div className="tablet:order-2">{summaryCard}</div>

      <section className="flex flex-col gap-6 tablet:order-1">
        <div>
          <h2 className="font-heading text-2xl font-semibold">{t.yourPlan}</h2>
        </div>

        {/* Length: 10, 20, 25, 30, or Custom (1–365) */}
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-muted">{t.days}</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.days}>
            {LENGTH_PRESETS.map((preset) => {
              const selected = !isCustomLength && draft.days === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setIsCustomLength(false);
                    update({ days: preset });
                  }}
                  className={cn(
                    "min-h-11 rounded-2xl border px-4 text-sm font-semibold tabular-nums",
                    selected ? "border-accent bg-surface ring-1 ring-accent" : "border-line bg-surface hover:bg-surface-2",
                  )}
                >
                  {preset}
                </button>
              );
            })}
            <button
              type="button"
              role="radio"
              aria-checked={isCustomLength}
              onClick={() => setIsCustomLength(true)}
              className={cn(
                "min-h-11 rounded-2xl border px-4 text-sm font-semibold",
                isCustomLength ? "border-accent bg-surface ring-1 ring-accent" : "border-line bg-surface hover:bg-surface-2",
              )}
            >
              {t.lengthCustom}
            </button>
          </div>
          {isCustomLength && (
            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                aria-label={t.fewerPages}
                onClick={() => update({ days: Math.max(1, draft.days - 1) })}
                className="grid size-11 place-items-center rounded-full bg-surface-2 text-lg font-semibold"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={MAX_DAYS}
                value={draft.days}
                onChange={(event) => {
                  const n = Number(event.target.value);
                  if (Number.isInteger(n) && n >= 1 && n <= MAX_DAYS) update({ days: n });
                }}
                aria-label={t.days}
                className="h-11 w-24 rounded-2xl border border-line bg-surface px-3 text-center text-lg font-semibold tabular-nums"
              />
              <button
                type="button"
                aria-label={t.morePages}
                onClick={() => update({ days: Math.min(MAX_DAYS, draft.days + 1) })}
                className="grid size-11 place-items-center rounded-full bg-surface-2 text-lg font-semibold"
              >
                +
              </button>
            </div>
          )}
          <span className="text-xs text-muted">{t.daysHint}</span>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-muted">{t.startDate}</span>
          <input
            type="date"
            value={draft.startDate}
            onChange={(event) => event.target.value && update({ startDate: event.target.value })}
            className="h-12 rounded-2xl border border-line bg-surface px-3.5"
          />
          <span className="text-xs text-muted">{t.startDateHint}</span>
        </label>

        {/* Count what's already done (new plan only) */}
        {!initial && (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-muted">{t.alreadyRead}</span>
            <NativeSelect
              value={String(previousJuz)}
              onChange={(event) => setPreviousJuz(Number(event.target.value))}
              aria-label={t.alreadyRead}
            >
              <option value="0">{t.alreadyReadNone}</option>
              {Array.from({ length: 29 }, (_, idx) => idx + 1).map((juz) => (
                <option key={juz} value={juz}>
                  {t.fill(t.alreadyReadJuz, { juz })}
                </option>
              ))}
            </NativeSelect>
            <span className="text-xs text-muted">{t.alreadyReadHint}</span>
          </label>
        )}

        {/* Skip days (weekdays + specific dates) */}
        <fieldset className="flex flex-col gap-2.5">
          <legend className="text-sm font-semibold text-muted">{t.skipDays}</legend>
          <p className="text-xs text-muted">{t.skipDaysHint}</p>
          <div className="flex flex-wrap gap-1.5">
            {weekdays.map((label, dayIdx) => {
              const active = skipWeekdays.includes(dayIdx);
              return (
                <button
                  key={dayIdx}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleWeekday(dayIdx)}
                  className={cn(
                    "min-h-11 rounded-full border px-3.5 text-sm font-medium",
                    active ? "border-accent bg-accent/15 text-text" : "border-line bg-surface text-muted hover:bg-surface-2",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label={t.skipSpecificDate}
              value={skipDateInput}
              min={draft.startDate}
              max={endDate}
              onChange={(event) => {
                setSkipDateInput(event.target.value);
                if (event.target.value) addSkipDate(event.target.value);
              }}
              className="h-11 rounded-2xl border border-line bg-surface px-3 text-sm"
            />
          </div>
          {skipDates.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skipDates.map((d) => (
                <span key={d} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-surface-2 ps-3 pe-1.5 text-xs font-medium">
                  {formatDay(d, locale)}
                  <button
                    type="button"
                    aria-label={t.remove}
                    onClick={() => removeSkipDate(d)}
                    className="grid size-7 place-items-center rounded-full hover:bg-surface"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-muted">{t.unit}</span>
          <SegmentedControl
            label={t.unit}
            value={draft.unit}
            onChange={(unit) => update({ unit })}
            options={(["pages", "juz"] as const).map((value) => ({ value, label: t.units[value] }))}
          />
        </div>

        <fieldset className="flex flex-col gap-1">
          <legend className="text-sm font-semibold text-muted">{t.sessions}</legend>
          <p className="mb-1 text-xs text-muted">{t.sessionsHint}</p>
          {PRAYERS.map((prayer) => {
            const sessionIndex = draft.sessions.findIndex((item) => item.prayer === prayer);
            const session = sessionIndex >= 0 ? draft.sessions[sessionIndex] : undefined;
            const pages = sessionIndex >= 0 ? sessionPages[sessionIndex] : 0;
            return (
              <div key={prayer} className="flex min-h-11 flex-wrap items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!!session}
                    onChange={(event) => togglePrayer(prayer, event.target.checked)}
                    className="size-5 accent-(--color-accent)"
                  />
                  <span className="text-[15px]">{t.prayers[prayer]}</span>
                </label>
                {session && (
                  <div className="flex items-center gap-2">
                    {draft.sessions.length >= 2 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={t.fill(t.sessionFewer, { prayer: t.prayers[prayer] })}
                          disabled={pages <= 0}
                          onClick={() => changeSessionPages(sessionIndex, pages - 1)}
                          className="grid size-11 place-items-center rounded-full bg-surface-2 text-lg font-semibold disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="min-w-14 text-center text-sm tabular-nums text-muted">
                          {t.fill(t.sessionPages, { pages })}
                        </span>
                        <button
                          type="button"
                          aria-label={t.fill(t.sessionMore, { prayer: t.prayers[prayer] })}
                          disabled={pages >= daily}
                          onClick={() => changeSessionPages(sessionIndex, pages + 1)}
                          className="grid size-11 place-items-center rounded-full bg-surface-2 text-lg font-semibold disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                    )}
                    <input
                      type="time"
                      aria-label={`${t.prayers[prayer]} · ${t.reminderTime}`}
                      value={session.time ?? ""}
                      onChange={(event) =>
                        update({
                          sessions: draft.sessions.map((item) =>
                            item.prayer === prayer ? { ...item, time: event.target.value || null } : item,
                          ),
                        })
                      }
                      className="h-11 rounded-xl border border-line bg-surface px-2 tabular-nums"
                    />
                  </div>
                )}
              </div>
            );
          })}
          <p className="text-xs text-muted">{t.remindersNote}</p>
        </fieldset>

        <div className="flex gap-2">
          {!initial && (
            <Button variant="fill" onClick={() => setStep("target")}>
              {t.cancel}
            </Button>
          )}
          <Button variant="gradient" className="flex-1" onClick={() => onSave({ ...draft, updatedAt: Date.now() }, previousPages)}>
            {initial ? t.save : t.start}
          </Button>
        </div>
      </section>
    </div>
  );
}
