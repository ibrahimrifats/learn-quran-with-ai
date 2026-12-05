import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ListItemRow } from "@/components/ui/list-group";
import { cn } from "@/lib/utils";

/** One row of "Offline & storage": icon, title, a status line, and its buttons. */
export function StorageRow({
  icon,
  title,
  status,
  isWarning = false,
  children,
}: {
  icon: ReactNode;
  title: string;
  status: ReactNode;
  isWarning?: boolean;
  children?: ReactNode;
}) {
  return (
    <ListItemRow className="py-3">
      <span className="grid size-7 shrink-0 place-items-center self-start text-accent">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px]">{title}</span>
        <span aria-live="polite" className={cn("block text-[13px] leading-snug text-muted", isWarning && "text-bad")}>
          {status}
        </span>
      </span>
      {children && <span className="flex shrink-0 flex-wrap justify-end gap-1.5">{children}</span>}
    </ListItemRow>
  );
}

export function RowButton({
  onClick,
  isDestructive = false,
  disabled,
  children,
}: {
  onClick: () => void;
  isDestructive?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Button variant="fill" size="small" onClick={onClick} disabled={disabled} className={cn(isDestructive && "text-bad")}>
      {children}
    </Button>
  );
}

/** The "storage used" line under the group; the skeleton reserves its height. */
export const STORAGE_LINE_CLASS = "-mt-4 px-4 text-[13px] text-muted";

export const percentOf = (done: number, total: number) => (total > 0 ? Math.floor((done / total) * 100) : 0);
