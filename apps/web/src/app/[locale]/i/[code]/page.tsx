import type { Metadata } from "next";
import { Suspense } from "react";

import { InviteLanding } from "@/components/invite/invite-landing";
import { AppShell } from "@/components/layout/app-shell";
import { layoutClasses } from "@/config/layout-classes";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const text = await getServerUiText();
  // One URL per reader: nothing for search engines to index.
  return { title: text.invite.pageTitle, description: text.invite.pageBody, robots: { index: false, follow: false } };
}

/**
 * The page an invite link opens: `/i/{code}` (and `/{locale}/i/{code}`).
 * The shell is the same for every code; the code is read below the Suspense
 * boundary and everything personal (inviter's name, click count, store
 * order) happens in the browser. iOS and Android open this path in the app
 * once Universal Links / App Links are set up for `/i/*`.
 */
export default function InvitePage({ params }: PageProps<"/[locale]/i/[code]">) {
  const code = params.then((value) => value.code);

  return (
    <AppShell current={null}>
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-6 py-10")}>
        <Suspense fallback={<div aria-hidden="true" className="h-80 animate-pulse rounded-2xl bg-surface" />}>
          <InviteLanding code={code} />
        </Suspense>
      </main>
    </AppShell>
  );
}
