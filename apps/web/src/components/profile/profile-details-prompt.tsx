"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { getCountryOptions, type CountryCode } from "@/config/countries";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import {
  GENDERS,
  dismissProfilePrompt,
  fetchProfileDetails,
  saveProfileDetails,
  type Gender,
} from "@/lib/profile/profile-api";
import { loadBrowserSupabase } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

/**
 * Asks signed-in users, once, for optional gender and country.
 *
 * Floats over the page (position: fixed) so it never pushes content and
 * causes layout shift (CLS). Answering or "Not now" both mark it as asked in
 * the database, so it does not come back on another device.
 */
export function ProfileDetailsPrompt() {
  const text = useUiText();
  const locale = useCurrentLocale();
  const user = useAuthUser();

  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [gender, setGender] = useState<Gender | "">("");
  const [countryCode, setCountryCode] = useState<CountryCode | "">("");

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

  if (!isOpen || !user) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = await loadBrowserSupabase();
    if (!supabase) return;
    setIsSaving(true);
    await saveProfileDetails(supabase, user.id, { gender: gender || null, countryCode: countryCode || null });
    setIsOpen(false);
  };

  const handleDismiss = () => {
    setIsOpen(false);
    void loadBrowserSupabase()
      .then((supabase) => supabase && dismissProfilePrompt(supabase, user.id))
      .catch(() => {});
  };

  return (
    <section
      role="dialog"
      aria-label={text.profile.dialogLabel}
      className={cn(
        "glass fixed inset-x-4 bottom-4 z-50 rounded-[20px] p-5 shadow-elevation tablet:inset-x-auto tablet:end-6 tablet:bottom-6",
        layoutClasses.profilePrompt.card,
      )}
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={text.profile.dismiss}
        className="absolute end-3 top-3 grid size-8 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-text"
      >
        <X aria-hidden="true" className="size-4" />
      </button>

      <h2 className="pe-8 font-heading text-lg font-semibold">{text.profile.title}</h2>
      <p className="mt-1 mb-4 text-sm leading-relaxed text-muted">{text.profile.body}</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {text.profile.gender}
          <NativeSelect value={gender} onChange={(event) => setGender(event.target.value as Gender | "")}>
            <option value="">{text.profile.genderUnset}</option>
            {GENDERS.map((value) => (
              <option key={value} value={value}>
                {text.profile.genders[value]}
              </option>
            ))}
          </NativeSelect>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {text.profile.country}
          <NativeSelect
            value={countryCode}
            onChange={(event) => setCountryCode(event.target.value as CountryCode | "")}
          >
            <option value="">{text.profile.countryUnset}</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </NativeSelect>
        </label>

        <div className="mt-1 flex gap-2">
          <Button type="submit" variant="gradient" disabled={isSaving} className="flex-1">
            {text.profile.save}
          </Button>
          <Button type="button" variant="quiet" onClick={handleDismiss}>
            {text.profile.dismiss}
          </Button>
        </div>
      </form>
    </section>
  );
}
