import { NotFoundScreen } from "@/components/errors/not-found-screen";
import { getUiText } from "@/i18n/ui-text";

export default function SurahNotFound() {
  const text = getUiText();

  return <NotFoundScreen title={text.notFound.surahTitle} body={text.notFound.surahBody} showBrowseSurahs />;
}
