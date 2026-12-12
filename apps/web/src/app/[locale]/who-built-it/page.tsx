import type { Metadata } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { layoutClasses } from "@/config/layout-classes";
import { CONTACT_EMAIL, CREATOR_X_URL, REPOSITORY_URL } from "@/config/project";
import { routes } from "@/config/site-navigation";
import { DEFAULT_LOCALE } from "@/lib/locale-path";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

const PAGE_TITLE = "Who Built It";
const PAGE_DESCRIPTION =
  "Learn about Ibrahim Rifat, the engineer behind Noor — a free, open-source Quran project publicly launched on December 5, 2026 as Sadaqah Jariyah.";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    locale: DEFAULT_LOCALE,
    locales: [DEFAULT_LOCALE],
    path: routes.whoBuiltIt,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    index: true,
  });
}

/**
 * English-only story page (/who-built-it), indexed by search engines so anyone
 * looking for who built Noor, why it is open-source, and how to reach the
 * engineer can find it directly.
 */
export default function WhoBuiltItPage() {
  return (
    <AppShell current={null}>
      <main className={cn(layoutClasses.appPage, "flex-1 pb-16")}>
        <article className="space-y-8">
          <header className="space-y-3">
            <h1 className={layoutClasses.largeTitle}>{PAGE_TITLE}</h1>
            <p className="text-lg leading-relaxed text-muted">
              A completely free, open-source Quran project built as Sadaqah Jariyah.
            </p>
          </header>

          <section className="space-y-4 text-base leading-relaxed text-text">
            <p>
              Noor is a completely free and{" "}
              <a
                href={REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                open-source
              </a>{" "}
              project that became publicly available on <strong>December 5, 2026</strong>. It is designed so anyone
              around the world can read and practice the Quran without ads or paywalls.
            </p>

            <p>
              It was created by <strong>Ibrahim Rifat</strong>, who was born in <strong>2002</strong> in{" "}
              <strong>Bangladesh</strong> into a Sunni Muslim family and holds a{" "}
              <strong>B.Sc. in Computer Science and Engineering (CSE)</strong>. Native <strong>iPhone (iOS)</strong>{" "}
              and <strong>Android</strong> apps are currently in development and will be launched soon.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">Why it is fully open-source</h2>
            <p className="text-base leading-relaxed text-muted">
              If I pass away, I want this project to keep running through others. If my app reaches 1 million users,
              and someone else takes this open-source code to build their own and reaches another 1 million users, that
              means more than 2 million people reading the Quran. That is Sadaqah Jariyah — an ongoing charity that
              keeps benefiting people long after we are gone.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">Why we accept donations</h2>
            <p className="text-base leading-relaxed text-muted">
              Keeping Noor actively updated and delivering a better service takes dedicated people working full-time on
              development, publishing, and sharing the app with more readers around the world. Donations help support
              that manpower while keeping Noor completely free for everyone.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">Contact the engineer</h2>
            <p className="text-base leading-relaxed text-muted">
              If you have feedback, ideas, or would like to connect, you can reach Ibrahim Rifat on X at{" "}
              <a
                href={CREATOR_X_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                x.com/RifuRifat1
              </a>{" "}
              or by email at{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </AppShell>
  );
}
