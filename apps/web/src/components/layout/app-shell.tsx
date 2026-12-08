import type { ReactNode } from "react";

import type { AppTab } from "@/config/site-navigation";
import { cn } from "@/lib/utils";

import { SideNav, TabBar } from "./app-navigation";
import { SiteFooter } from "./site-footer";

interface AppShellProps {
  current: AppTab | null;
  children: ReactNode;
  /** The reader brings its own surah list, so it gets the narrow icon rail and no footer. */
  variant?: "page" | "reader";
  /** Home: no top padding and no sidebar; its own navbar sits on the hero. */
  flush?: boolean;
  /** False inside a surah (an ayah and its tafseer): reading screens end with the text, not the site footer. */
  footer?: boolean;
}

const NO_FOOTER_TABS = new Set<AppTab>(["learn", "dashboard", "saved", "settings"]);

/**
 * The app frame from the design: a bottom tab bar on phones, a left sidebar
 * from tablet up. Server component; only the nav itself is client code.
 */
export function AppShell({ current, children, variant = "page", flush = false, footer }: AppShellProps) {
  const isReader = variant === "reader";
  const showFooter = footer ?? (!isReader && (!current || !NO_FOOTER_TABS.has(current)));

  return (
    <div className="flex min-h-dvh flex-1">
      {!flush && <SideNav current={current} rail={isReader} className="max-tablet:hidden" />}

      {/* Room for the fixed tab bar on phones. */}
      <div className="flex min-w-0 flex-1 flex-col pb-(--tab-bar-h)">
        <div className={cn("flex flex-1 flex-col", !isReader && !flush && "pt-6 tablet:pt-8")}>{children}</div>
        {showFooter && <SiteFooter />}
      </div>

      <TabBar current={current} className="tablet:hidden" />
    </div>
  );
}
