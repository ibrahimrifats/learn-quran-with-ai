import { cacheLife } from "next/cache";

import { getUiText } from "@/i18n/ui-text";

export async function CopyrightYear() {
  "use cache";
  cacheLife("days");

  const text = getUiText();

  return <span>{text.footer.copyright(new Date().getFullYear())}</span>;
}
