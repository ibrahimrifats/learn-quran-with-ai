import { createLocalJsonStore } from "@/lib/storage/local-json-store";
import type { InvitePlatform } from "@/types/account";

/**
 * Invite links: `{site}/i/{code}`, where the code is 8 characters from an
 * alphabet without look-alikes (no 0/o, 1/l/i). The same rule is a CHECK in
 * the database; this copy only gives fast, friendly answers in the UI.
 */
export const INVITE_CODE_PATTERN = /^[a-hj-km-np-z2-9]{8}$/;

/** Accepts a typed or pasted code, or a whole invite link. Null when it can't be a code. */
export function normalizeInviteCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const fromLink = /\/i\/([A-Za-z0-9]{8})(?:[/?#]|$)/.exec(trimmed)?.[1];
  const code = (fromLink ?? trimmed).toLowerCase();
  return INVITE_CODE_PATTERN.test(code) ? code : null;
}

export const invitePath = (code: string) => `/i/${code}`;

export function inviteUrl(siteUrl: string, code: string) {
  return `${siteUrl.replace(/\/+$/, "")}${invitePath(code)}`;
}

/** Which store button to put first. Only a hint from the user agent; every button stays available. */
export function detectPlatform(userAgent: string): InvitePlatform {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "web";
}

/**
 * Google Play passes `referrer` to the app on first launch (Play Install
 * Referrer API), so Android learns the code without the reader typing it.
 */
export function playStoreUrl(packageId: string, code: string | null) {
  const base = `https://play.google.com/store/apps/details?id=${encodeURIComponent(packageId)}`;
  return code ? `${base}&referrer=${encodeURIComponent(`code=${code}`)}` : base;
}

// --- The code a visitor arrived with, kept until they sign in on this browser ---

/** An invite counts only if the visitor signs up within 30 days of opening the link. */
export const PENDING_INVITE_MAX_AGE_MS = 30 * 24 * 60 * 60_000;

export interface PendingInvite {
  code: string;
  at: number;
}

function parsePending(raw: unknown): PendingInvite | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Partial<PendingInvite>;
  const code = normalizeInviteCode(typeof value.code === "string" ? value.code : null);
  if (!code || typeof value.at !== "number" || !Number.isFinite(value.at)) return null;
  return { code, at: value.at };
}

export const pendingInviteStore = createLocalJsonStore<PendingInvite | null>("noor.invite.v1", null, parsePending);

/** The code to claim, or null when there is none or it is too old. */
export function activePendingInvite(pending: PendingInvite | null, now: number): string | null {
  if (!pending) return null;
  const age = now - pending.at;
  return age >= 0 && age <= PENDING_INVITE_MAX_AGE_MS ? pending.code : null;
}
