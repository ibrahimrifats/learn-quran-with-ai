"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { CLARITY_MASK } from "@/config/analytics";
import { clientServices } from "@/data/client-services";
import { useUiText } from "@/i18n/ui-text/client";
import type { InvitedFriend } from "@/types/account";

const PAGE_SIZE = 50;

type ListState = { status: "closed" } | { status: "loading"; friends: InvitedFriend[] } | { status: "open"; friends: InvitedFriend[]; hasMore: boolean } | { status: "error"; friends: InvitedFriend[] };

/**
 * The friends a reader invited, loaded only when asked (most readers never
 * open it), 50 at a time, newest first. First names are masked in session
 * recordings like every other personal detail.
 */
export function InvitedFriends({ hasFriends }: { hasFriends: boolean }) {
  const text = useUiText();
  const [state, setState] = useState<ListState>({ status: "closed" });

  if (!hasFriends) return <p className="text-[15px] text-muted">{text.invite.noFriends}</p>;

  const friends = state.status === "closed" ? [] : state.friends;

  const load = async () => {
    const before = friends.at(-1)?.joinedAt ?? null;
    setState({ status: "loading", friends });
    try {
      const page = await clientServices.invites.friends(before);
      setState({ status: "open", friends: [...friends, ...page], hasMore: page.length === PAGE_SIZE });
    } catch {
      setState({ status: "error", friends });
    }
  };

  if (state.status === "closed") {
    return (
      <Button variant="fill" size="compact" className="self-start" onClick={load}>
        {text.invite.showFriends}
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[15px] font-semibold">{text.invite.friendsTitle}</h3>
      <ul className="flex flex-col divide-y divide-line rounded-xl bg-surface-2">
        {friends.map((friend, index) => (
          <li key={`${friend.joinedAt}-${index}`} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0 truncate font-medium" {...CLARITY_MASK}>
              {friend.firstName ?? text.invite.friendAnonymous}
            </span>
            <span className="shrink-0 text-sm text-muted tabular-nums">
              {text.invite.friendAyat(friend.ayat)} · {text.invite.points(friend.points)}
            </span>
          </li>
        ))}
      </ul>
      {state.status === "error" && <p className="text-sm text-muted">{text.invite.loadError}</p>}
      {(state.status === "error" || (state.status === "open" && state.hasMore)) && (
        <Button variant="fill" size="compact" className="self-start" onClick={load}>
          {state.status === "error" ? text.invite.retry : text.invite.loadMore}
        </Button>
      )}
      {state.status === "loading" && <div aria-hidden="true" className="h-10 animate-pulse rounded-xl bg-surface-2" />}
    </div>
  );
}
