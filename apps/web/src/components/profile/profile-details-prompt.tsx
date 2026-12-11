"use client";

import { Check, Globe } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { useCurrentLocale } from "@/components/navigation/locale-link";
import { NativeSelect } from "@/components/ui/native-select";
import { PopupSheet } from "@/components/ui/popup-sheet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { getCountryOptions, type CountryCode } from "@/config/countries";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import {
  dismissProfilePrompt,
  fetchProfileDetails,
  saveProfileDetails,
  type Gender,
} from "@/lib/profile/profile-api";
import { loadBrowserSupabase } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

/** How we address the reader: Akhi (brother) or Ukhti (sister). "other" stays valid in the database for older rows. */
const OFFERED_GENDERS = ["male", "female"] as const satisfies readonly Gender[];
/** Once both answers are in, the card closes by itself after the "Saved" tick has been seen. */
const AUTO_CLOSE_MS = 1200;

type SaveState = "idle" | "saving" | "saved" | "failed";

/**
 * Asks signed-in users, once, how to address them and where they read from.
 *
 * No Save button: each answer is saved the moment it is chosen (like iOS
 * Settings), and saving marks the question as asked, so it does not come
 * back on another device. Floats over the page (position: fixed) so it
 * never pushes content and causes layout shift (CLS).
 */
export function ProfileDetailsPrompt() {
  const text = useUiText();
  const locale = useCurrentLocale();
  const user = useAuthUser();

  const [isOpen, setIsOpen] = useState(false);
  const [gender, setGender] = useState<Gender | "">("");
  const [countryCode, setCountryCode] = useState<CountryCode | "">("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [triedEmptyContinue, setTriedEmptyContinue] = useState(false);
  /** Numbers each save, so a slow earlier reply can't overwrite the status of a later one. */
  const saveRequestRef = useRef(0);

  // Built only when the card is open; 250 names sorted in the visitor's language.
  const countries = useMemo(() => (isOpen ? getCountryOptions(locale) : []), [isOpen, locale]);

  useEffect(() => {
    if (!user) return;

    let isCancelled = false;
    void loadBrowserSupabase().then(async (supabase) => {
      if (!supabase || isCancelled) return;
      const details = await fetchProfileDetails(supabase, user.id);
      if (!isCancelled && details && details.promptedAt === null) setIsOpen(true);
    });
    return () => {
      isCancelled = true;
    };
  }, [user]);

  const isComplete = gender !== "" && countryCode !== "";
  useEffect(() => {
    if (!isComplete || saveState !== "saved") return;
    const timer = window.setTimeout(() => setIsOpen(false), AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [isComplete, saveState]);

  if (!isOpen || !user) return null;

  const save = async (next: { gender: Gender | ""; countryCode: CountryCode | "" }) => {
    const request = ++saveRequestRef.current;
    setSaveState("saving");
    const supabase = await loadBrowserSupabase();
    const isSaved = supabase
      ? await saveProfileDetails(supabase, user.id, {
          gender: next.gender || null,
          countryCode: next.countryCode || null,
        }).catch(() => false)
      : false;
    if (request === saveRequestRef.current) setSaveState(isSaved ? "saved" : "failed");
  };

  const chooseGender = (value: Gender) => {
    setGender(value);
    void save({ gender: value, countryCode });
  };

  const chooseCountry = (value: CountryCode | "") => {
    setCountryCode(value);
    void save({ gender, countryCode: value });
  };

  // Something already saved: closing just closes. Nothing chosen: remember "not now".
  const close = () => {
    setIsOpen(false);
    if (gender || countryCode) return;
    void loadBrowserSupabase()
      .then((supabase) => supabase && dismissProfilePrompt(supabase, user.id))
      .catch(() => {});
  };

  const hasAnswer = gender !== "" || countryCode !== "";
  // Both answers are optional, but "Continue" with neither chosen is a mistake: mark both fields.
  const showRequired = triedEmptyContinue && !hasAnswer;
  const genderOptions = OFFERED_GENDERS.map((value) => ({ value, label: text.profile.genders[value] }));

  // Answers are already saved as they are chosen, so Continue only has to close.
  const continueOn = () => {
    if (!hasAnswer) {
      setTriedEmptyContinue(true);
      return;
    }
    setIsOpen(false);
  };

  return (
    <PopupSheet
      label={text.profile.dialogLabel}
      closeLabel={text.profile.close}
      onClose={close}
      heroSrc="/popups/profile-camel.webp"
      heroStyle="fade"
      className={layoutClasses.profilePrompt.card}
      footer={
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={continueOn}
            className="h-12 w-full rounded-2xl bg-accent text-[15px] font-semibold text-on-accent transition-transform active:scale-[0.98]"
          >
            {text.profile.continue}
          </button>
          <button
            type="button"
            onClick={close}
            className="h-10 w-full rounded-2xl text-sm font-semibold text-accent hover:bg-surface-2"
          >
            {text.profile.dismiss}
          </button>
        </div>
      }
    >
      <h2 className="font-heading text-xl font-semibold">{text.profile.title}</h2>
      <p className="mt-1.5 mb-5 text-sm leading-relaxed text-muted">{text.profile.body}</p>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{text.profile.gender}</span>
          <SegmentedControl
            label={text.profile.gender}
            options={genderOptions}
            value={gender}
            onChange={(value) => chooseGender(value as Gender)}
            stretch
            className={cn("[&>button]:h-10", showRequired && "ring-2 ring-bad")}
          />
        </div>

        <label className="flex flex-col gap-2 text-sm font-semibold">
          {text.profile.country}
          <NativeSelect
            value={countryCode}
            aria-invalid={showRequired || undefined}
            icon={<Globe className="size-[18px]" />}
            onChange={(event) => chooseCountry(event.target.value as CountryCode | "")}
          >
            <option value="">{text.profile.countryUnset}</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </NativeSelect>
          <span className="text-xs font-normal leading-snug text-muted">{text.profile.countryHint}</span>
        </label>

        {/* Said once per change by screen readers; the tick shows it in place. */}
        <p
          aria-live="polite"
          className={cn(
            "flex min-h-5 items-center gap-1.5 text-sm font-medium",
            showRequired || saveState === "failed" ? "text-bad" : "text-muted",
          )}
        >
          {saveState === "saved" && <Check aria-hidden="true" className="size-4 text-accent" strokeWidth={2.5} />}
          {showRequired
            ? text.profile.required
            : saveState === "saved"
              ? text.profile.saved
              : saveState === "failed"
                ? text.profile.saveFailed
                : ""}
        </p>
      </div>
    </PopupSheet>
  );
}
