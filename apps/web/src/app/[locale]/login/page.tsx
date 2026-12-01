import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginPanel } from "@/components/auth/login-panel";
import { NoorLogo } from "@/components/brand/noor-logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { layoutClasses } from "@/config/layout-classes";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const text = await getServerUiText();
  // A login page has nothing worth indexing.
  return { title: text.nav.logIn, robots: { index: false } };
}

export default async function LoginPage() {
  const text = await getServerUiText();

  return (
    <>
      <SiteHeader />

      <main className={cn(layoutClasses.pageContainer, "flex flex-1 justify-center pt-10 pb-20 tablet:pt-16")}>
        <section className={cn("glass rounded-[28px] p-6 tablet:p-8", layoutClasses.auth.card)}>
          <NoorLogo />

          <h1 className="mt-6 font-heading text-[26px] leading-tight font-bold tracking-[-0.02em]">
            {text.auth.title}
          </h1>

          <p className="mt-2 mb-6 text-[15px] leading-relaxed text-muted">{text.auth.subtitle}</p>

          {/* Fixed height fallback: the button area never jumps when it streams in (no CLS). */}
          <Suspense fallback={<div className="h-12" />}>
            <LoginPanel />
          </Suspense>

          <p className="mt-6 text-sm leading-relaxed text-muted">{text.auth.privacy}</p>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
