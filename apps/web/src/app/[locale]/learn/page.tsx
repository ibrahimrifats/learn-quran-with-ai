import { BookA, Languages, Music2, Network } from "lucide-react";
import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ListGroup, ListItemRow } from "@/components/ui/list-group";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({ locale, path: routes.learn, title: text.tabs.learn, description: text.learn.subtitle, image: "learn" });
}

const LESSON_ICONS = { letters: BookA, tajweed: Music2, vocabulary: Languages, grammar: Network } as const;

/**
 * Learn tab. The lessons are listed so the layout is final, but each is
 * "Coming soon": lesson content must come from verified teachers, never be
 * generated (INVARIANTS.md), so nothing is shown until it exists.
 */
export default async function LearnPage() {
  const text = await getServerUiText();
  const lessons = Object.entries(text.learn.lessons) as [keyof typeof LESSON_ICONS, { title: string; body: string }][];

  return (
    <AppShell current="learn">
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-6 pb-10")}>
        <PageHeader title={text.tabs.learn} subtitle={text.learn.subtitle} />

        <ListGroup title={text.learn.lessonsTitle}>
          {lessons.map(([id, lesson]) => {
            const Icon = LESSON_ICONS[id];
            return (
              <ListItemRow key={id} className="opacity-70">
                <Icon aria-hidden="true" className="size-5 shrink-0 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px]">{lesson.title}</span>
                  <span className="block text-sm text-muted">{lesson.body}</span>
                </span>
                <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">
                  {text.learn.comingSoon}
                </span>
              </ListItemRow>
            );
          })}
        </ListGroup>

        {/* Not a link until the course exists: shown greyed out, like the lessons above. */}
        <ListGroup>
          <ListItemRow className="opacity-70">
            <span className="min-w-0 flex-1 text-[16px]">{text.learn.arabicCourse}</span>
            <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">
              {text.learn.comingSoon}
            </span>
          </ListItemRow>
        </ListGroup>
      </main>
    </AppShell>
  );
}
