import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

interface ContentPageProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * Shared frame for text pages (FAQ, privacy policy, later about/terms):
 * header, a readable column (~70 characters per line), footer.
 */
export function ContentPage({ title, subtitle, children }: ContentPageProps) {
  return (
    <>
      <SiteHeader />

      <main className={cn(layoutClasses.pageContainer, "flex-1 pt-8 pb-20 tablet:pt-12")}>
        <article className={cn("mx-auto", layoutClasses.content.column)}>
          <h1 className="font-heading text-[32px] leading-tight font-bold tracking-[-0.02em] tablet:text-[40px]">{title}</h1>
          {subtitle && <p className="mt-3 text-base leading-relaxed text-muted">{subtitle}</p>}

          <div className="mt-10">{children}</div>
        </article>
      </main>

      <SiteFooter />
    </>
  );
}
