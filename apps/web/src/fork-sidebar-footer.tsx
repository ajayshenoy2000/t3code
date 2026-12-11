/*
 * Fork sidebar footer account chip (Ajay's fork). Sits left in the footer row, ahead
 * of the utility icons: a glass avatar button (opens Settings) plus the name from
 * fork-config. Rendered by a one-line stamp in SidebarChrome; styled by fork-theme.css.
 */

import { useNavigate } from "@tanstack/react-router";
import { CircleUserRoundIcon } from "lucide-react";

import { forkAccount } from "./fork-config";
import { SidebarMenuButton } from "./components/ui/sidebar";
import { SharedTooltipTrigger } from "./components/ui/shared-tooltip";
import { useMessages, msg } from "gt-react";

export function ForkSidebarFooterAccount() {
  const m = useMessages();
  const navigate = useNavigate();
  return (
    <div data-slot="fork-footer-account" className="flex min-w-0 flex-1 items-center gap-1.5">
      <SharedTooltipTrigger
        render={
          <SidebarMenuButton
            aria-label={m(msg("Account"))}
            className="shrink-0"
            size="icon"
            onClick={() => {
              void navigate({ to: "/settings" });
            }}
          >
            <CircleUserRoundIcon className="size-4.5" />
          </SidebarMenuButton>
        }
        label={m(msg("Account"))}
        side="top"
      />
      <span
        className="min-w-0 truncate text-xs font-medium text-foreground/80"
        style={{ userSelect: "none" }}
      >
        {forkAccount.name}
      </span>
    </div>
  );
}
