"use client";

import type { User } from "@supabase/supabase-js";

import { CLARITY_MASK } from "@/config/analytics";
import { cn } from "@/lib/utils";

import { avatarUrl, displayName } from "./account-actions";

/** The Google photo, or the name's first letter. Masked in session recordings (personal data). */
export function UserAvatar({ user, className }: { user: User; className?: string }) {
  const avatar = avatarUrl(user);

  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-surface-2", className)} {...CLARITY_MASK}>
      {avatar ? (
        // Google avatar: a tiny external image, so next/image adds nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt="" width={56} height={56} referrerPolicy="no-referrer" className="size-full object-cover" />
      ) : (
        <span className="text-[0.9em] font-semibold">{displayName(user).charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}
