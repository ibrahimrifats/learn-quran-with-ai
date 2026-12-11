"use client";

import { Check, Copy, Gift, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { useAccountActions } from "@/components/auth/account-actions";
import { useAuthUser } from "@/components/auth/use-auth-user";
import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { POINTS_PER_AYAH, POINTS_PER_JOIN } from "@/config/rewards";
import { routes } from "@/config/site-navigation";
import { SITE_URL } from "@/config/site-url";
import { clientServices } from "@/data/client-services";
import { useUiText } from "@/i18n/ui-text/client";
import { inviteUrl } from "@/lib/account/invite-code";
import { isBrowserSupabaseConfigured } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";
import type { RemoteDashboard } from "@/types/account";

import { InvitedFriends } from "./invited-friends";

type LoadState = { status: "loading" } | { status: "error" } | { status: "ready"; code: string; board: RemoteDashboard };

/**
 * Invite friends and points, on My dashboard. Guests see how it works and a
 * sign-in button; signed-in readers get their link, the link funnel and
 * their points. Read in the browser, so the page HTML stays the same for all.
 */
export function InviteCard() {
  const text = useUiText();
  const user = useAuthUser();
  const { handleLoginClick } = useAccountActions();

  if (!isBrowserSupabaseConfigured) return null;

  if (!user) {
    return (
      <section className={cn(layoutClasses.dashboard.card, "flex flex-col gap-3")}>
        <InviteHeading body={text.invite.signInBody(POINTS_PER_AYAH)} />
        <Button asChild variant="fill" className="self-start">
          <LocaleLink href={routes.login} onClick={handleLoginClick}>
            {text.nav.logIn}
          </LocaleLink>
        </Button>
      </section>
    );
  }

  // Keyed by account, so signing in as someone else starts from a clean state.
  return <SignedInInvite key={user.id} />;
}

function InviteHeading({ body }: { body: string }) {
  const text = useUiText();
  return (
    <div className="flex items-start gap-3">
      <Gift aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
      <div className="flex flex-col gap-1">
        <h2 className="text-[17px] font-semibold">{text.invite.cardTitle}</h2>
        <p className="text-[15px] text-muted">{body}</p>
      </div>
    </div>
  );
}

function SignedInInvite() {
  const text = useUiText();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    Promise.all([clientServices.invites.myCode(), clientServices.account.dashboard()])
      .then(([code, board]) => {
        if (!cancelled) setState({ status: "ready", code, board });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  };

  return (
    <section className={cn(layoutClasses.dashboard.card, "flex flex-col gap-4")}>
      <InviteHeading body={text.invite.cardBody(POINTS_PER_JOIN, POINTS_PER_AYAH)} />
      {state.status === "loading" && <div aria-hidden="true" className="h-40 animate-pulse rounded-xl bg-surface-2" />}
      {state.status === "error" && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] text-muted">{text.invite.loadError}</p>
          <Button variant="fill" size="compact" onClick={retry}>
            {text.invite.retry}
          </Button>
        </div>
      )}
      {state.status === "ready" && <InviteDetails code={state.code} board={state.board} />}
    </section>
  );
}

function InviteDetails({ code, board }: { code: string; board: RemoteDashboard }) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const number = new Intl.NumberFormat(locale);
  const url = inviteUrl(SITE_URL, code);

  const funnel = [
    { label: text.invite.clicks, value: board.invite.clicks },
    { label: text.invite.installs, value: board.invite.installs },
    { label: text.invite.joined, value: board.invite.joined },
    { label: text.invite.friendsAyat, value: board.invite.friendsAyat },
  ];

  return (
    <>
      <ShareLink url={url} />

      <div className="flex flex-col gap-1 rounded-xl bg-surface-2 p-4">
        <p className="text-sm text-muted">{text.invite.pointsTitle}</p>
        <p className="text-[28px] leading-tight font-bold tabular-nums">{text.invite.points(board.points.total)}</p>
        <p className="text-sm text-muted tabular-nums">
          {text.invite.ownPoints}: {number.format(board.points.own)} · {text.invite.invitePoints}: {number.format(board.points.invites)}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
        {funnel.map((item) => (
          <div key={item.label} className="flex flex-col gap-0.5">
            <dt className="order-2 text-sm text-muted">{item.label}</dt>
            <dd className="order-1 text-[20px] font-bold tabular-nums">{number.format(item.value)}</dd>
          </div>
        ))}
      </dl>

      <InvitedFriends hasFriends={board.invite.joined > 0} />

      <p className="text-sm text-muted">{text.invite.howPoints}</p>
    </>
  );
}

function ShareLink({ url }: { url: string }) {
  const text = useUiText();
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Clipboard blocked: the link stays visible and selectable.
    }
  };

  const share = () => {
    navigator.share({ title: text.invite.cardTitle, text: text.invite.shareText, url }).catch(() => undefined);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">{text.invite.yourLink}</p>
      <div className="flex flex-wrap items-center gap-2">
        <output dir="ltr" className="min-w-0 flex-1 truncate rounded-full bg-surface-2 px-4 py-2.5 text-[15px] select-all">
          {url}
        </output>
        <Button variant="fill" size="compact" onClick={copy} aria-live="polite">
          {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
          {copied ? text.invite.copied : text.invite.copy}
        </Button>
        {canShare && (
          <Button variant="tinted" size="compact" onClick={share}>
            <Share2 aria-hidden="true" className="size-4" />
            {text.invite.share}
          </Button>
        )}
      </div>
    </div>
  );
}
