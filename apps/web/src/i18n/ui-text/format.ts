/**
 * Tiny message formatter, so translations stay plain JSON that anyone (and
 * tools like Weblate or Crowdin) can edit, with no library needed.
 *
 *   "Show {count} more surahs"        {placeholder} is replaced by a value
 *   { "one": "…", "other": "…" }      plural forms, picked by Intl.PluralRules
 */

export type Values = Record<string, string | number>;

/** CLDR plural categories. Arabic uses all six; English uses one/other. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const PLACEHOLDER = /\{(\w+)\}/g;

export function format(template: string, values: Values = {}) {
  // An unknown placeholder stays visible ("{name}") instead of becoming
  // "undefined", so a translation typo is easy to spot on the page.
  return template.replace(PLACEHOLDER, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

// Intl.PluralRules is costly to create; one per locale is enough.
const pluralRulesByLocale = new Map<string, Intl.PluralRules>();

function getPluralRules(locale: string) {
  let rules = pluralRulesByLocale.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(locale);
    pluralRulesByLocale.set(locale, rules);
  }
  return rules;
}

export function formatPlural(locale: string, forms: PluralForms, count: number, values: Values = {}) {
  // Missing categories fall back to "other", which every language must have.
  const template = forms[getPluralRules(locale).select(count)] ?? forms.other;
  return format(template, { count, ...values });
}
