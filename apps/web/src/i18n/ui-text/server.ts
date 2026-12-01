import "server-only";

import { locale as getLocale } from "next/root-params";
import { cache } from "react";

import { buildUiText } from "./build-ui-text";
import { loadMessages } from "./load-messages";

/**
 * Interface text for Server Components, in the language of the current URL:
 *
 *   const text = await getServerUiText();
 *
 * `cache` makes it run once per request, however many components call it.
 * Client Components use `useUiText()` from "./client" instead.
 */
export const getServerUiText = cache(async () => {
  const locale = await getLocale();
  const { messages } = await loadMessages(locale);
  return buildUiText(messages, locale);
});

export { loadMessages };
