import type { Metadata } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { layoutClasses } from "@/config/layout-classes";
import { CONTACT_EMAIL, ISSUES_URL, PRIVACY_POLICY_UPDATED } from "@/config/project";
import { routes } from "@/config/site-navigation";
import { DEFAULT_LOCALE } from "@/lib/locale-path";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

const PAGE_TITLE = "Privacy Policy (iOS, Android & Web)";
const PAGE_DESCRIPTION =
  "Official Privacy Policy for Noor (Learn Quran with AI) on Apple App Store, Google Play Store, and the web — covering data collection, on-device AI audio, permissions, third-party services, and account deletion.";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    locale: DEFAULT_LOCALE,
    locales: [DEFAULT_LOCALE],
    path: routes.privacyPolicy,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    index: true,
  });
}

const DATA_SUMMARY_ROWS = [
  {
    category: "Account info (optional)",
    examples: "Name, email address, profile photo (via Sign in with Apple or Google); optional greeting & country.",
    purpose: "Account creation, cross-device sync, regional translation support.",
    linked: "Yes (only if signed in)",
  },
  {
    category: "Reading progress & plans (optional)",
    examples: "Daily reading minutes, ayat read count, streaks, Ramadan plan summary, invite referrals & points.",
    purpose: "Syncing your dashboard and plans across web, iOS, and Android.",
    linked: "Yes (only if signed in)",
  },
  {
    category: "Voice / Microphone audio",
    examples: "Live Quran recitation during Practice / Read with AI.",
    purpose: "On-device recitation recognition (TajweedFormer). Never uploaded to Noor servers.",
    linked: "No (stays on device)",
  },
  {
    category: "Feedback & support",
    examples: "Star rating, message, optional reply email, optional device/app diagnostics.",
    purpose: "Fixing bugs, verifying translation reports, and replying to you.",
    linked: "Only if submitted",
  },
  {
    category: "Anonymous analytics (opt-out available)",
    examples: "Screen views, surahs opened, reading mode, app version, OS, device model, approximate country, random app-instance ID.",
    purpose: "Understanding feature usage and improving Noor. Never used for ads or cross-app tracking.",
    linked: "No",
  },
  {
    category: "Crash & error diagnostics",
    examples: "Technical stack traces via Sentry (scrubbed of name, email, IP, cookies, and typed text).",
    purpose: "Detecting and fixing crashes and errors.",
    linked: "No",
  },
] as const;

const THIRD_PARTY_SERVICES = [
  {
    name: "Supabase",
    role: "Database and authentication hosting for optional user accounts and synced progress (protected by Row Level Security).",
    url: "https://supabase.com/privacy",
  },
  {
    name: "Apple (Sign in with Apple)",
    role: "Optional authentication on iOS and web. Supports Hide My Email.",
    url: "https://www.apple.com/legal/privacy/",
  },
  {
    name: "Google (Google Sign-In & Firebase Analytics)",
    role: "Optional authentication and optional anonymous app usage analytics on iOS and Android (ad personalisation & Google Signals disabled).",
    url: "https://policies.google.com/privacy",
  },
  {
    name: "Quran Lab (TajweedFormer SDK)",
    role: "On-device AI recitation recognition engine downloaded to your device.",
    url: "https://quranlab.ai",
  },
  {
    name: "Sentry",
    role: "Privacy-scrubbed crash and error diagnostics (no personal data, cookies, or IP addresses).",
    url: "https://sentry.io/privacy/",
  },
  {
    name: "Microsoft Clarity (Web only)",
    role: "Aggregate usability insights on the web app (text inputs, profile info, and microphone are never recorded).",
    url: "https://privacy.microsoft.com",
  },
  {
    name: "EveryAyah.com",
    role: "Streaming Quran audio recitations.",
    url: "https://everyayah.com",
  },
  {
    name: "Stripe (Web donations only)",
    role: "Processes optional web donations. Noor never sees or stores payment card details.",
    url: "https://stripe.com/privacy",
  },
] as const;

/**
 * Comprehensive Privacy Policy page designed for Apple App Store Connect,
 * Google Play Console (Data Safety & Account Deletion URL), and web users.
 */
export default function PrivacyPolicyPage() {
  const updated = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${PRIVACY_POLICY_UPDATED}T00:00:00Z`),
  );

  return (
    <AppShell current={null}>
      <main className={cn(layoutClasses.appPage, "flex-1 pb-16")}>
        <article className="space-y-10">
          <header className="space-y-3">
            <h1 className={layoutClasses.largeTitle}>{PAGE_TITLE}</h1>
            <p className="text-sm font-medium text-muted">
              Effective &amp; Last Updated: {updated}
            </p>
            <p className="text-base leading-relaxed text-text">
              This Privacy Policy explains how <strong>Noor (Learn Quran with AI)</strong>, developed and operated by{" "}
              <strong>Ibrahim Rifat</strong> (<strong>learnquranwithai.org</strong>), collects, uses, stores, and
              protects information across our <strong>iOS app (Apple App Store)</strong>,{" "}
              <strong>Android app (Google Play Store)</strong>, and <strong>website</strong>.
            </p>
            <p className="text-base leading-relaxed text-muted">
              Noor is a free, open-source Quran application with <strong>no advertisements</strong>,{" "}
              <strong>no data selling</strong>, and <strong>no cross-app tracking</strong>. You can read the Quran,
              listen to audio, and practice recitation without creating an account.
            </p>
          </header>

          {/* 1. Data Collection Overview (Apple Privacy Nutrition & Google Play Data Safety) */}
          <section className="space-y-4">
            <h2 className="font-heading text-xl font-semibold text-text">1. Information We Collect</h2>
            <p className="text-base leading-relaxed text-muted">
              We collect only the minimum information required to provide the features you choose to use. The table
              below summarises every category of data handled by Noor:
            </p>
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="bg-surface-2 text-text">
                  <tr>
                    <th className="p-3 text-start font-semibold">Category</th>
                    <th className="p-3 text-start font-semibold">Data</th>
                    <th className="p-3 text-start font-semibold">Purpose</th>
                    <th className="p-3 text-start font-semibold">Linked to Identity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-surface text-muted">
                  {DATA_SUMMARY_ROWS.map((row) => (
                    <tr key={row.category}>
                      <td className="p-3 align-top font-semibold text-text">{row.category}</td>
                      <td className="p-3 align-top">{row.examples}</td>
                      <td className="p-3 align-top">{row.purpose}</td>
                      <td className="p-3 align-top whitespace-nowrap">{row.linked}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. Using Noor Without an Account */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">2. Using Noor Without an Account</h2>
            <p className="text-base leading-relaxed text-muted">
              No account is required to read the Quran, listen to recitations, or practice with AI. When used without
              signing in, your reading preferences (language, translation, Arabic script, font size, theme), bookmarks,
              recent searches, Continue Reading position, daily reading stats, Ramadan plan, and offline downloads are
              stored strictly on your device. Uninstalling the app or clearing browser storage removes this local data.
            </p>
          </section>

          {/* 3. Device Permissions (iOS & Android) */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">
              3. Device Permissions (iOS &amp; Android)
            </h2>
            <ul className="list-disc space-y-2.5 ps-5 text-base leading-relaxed text-muted">
              <li>
                <strong className="text-text">Microphone (optional):</strong> Requested only when you start AI
                recitation practice (Read with AI or Memorize). Your voice is analysed locally on your device using
                Quran Lab&apos;s TajweedFormer model. <strong>Noor never uploads your recitation audio</strong> to our
                servers. Temporary playback recordings inside a session are kept only in local memory and deleted when
                you reset or leave the session.
              </li>
              <li>
                <strong className="text-text">Notifications (optional):</strong> Requested only if you enable reading
                reminders (daily reminder, Verse of the Day, or night surah reminders). Reminders are scheduled locally
                by iOS or Android on your device — no push notification server tracks you.
              </li>
              <li>
                <strong className="text-text">Internet &amp; Local Storage:</strong> Used to fetch Quran text,
                translations, tafseer, recitation audio, and the on-device AI model (~55 MB) so the app works offline.
              </li>
            </ul>
            <p className="text-base leading-relaxed text-muted">
              Noor does <strong>not</strong> request access to your camera, contacts, photos library, precise GPS
              location, Bluetooth, or advertising identifier (IDFA / AAID).
            </p>
          </section>

          {/* 4. Sign-In, Sync & Referrals */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">
              4. Optional Accounts, Sync &amp; Invite Links
            </h2>
            <p className="text-base leading-relaxed text-muted">
              If you choose to sign in with <strong>Apple</strong> or <strong>Google</strong>, we receive your name,
              email address (or Apple&apos;s Hide My Email relay address), and profile photo (Google) to identify your
              account. You may optionally share your preferred greeting (brother/sister) and country to help us
              prioritise translations and reciters; both are optional.
            </p>
            <p className="text-base leading-relaxed text-muted">
              When signed in, Noor syncs your reading dashboard (daily minutes, ayat count, streaks, daily goal,
              points), onboarding preferences, and a compact summary of your Ramadan plan so you can restore them across
              devices. We also record your first sign-in date, last-seen timestamp (throttled to at most once every 5
              minutes), and active days (date only) to measure aggregate active users.
            </p>
            <p className="text-base leading-relaxed text-muted">
              In the apps you can get an invite code, or use a friend&apos;s, before you sign in. We then store only the
              code and a random ID for that app installation. When you sign in, they move to your account.
            </p>
            <p className="text-base leading-relaxed text-muted">
              If you share an invite link, we count link opens and (on Android) installs via the Play Install Referrer
              API without identifying visitors. If someone signs up through your link, they are informed beforehand that
              their first name and reading progress count toward shared reading points. People higher in an invite chain
              see only total counts for people further down, never names. Points have no monetary value and cannot be
              bought, sold, or exchanged.
            </p>
          </section>

          {/* 5. No Tracking & Analytics Opt-Out */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">
              5. Analytics, No Advertising &amp; No Tracking
            </h2>
            <p className="text-base leading-relaxed text-muted">
              Noor does <strong>not</strong> show ads, does <strong>not</strong> use ad networks, does{" "}
              <strong>not</strong> access Apple&apos;s IDFA or Google&apos;s Advertising ID, and does{" "}
              <strong>not</strong> track you across third-party apps or websites (App Tracking Transparency is not
              needed because no tracking occurs).
            </p>
            <p className="text-base leading-relaxed text-muted">
              To understand which screens and features are used, the iOS and Android apps send anonymous usage events to
              Google Analytics for Firebase (with Google Signals and ad personalisation disabled). These events never
              include your name, email, typed text, recitation audio, word-level results, or precise location. You can
              turn this off at any time in <strong>Settings / Profile → Share anonymous usage data</strong>.
            </p>
          </section>

          {/* 6. Third-Party Services */}
          <section className="space-y-4">
            <h2 className="font-heading text-xl font-semibold text-text">6. Third-Party Service Providers</h2>
            <p className="text-base leading-relaxed text-muted">
              We rely on a small number of vetted infrastructure providers to operate Noor. Each provider processes data
              only as needed for its function under its own privacy policy:
            </p>
            <ul className="space-y-2.5 text-base leading-relaxed text-muted">
              {THIRD_PARTY_SERVICES.map((service) => (
                <li key={service.name}>
                  <a
                    href={service.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent hover:underline"
                  >
                    {service.name}
                  </a>
                  : {service.role}
                </li>
              ))}
            </ul>
          </section>

          {/* 7. Data Security & Retention */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">7. Data Security &amp; Retention</h2>
            <p className="text-base leading-relaxed text-muted">
              All network traffic between Noor and our servers is encrypted in transit using{" "}
              <strong>HTTPS / TLS</strong>. Account data stored in Supabase is encrypted at rest and protected by{" "}
              <strong>Row Level Security (RLS)</strong> so each signed-in user can access only their own records.
            </p>
            <p className="text-base leading-relaxed text-muted">
              We retain account data only while your account remains active. Daily reading activity entries older than
              one year are automatically purged. Anonymous crash reports and aggregate analytics are retained according
              to standard provider retention windows (typically 30–90 days for diagnostics).
            </p>
          </section>

          {/* 8. Account & Data Deletion (Required by Apple Guideline 5.1.1(v) & Google Play) */}
          <section id="delete-account" className="scroll-mt-8 space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">
              8. Account &amp; Data Deletion
            </h2>
            <p className="text-base leading-relaxed text-muted">
              You have full control over your account and data and may delete them permanently at any time:
            </p>
            <ul className="list-disc space-y-2 ps-5 text-base leading-relaxed text-muted">
              <li>
                <strong className="text-text">In the app (iOS &amp; Android):</strong> Open{" "}
                <strong>Profile → Delete Account and Email</strong> to permanently delete your account immediately.
              </li>
              <li>
                <strong className="text-text">Only your history (iOS &amp; Android):</strong>{" "}
                <strong>Profile → Delete Profile</strong> erases your synced reading history, points, answers and Ramadan
                plan, and signs you out on every device. Your sign-in (email, name, photo), your invite code and the
                friends linked to it stay, so you can come back.
              </li>
              <li>
                <strong className="text-text">Via email (Web or if you uninstalled the app):</strong> Send a deletion
                request from your account email address to{" "}
                <a href={`mailto:${CONTACT_EMAIL}?subject=Account%20Deletion%20Request`} className="font-medium text-accent hover:underline">
                  {CONTACT_EMAIL}
                </a>{" "}
                with the subject <em>&quot;Account Deletion Request&quot;</em>. We process all verified requests within{" "}
                <strong>7 days</strong> (and no later than 30 days).
              </li>
            </ul>
            <p className="text-base leading-relaxed text-muted">
              <strong className="text-text">What is deleted:</strong> Your user account, profile (name, email, photo,
              optional gender and country), synced reading progress, streaks, points, Ramadan plan, invite code, and
              referral links are permanently erased from our database.
            </p>
            <p className="text-base leading-relaxed text-muted">
              <strong className="text-text">What is not affected or retained:</strong> Local-only data on your device is
              removed when you uninstall the app or clear site data. Previously collected anonymous, non-identifying
              aggregate statistics (which cannot be linked back to you) may remain in aggregate analytics.
            </p>
          </section>

          {/* 9. Children's Privacy */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">9. Children&apos;s Privacy</h2>
            <p className="text-base leading-relaxed text-muted">
              Noor can be used to read and listen to the Quran without an account. We do not knowingly collect personal
              information from children under 13 (or the minimum age of digital consent in their country, such as 16 in
              parts of the EEA) without verifiable parental consent. If you are a parent or guardian and believe your
              child has created an account or provided personal data, please email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-accent hover:underline">
                {CONTACT_EMAIL}
              </a>{" "}
              and we will promptly delete it.
            </p>
          </section>

          {/* 10. Your Privacy Rights (GDPR / UK GDPR / CCPA / CPRA) */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">10. Your Privacy Rights</h2>
            <p className="text-base leading-relaxed text-muted">
              Depending on where you live (including the EEA, UK, California, and other jurisdictions), you have the
              right to request access to the personal data we hold about you, request correction or export of your data,
              request deletion of your data, or withdraw consent for optional analytics. We do not sell or share
              personal information for cross-context behavioural advertising, and we will never discriminate against you
              for exercising your privacy rights.
            </p>
          </section>

          {/* 11. Changes & Contact */}
          <section className="space-y-3">
            <h2 className="font-heading text-xl font-semibold text-text">
              11. Changes to This Policy &amp; Contact Us
            </h2>
            <p className="text-base leading-relaxed text-muted">
              If we make material changes to this Privacy Policy, we will update this page and change the{" "}
              <em>Last Updated</em> date at the top.
            </p>
            <p className="text-base leading-relaxed text-muted">
              If you have any questions, privacy requests, or data deletion inquiries, contact the developer directly:
            </p>
            <ul className="space-y-1.5 text-base text-muted">
              <li>
                <strong className="text-text">App / Service:</strong> Noor — Learn Quran with AI (learnquranwithai.org)
              </li>
              <li>
                <strong className="text-text">Developer:</strong> Ibrahim Rifat
              </li>
              <li>
                <strong className="text-text">Email:</strong>{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-accent hover:underline">
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <strong className="text-text">Issue Tracker:</strong>{" "}
                <a
                  href={ISSUES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent hover:underline"
                >
                  GitHub Issues
                </a>
              </li>
            </ul>
          </section>
        </article>
      </main>
    </AppShell>
  );
}
