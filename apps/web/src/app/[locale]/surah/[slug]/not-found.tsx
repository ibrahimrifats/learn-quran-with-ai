import { NotFoundScreen } from "@/components/errors/not-found-screen";
import { getServerUiText } from "@/i18n/ui-text/server";

export default async function SurahNotFound() {
  const text = await getServerUiText();

  return <NotFoundScreen title={text.notFound.surahTitle} body={text.notFound.surahBody} showBrowseSurahs />;
}
