"use client";

import { Check, Copy, Download, Globe } from "lucide-react";
import { use, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { APP_STORE_URL, PLAY_STORE_PACKAGE } from "@/config/app-stores";
import { CLARITY_MASK } from "@/config/analytics";
import { routes } from "@/config/site-navigation";
import { clientServices } from "@/data/client-services";
import { useUiText } from "@/i18n/ui-text/client";
import { detectPlatform, normalizeInviteCode, pendingInviteStore, playStoreUrl } from "@/lib/account/invite-code";
import type { InvitePlatform } from "@/types/account";

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** The user agent never changes during a visit: nothing to subscribe to. */
const noSubscription = () => () => undefined;
const clientPlatform = () => detectPlatform(navigator.userAgent);

/** A repeat visit within a day is not a new click. */
const CLICK_DEDUPE_MS = 24 * 60 * 60_000;

/**
 * What a visitor sees after tapping an invite link: who invited them, the
 * store buttons (their platform first) and the code to paste on iPhone.
 * Opening the page remembers the code in this browser, so signing in on the
 * web later links the new account to the inviter (AccountSyncStarter).
 */
export function InviteLanding({ code: codePromise }: { code: Promise<string> }) {
  const text = useUiText();
  const code = normalizeInviteCode(safeDecode(use(codePromise)));
  const platform = useSyncExternalStore(noSubscription, clientPlatform, () => "web" as const);
  const [inviter, setInviter] = useState<{ valid: boolean; name: string | null }>({ valid: true, name: null });

  useEffect(() => {
    if (!code) return;
    const detected = clientPlatform();
    const now = Date.now();
    const pending = pendingInviteStore.read();
    if (pending?.code !== code || now - pending.at > CLICK_DEDUPE_MS) {
      pendingInviteStore.write({ code, at: now });
      clientServices.invites.recordClick(code, detected).catch(() => undefined);
    }

    let cancelled = false;
    clientServices.invites
      .info(code)
      .then((info) => {
        if (!cancelled) setInviter({ valid: info.valid, name: info.inviterFirstName });
      })
      // Sign-in not configured or offline: show the generic invitation.
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (!code || !inviter.valid) {
    return (
      <section className="flex flex-col items-center gap-4 rounded-2xl bg-surface px-6 py-10 text-center">
        <h1 className="text-[22px] font-bold">{text.invite.pageTitle}</h1>
        <p className="text-[15px] text-muted">{text.invite.invalid}</p>
        <Button asChild variant="fill">
          <LocaleLink href={routes.home}>{text.invite.openWeb}</LocaleLink>
        </Button>
      </section>
    );
  }

  return (
    <section className="flex flex-col items-center gap-5 rounded-2xl bg-surface px-6 py-10 text-center">
      <h1 className="text-[24px] leading-tight font-bold" {...CLARITY_MASK}>
        {inviter.name ? text.invite.pageTitleNamed(inviter.name) : text.invite.pageTitle}
      </h1>
      <p className="max-w-prose text-[15px] text-muted">{text.invite.pageBody}</p>
      <StoreButtons code={code} platform={platform} />
      <InviteCodeBox code={code} />
      <p className="max-w-prose text-sm text-muted" {...CLARITY_MASK}>
        {inviter.name ? text.invite.consentNamed(inviter.name) : text.invite.consent}
      </p>
    </section>
  );
}

function StoreButtons({ code, platform }: { code: string; platform: InvitePlatform }) {
  const text = useUiText();

  const buttons = [
    APP_STORE_URL && {
      id: "ios" as const,
      node: (
        <Button key="ios" asChild variant={platform === "ios" ? "gradient" : "fill"} size="large">
          <a href={APP_STORE_URL} rel="noopener">
            <Download aria-hidden="true" className="size-5" />
            {text.invite.appStore}
          </a>
        </Button>
      ),
    },
    PLAY_STORE_PACKAGE && {
      id: "android" as const,
      node: (
        <Button key="android" asChild variant={platform === "android" ? "gradient" : "fill"} size="large">
          <a href={playStoreUrl(PLAY_STORE_PACKAGE, code)} rel="noopener">
            <Download aria-hidden="true" className="size-5" />
            {text.invite.playStore}
          </a>
        </Button>
      ),
    },
    {
      id: "web" as const,
      node: (
        <Button key="web" asChild variant={platform === "web" ? "gradient" : "fill"} size="large">
          <LocaleLink href={routes.home}>
            <Globe aria-hidden="true" className="size-5" />
            {text.invite.openWeb}
          </LocaleLink>
        </Button>
      ),
    },
  ].filter((button) => Boolean(button)) as { id: InvitePlatform; node: ReactNode }[];

  // The visitor's own platform first; the others stay available.
  const ordered = [...buttons.filter((b) => b.id === platform), ...buttons.filter((b) => b.id !== platform)];

  return <div className="flex w-full max-w-sm flex-col gap-2.5">{ordered.map((button) => button.node)}</div>;
}

function InviteCodeBox({ code }: { code: string }) {
  const text = useUiText();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Clipboard blocked: the code stays visible and selectable.
    }
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2 rounded-xl bg-surface-2 p-4">
      <p className="text-sm text-muted">{text.invite.codeLabel}</p>
      <p dir="ltr" className="font-mono text-[26px] font-bold tracking-[0.2em] uppercase select-all">
        {code}
      </p>
      <Button variant="fill" size="compact" onClick={copy} aria-live="polite">
        {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
        {copied ? text.invite.codeCopied : text.invite.copyCode}
      </Button>
      <p className="text-sm text-muted">{text.invite.codeHint}</p>
    </div>
  );
}
