"use client";

import { BookOpen, BookText, Cpu, Headphones } from "lucide-react";

import { useLanguage } from "@/components/providers/language-provider";
import { ListGroup } from "@/components/ui/list-group";
import { pronunciationConfig } from "@/config/pronunciation";
import { useUiText } from "@/i18n/ui-text/client";

import { STORAGE_LINE_CLASS, StorageRow } from "./storage-row";

const iconClass = "size-5";

/**
 * "Offline & storage" before its code and counts arrive: the same group, rows
 * and titles with "…" for each status. Without it the whole group appeared
 * after load and pushed Account and App down (CLS 0.25 on /settings).
 * Kept apart from offline-settings.tsx so it ships with the page, not with
 * that lazily loaded code.
 */
export function OfflineSettingsSkeleton() {
  const t = useUiText().downloads;
  const { currentLanguage } = useLanguage();

  return (
    <>
      <ListGroup title={t.title}>
        <StorageRow
          icon={<BookOpen aria-hidden="true" className={iconClass} />}
          title={t.quran(currentLanguage.nameNative)}
          status={
            <>
              …<span className="block">{t.quranBody}</span>
            </>
          }
        />
        <StorageRow icon={<BookText aria-hidden="true" className={iconClass} />} title={t.tafseer} status="…" />
        <StorageRow icon={<Headphones aria-hidden="true" className={iconClass} />} title={t.audio} status="…" />
        {pronunciationConfig.quranLabKey && (
          <StorageRow icon={<Cpu aria-hidden="true" className={iconClass} />} title={t.model} status="…" />
        )}
      </ListGroup>
      <p aria-hidden="true" className={STORAGE_LINE_CLASS}>
        &nbsp;
      </p>
    </>
  );
}
