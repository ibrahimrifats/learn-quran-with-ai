import { cacheLife } from "next/cache";

import { getServerUiText } from "@/i18n/ui-text/server";

export async function CopyrightYear() {
  "use cache";
  cacheLife("days");

  const text = await getServerUiText();

  return <span>{text.footer.copyright(new Date().getFullYear())}</span>;
}
