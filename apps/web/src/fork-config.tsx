/*
 * Fork-local visual config (Ajay's fork only, branch ajay/main). One place to retune
 * the identity surfaces upstream doesn't parameterize: the sidebar footer's account
 * chip and per-provider logo/color overrides. Upstream never imports this file —
 * only fork stamps do — so it can change freely without touching the merge surface.
 */

import type { SVGProps } from "react";

import type { Icon } from "./components/Icons";

/** Shown in the sidebar footer's account chip; empty string hides the name. */
export const forkAccount = {
  name: "Ajay Shenoy",
};

/**
 * Logo overrides: `match` (contains, case-insensitive) on the display name,
 * optional `driver` narrow; color falls back to currentColor. GLM runs through
 * the Claude driver, so an entry here swaps Claude's llama for the agent's mark.
 */
const forkProviderIcons: ReadonlyArray<{
  match: string;
  driver?: string;
  icon: Icon;
  color?: string | undefined;
}> = [{ match: "glm", icon: ZaiMark }];

/** Geometric Z mark for GLM/Z.ai — single-path, currentColor, holds at 16px. */
function ZaiMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden {...props}>
      <path d="M4.5 5.2h15v3.1l-9.4 10.5h9.4v3H4.5v-3.1L13.9 8.2H4.5V5.2Z" />
    </svg>
  );
}

/**
 * First override whose `match` is contained in the display name (and whose driver,
 * when given, equals the instance's). Null leaves the bundled logo alone.
 */
export function resolveForkProviderIcon(
  displayName: string,
  driverKind: string,
): { Icon: Icon; color?: string | undefined } | null {
  const name = displayName.trim().toLowerCase();
  if (!name) return null;
  for (const entry of forkProviderIcons) {
    if (entry.driver !== undefined && entry.driver !== driverKind) continue;
    if (name.includes(entry.match.toLowerCase())) {
      return { Icon: entry.icon, color: entry.color };
    }
  }
  return null;
}
