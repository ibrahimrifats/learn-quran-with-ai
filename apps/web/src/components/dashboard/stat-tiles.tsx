"use client";

import { CalendarDays, Clock, Flame, Trophy } from "lucide-react";
import type { ReactNode } from "react";

import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

export interface StatTile {
  id: string;
  icon: "streak" | "best" | "month" | "total";
  label: string;
  value: string;
}

const ICONS: Record<StatTile["icon"], ReactNode> = {
  streak: <Flame aria-hidden="true" className="size-5" />,
  best: <Trophy aria-hidden="true" className="size-5" />,
  month: <CalendarDays aria-hidden="true" className="size-5" />,
  total: <Clock aria-hidden="true" className="size-5" />,
};

/** Four headline numbers: two streaks and two totals. A <dl>, so screen readers pair each label with its value. */
export function StatTiles({ tiles }: { tiles: StatTile[] }) {
  return (
    <dl className={layoutClasses.dashboard.tiles}>
      {tiles.map((tile) => (
        <div key={tile.id} className={cn(layoutClasses.dashboard.card, "flex flex-col gap-1.5")}>
          <span className="text-accent">{ICONS[tile.icon]}</span>
          {/* Label first in the DOM (valid <dl>, read "Current streak: 4 days"); the value shows first. */}
          <dt className="order-2 text-sm text-muted">{tile.label}</dt>
          <dd className="order-1 text-[22px] leading-tight font-bold tabular-nums">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}
