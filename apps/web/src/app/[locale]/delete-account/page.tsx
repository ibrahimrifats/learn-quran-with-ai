import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { ContentPage } from "@/components/content/content-page";
import { CONTACT_EMAIL } from "@/config/project";
import { routes } from "@/config/site-navigation";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    locale,
    path: routes.deleteAccount,
    title: "Delete Account & Data — Noor: Quran, Tafsir & Audio",
    description:
      "How to delete your Noor account and associated data for Noor: Quran, Tafsir & Audio (Android and learnquranwithai.org).",
  });
}

export default async function DeleteAccountPage() {
  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Noor Account & Data Deletion Request")}`;

  return (
    <ContentPage
      title="Delete Your Account & Data"
      subtitle="Noor: Quran, Tafsir & Audio (Android & learnquranwithai.org)"
    >
      <p className="text-lg leading-relaxed">
        You can delete your Noor account and all server-stored data associated with it at any time. Reading, listening,
        bookmarks, and on-device recitation practice do not require an account.
      </p>

      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold">How to request account deletion</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-base leading-relaxed text-muted">
          <li>
            Send an email from the Google account email address you used to sign in to{" "}
            <a href={mailtoHref} className="font-medium text-accent hover:underline">
              {CONTACT_EMAIL}
            </a>{" "}
            with the subject <strong>Noor Account &amp; Data Deletion Request</strong>.
          </li>
          <li>
            State whether you want to delete your <strong>entire account and all synced data</strong> or{" "}
            <strong>specific synced data only</strong> (such as your Ramadan reading plan).
          </li>
          <li>
            We verify ownership of the email address and permanently delete your account and associated server records
            within <strong>7 days</strong> (and no later than 30 days), then send a confirmation reply.
          </li>
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold">Data that is permanently deleted</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed text-muted">
          <li>Your authentication record (Google OAuth user ID, email address, and display name).</li>
          <li>Any cloud-synced progress or Ramadan planner data tied to your account.</li>
          <li>Any feedback messages you ask us to remove.</li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold">Data stored only on your device</h2>
        <p className="mt-3 text-base leading-relaxed text-muted">
          Bookmarks, local reading activity, downloaded surahs, translations, audio, app preferences, and on-device AI
          recitation audio never leave your device. To delete them immediately, clear the app&apos;s storage in Android
          Settings or uninstall <strong>Noor: Quran, Tafsir &amp; Audio</strong>.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold">Data retained for legal or billing compliance</h2>
        <p className="mt-3 text-base leading-relaxed text-muted">
          If you made an optional voluntary contribution through Google Play Billing, Google Play retains transaction
          receipts as required by financial and tax regulations. Noor does not store credit card or payment details.
        </p>
      </section>

      <p className="mt-12 text-base">
        <a href={mailtoHref} className="font-medium text-accent hover:underline">
          Request account &amp; data deletion ({CONTACT_EMAIL})
        </a>
      </p>
    </ContentPage>
  );
}
