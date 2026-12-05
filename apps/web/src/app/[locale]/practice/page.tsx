import { EyeOff, ListOrdered, Mic, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { ListGroup, ListLinkRow } from "@/components/ui/list-group";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({ locale, path: routes.practice, title: text.tabs.practice, description: text.practice.subtitle, image: "practice" });
}

function RowLabel({ title, body }: { title: string; body: string }) {
  return (
    <>
      <span className="block">{title}</span>
      <span className="block text-sm text-muted">{body}</span>
    </>
  );
}

/**
 * Practice hub: the two AI modes of the reader, one tap away. Al-Fatihah is
 * the quick start (short, and every reader knows it); "Choose a surah" opens
 * the full list. The modes themselves live in the reader (?mode=…).
 */
export default async function PracticePage() {
  const text = await getServerUiText();
  const surahs = await services.surahs.list(await getLocale());
  const first = surahs[0];

  return (
    <AppShell current={null}>
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-6 pb-10")}>
        <PageHeader title={text.tabs.practice} subtitle={text.practice.subtitle} />

        {first && (
          <Button asChild variant="gradient" className="h-12 text-[16px]">
            <LocaleLink href={routes.surahWithAi(first.slug)}>
              <Mic aria-hidden="true" className="size-5" />
              {text.practice.quickStart(first.nameTransliterated)}
            </LocaleLink>
          </Button>
        )}

        {first && (
          <ListGroup title={text.practice.modesTitle}>
            <ListLinkRow
              href={routes.surahWithAi(first.slug)}
              icon={<Mic aria-hidden="true" className="size-5" />}
              label={<RowLabel title={text.surahs.readWithAi} body={text.practice.readWithAiBody} />}
            />
            <ListLinkRow
              href={routes.surahMemorize(first.slug)}
              icon={<EyeOff aria-hidden="true" className="size-5" />}
              label={<RowLabel title={text.practice.memorizeTitle} body={text.practice.memorizeBody} />}
            />
            <ListLinkRow
              href={routes.surahList}
              icon={<ListOrdered aria-hidden="true" className="size-5" />}
              label={text.practice.chooseSurah}
            />
          </ListGroup>
        )}

        <p className="flex items-start gap-2 px-4 text-sm text-muted">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {text.practice.privacyNote}
        </p>
      </main>
    </AppShell>
  );
}
