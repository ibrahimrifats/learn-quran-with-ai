"use client";

import { useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useUiText } from "@/i18n/ui-text/client";
import { ramadanDay, type PlanSnapshot } from "@/lib/ramadan/plan-math";
import { finishesAfterRamadan, type PlanOption } from "@/lib/ramadan/plan-options";
import type { RamadanPlan } from "@/lib/ramadan/plan-types";
import { formatDay } from "@/lib/ramadan/ramadan-calendar";
import { cn } from "@/lib/utils";

interface ChoiceSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  options: { id: string; label: string; hint: string; badge?: string }[];
  defaultId: string;
  onChoose: (id: string) => void;
  footer?: string;
  stats?: { value: string | number; label: string }[];
}

/** A short list of choices, each with its real numbers; one is chosen by default; "Not now" changes nothing. */
function ChoiceSheet({ open, onClose, title, description, options, defaultId, onChoose, footer, stats }: ChoiceSheetProps) {
  const t = useUiText().ramadan;
  const [chosen, setChosen] = useState(defaultId);

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent closeLabel={t.notNow}>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 pt-5 pb-6 pe-16">
          <div>
            <SheetTitle className="font-heading text-xl font-semibold">{title}</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-muted">{description}</SheetDescription>
          </div>
          {stats && (
            <dl className="grid grid-cols-3 gap-2">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-2xl bg-surface-2 p-3">
                  <dd className="text-2xl font-semibold tabular-nums">{stat.value}</dd>
                  <dt className="text-xs text-muted">{stat.label}</dt>
                </div>
              ))}
            </dl>
          )}
          <div role="radiogroup" className="flex flex-col gap-2">
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={chosen === option.id}
                onClick={() => setChosen(option.id)}
                className={cn("rounded-2xl border px-4 py-3 text-start", chosen === option.id ? "border-accent ring-1 ring-accent" : "border-line")}
              >
                <span className="flex items-center justify-between gap-2 font-semibold">
                  {option.label}
                  {option.badge && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-accent">{option.badge}</span>}
                </span>
                <span className="block text-sm text-muted">{option.hint}</span>
              </button>
            ))}
          </div>
          {footer && <p className="text-sm text-muted">{footer}</p>}
          <div className="flex gap-2">
            <Button variant="fill" onClick={onClose}>
              {t.notNow}
            </Button>
            <Button variant="gradient" className="flex-1" onClick={() => onChoose(chosen)}>
              {t.updatePlan}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface CatchUpSheetProps {
  open: boolean;
  plan: RamadanPlan;
  today: string;
  missed: number;
  options: PlanOption[];
  onClose: () => void;
  onApply: (plan: RamadanPlan) => void;
}

/** "Yesterday's reading is waiting" (design: mobile 8). Support, never shame: no red, no streak words. */
export function CatchUpSheet({ open, plan, today, missed, options, onClose, onApply }: CatchUpSheetProps) {
  const t = useUiText().ramadan;
  const locale = useCurrentLocale();
  const by = (id: string) => options.find((option) => option.id === id)!;
  const target = (snapshot: PlanSnapshot) => snapshot.today?.target ?? 0;
  const finish = (snapshot: PlanSnapshot) => (snapshot.finishDate ? formatDay(snapshot.finishDate, locale) : "—");

  return (
    <ChoiceSheet
      open={open}
      onClose={onClose}
      title={t.catchUpTitle}
      description={t.fill(t.catchUpBody, { pages: missed, day: ramadanDay(plan, today) - 1 })}
      defaultId="spread"
      options={[
        { id: "spread", label: t.spread, hint: t.fill(t.spreadHint, { pages: target(by("spread").snapshot) }) },
        { id: "session", label: t.addSession, hint: t.fill(t.addSessionHint, { pages: missed }) },
        { id: "move", label: t.moveFinish, hint: t.fill(t.moveFinishHint, { date: finish(by("move").snapshot) }) },
        { id: "skip", label: t.skip, hint: t.skipHint },
      ]}
      onChoose={(id) => onApply(by(id).plan)}
    />
  );
}

interface LastTenSheetProps {
  open: boolean;
  plan: RamadanPlan;
  today: string;
  snapshot: PlanSnapshot;
  options: PlanOption[];
  onClose: () => void;
  onApply: (plan: RamadanPlan) => void;
  onChangeTarget: () => void;
}

/** The last ten nights (design: mobile 7): each option shows its pages a day and finish date. */
export function LastTenSheet({ open, plan, today, snapshot, options, onClose, onApply, onChangeTarget }: LastTenSheetProps) {
  const t = useUiText().ramadan;
  const locale = useCurrentLocale();
  const day = ramadanDay(plan, today);
  const numbers = (option: PlanOption) => {
    const pages = option.snapshot.today?.target ?? 0;
    const date = option.snapshot.finishDate ? formatDay(option.snapshot.finishDate, locale) : "—";
    return finishesAfterRamadan(option.plan, option.snapshot.finishDate) ? t.fill(t.afterEid, { pages, date }) : t.fill(t.optionNumbers, { pages, date });
  };
  const by = (id: string) => options.find((option) => option.id === id)!;

  return (
    <ChoiceSheet
      open={open}
      onClose={onClose}
      title={t.lastTenTitle}
      description={`${t.fill(t.lastTenNight, { night: day, date: formatDay(today, locale) })}. ${t.lastTenBody}`}
      stats={[
        { value: snapshot.total - snapshot.read, label: t.pagesLeft },
        { value: Math.max(1, plan.days - day + 1), label: t.daysLeft },
        { value: snapshot.today?.target ?? 0, label: t.pagesADay },
      ]}
      defaultId="keep"
      options={[
        { id: "keep", label: t.keepPlan, hint: numbers(by("keep")), badge: t.recommended },
        { id: "by27", label: t.by27, hint: numbers(by("by27")) },
        { id: "lighter", label: t.lighter, hint: numbers(by("lighter")) },
        { id: "change", label: t.changeTarget, hint: t.changeTargetHint },
      ]}
      footer={t.everyPage}
      onChoose={(id) => (id === "change" ? onChangeTarget() : onApply(by(id).plan))}
    />
  );
}
