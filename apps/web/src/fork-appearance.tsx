/*
 * Fork skin controls (Ajay's fork only, branch ajay/main): a "Fork skin" section in
 * Settings → Appearance for roundness, canvas ink, glow intensity, and the wordmark.
 * State lives in localStorage and is applied as CSS variables on <html>; fork-theme.css
 * consumes them with shipped-look fallbacks, so upstream contracts stay untouched.
 */

import { useSyncExternalStore } from "react";
import { useGT } from "gt-react";

import { Input } from "./components/ui/input";
import { Toggle, ToggleGroup } from "./components/ui/toggle-group";
import {
  SettingResetButton,
  SettingsRow,
  SettingsSection,
} from "./components/settings/settingsLayout";

const STORAGE_KEY = "t3code:fork-skin:v1";

type Roundness = "subtle" | "round" | "extra";
type Corners = "squircle" | "plain";
type Ink = "blueprint" | "graphite" | "violet" | "ember";
type Glow = "soft" | "balanced" | "bold";

interface ForkSkin {
  roundness: Roundness;
  corners: Corners;
  ink: Ink;
  glow: Glow;
  wordmark: string;
}

const DEFAULT_SKIN: ForkSkin = {
  roundness: "round",
  corners: "squircle",
  ink: "blueprint",
  glow: "balanced",
  wordmark: "",
};

/* Apple-scale radii: the continuous corner-shape only reads once the radius gives it room. */
const ROUNDNESS_VARS: Record<Roundness, [string, string]> = {
  subtle: ["0.5rem", "0.5rem"],
  round: ["1rem", "0.75rem"],
  extra: ["1.25rem", "0.875rem"],
};

const GLOW_SCALE: Record<Glow, string> = { soft: "0.55", balanced: "1", bold: "1.5" };

/* Hue and chroma multiplier for the dark canvas ink; fork-theme.css consumes both. */
const INK_VARS: Record<Ink, [string, string]> = {
  blueprint: ["255", "1"],
  graphite: ["255", "0.12"],
  violet: ["300", "1.35"],
  ember: ["45", "1.15"],
};

const ROUNDNESS_SWATCH: Record<Roundness, string> = {
  subtle: "4px",
  round: "10px",
  extra: "14px",
};

const INK_SWATCH: Record<Ink, string> = {
  blueprint: "oklch(0.28 0.03 255)",
  graphite: "oklch(0.28 0.004 255)",
  violet: "oklch(0.3 0.04 300)",
  ember: "oklch(0.3 0.035 45)",
};

function readSkin(): ForkSkin {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SKIN;
    const parsed = JSON.parse(raw) as Partial<ForkSkin>;
    return {
      roundness:
        parsed.roundness && parsed.roundness in ROUNDNESS_VARS
          ? parsed.roundness
          : DEFAULT_SKIN.roundness,
      corners:
        parsed.corners === "squircle" || parsed.corners === "plain"
          ? parsed.corners
          : DEFAULT_SKIN.corners,
      ink: parsed.ink && parsed.ink in INK_VARS ? parsed.ink : DEFAULT_SKIN.ink,
      glow: parsed.glow && parsed.glow in GLOW_SCALE ? parsed.glow : DEFAULT_SKIN.glow,
      wordmark: typeof parsed.wordmark === "string" ? parsed.wordmark : "",
    };
  } catch {
    return DEFAULT_SKIN;
  }
}

function applySkin(skin: ForkSkin) {
  const root = document.documentElement.style;
  const [radius, controlRadius] = ROUNDNESS_VARS[skin.roundness];
  root.setProperty("--fork-radius", radius);
  root.setProperty("--fork-control-radius", controlRadius);
  root.setProperty("--fork-glow-scale", GLOW_SCALE[skin.glow]);
  const [hue, chroma] = INK_VARS[skin.ink];
  root.setProperty("--fork-ink-h", hue);
  root.setProperty("--fork-ink-c", chroma);
  // Plain corners drop the global squircle shape (fork-theme.css gates on this attribute).
  if (skin.corners === "plain") document.documentElement.dataset.forkCorners = "plain";
  else delete document.documentElement.dataset.forkCorners;
}

let current: ForkSkin = DEFAULT_SKIN;
const listeners = new Set<() => void>();

function commit(skin: ForkSkin) {
  current = skin;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(skin));
  } catch {
    // Private mode or a full quota: keep the in-memory skin for this session.
  }
  applySkin(skin);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Apply the stored skin once at import: the wordmark stamp mounts with the sidebar,
// long before anyone visits Settings.
current = readSkin();
if (typeof document !== "undefined") applySkin(current);
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) commit(readSkin());
  });
}

function getSnapshot(): ForkSkin {
  return current;
}

export function useForkSkin(): ForkSkin {
  return useSyncExternalStore(subscribe, getSnapshot);
}

const WORDMARK_LIMIT = 24;

export function ForkSkinSettingsSection() {
  const gt = useGT();
  const skin = useForkSkin();
  return (
    <SettingsSection id="fork-skin" title={gt`Fork skin`}>
      <SettingsRow
        title={gt`Roundness`}
        description={gt`How round corners are across the whole app.`}
        resetAction={
          skin.roundness !== DEFAULT_SKIN.roundness ? (
            <SettingResetButton
              ariaLabel={gt`Reset roundness to default`}
              onClick={() => commit({ ...current, roundness: DEFAULT_SKIN.roundness })}
            />
          ) : null
        }
        control={
          <ToggleGroup
            aria-label={gt`Roundness`}
            variant="segmented"
            value={[skin.roundness]}
            onValueChange={(next) => {
              const roundness = next[next.length - 1];
              if (typeof roundness === "string" && roundness in ROUNDNESS_VARS)
                commit({ ...current, roundness: roundness as Roundness });
            }}
          >
            {(["subtle", "round", "extra"] as const).map((level) => (
              <Toggle key={level} value={level}>
                <span
                  aria-hidden
                  className="me-1.5 inline-block size-2.5 border border-current/60"
                  style={{ borderRadius: ROUNDNESS_SWATCH[level] }}
                />
                {level === "subtle" ? gt`Subtle` : level === "round" ? gt`Round` : gt`Extra`}
              </Toggle>
            ))}
          </ToggleGroup>
        }
      />
      <SettingsRow
        title={gt`Corner shape`}
        description={gt`Continuous Apple-style squircles, or plain rounded rectangles like Codex.`}
        resetAction={
          skin.corners !== DEFAULT_SKIN.corners ? (
            <SettingResetButton
              ariaLabel={gt`Reset corner shape to squircle`}
              onClick={() => commit({ ...current, corners: DEFAULT_SKIN.corners })}
            />
          ) : null
        }
        control={
          <ToggleGroup
            aria-label={gt`Corner shape`}
            variant="segmented"
            value={[skin.corners]}
            onValueChange={(next) => {
              const corners = next[next.length - 1];
              if (corners === "squircle" || corners === "plain") commit({ ...current, corners });
            }}
          >
            {(["squircle", "plain"] as const).map((mode) => (
              <Toggle key={mode} value={mode}>
                <span
                  aria-hidden
                  className="me-1.5 inline-block size-2.5 border border-current/60"
                  style={{ borderRadius: mode === "squircle" ? "5px" : "2px" }}
                />
                {mode === "squircle" ? gt`Apple squircle` : gt`Rounded`}
              </Toggle>
            ))}
          </ToggleGroup>
        }
      />
      <SettingsRow
        title={gt`Canvas ink`}
        description={gt`The tint of the dark sidebar canvas. Light theme keeps its stock paper.`}
        resetAction={
          skin.ink !== DEFAULT_SKIN.ink ? (
            <SettingResetButton
              ariaLabel={gt`Reset canvas ink to default`}
              onClick={() => commit({ ...current, ink: DEFAULT_SKIN.ink })}
            />
          ) : null
        }
        control={
          <ToggleGroup
            aria-label={gt`Canvas ink`}
            variant="segmented"
            value={[skin.ink]}
            onValueChange={(next) => {
              const ink = next[next.length - 1];
              if (typeof ink === "string" && ink in INK_VARS)
                commit({ ...current, ink: ink as Ink });
            }}
          >
            {(["blueprint", "graphite", "violet", "ember"] as const).map((ink) => (
              <Toggle key={ink} value={ink}>
                <span
                  aria-hidden
                  className="me-1.5 inline-block size-2.5 rounded-full"
                  style={{ background: INK_SWATCH[ink] }}
                />
                {ink === "blueprint"
                  ? gt`Blueprint`
                  : ink === "graphite"
                    ? gt`Graphite`
                    : ink === "violet"
                      ? gt`Violet`
                      : gt`Ember`}
              </Toggle>
            ))}
          </ToggleGroup>
        }
      />
      <SettingsRow
        title={gt`Glow intensity`}
        description={gt`How strongly the active agent's accent color glows around the composer and rows.`}
        resetAction={
          skin.glow !== DEFAULT_SKIN.glow ? (
            <SettingResetButton
              ariaLabel={gt`Reset glow intensity to default`}
              onClick={() => commit({ ...current, glow: DEFAULT_SKIN.glow })}
            />
          ) : null
        }
        control={
          <ToggleGroup
            aria-label={gt`Glow intensity`}
            variant="segmented"
            value={[skin.glow]}
            onValueChange={(next) => {
              const glow = next[next.length - 1];
              if (typeof glow === "string" && glow in GLOW_SCALE)
                commit({ ...current, glow: glow as Glow });
            }}
          >
            {(["soft", "balanced", "bold"] as const).map((level) => (
              <Toggle key={level} value={level}>
                {level === "soft" ? gt`Soft` : level === "balanced" ? gt`Balanced` : gt`Bold`}
              </Toggle>
            ))}
          </ToggleGroup>
        }
      />
      <SettingsRow
        title={gt`Wordmark`}
        description={gt`Replace the T3 logo in the sidebar with your own name. Empty keeps the stock mark.`}
        resetAction={
          skin.wordmark !== "" ? (
            <SettingResetButton
              ariaLabel={gt`Reset wordmark to the stock logo`}
              onClick={() => commit({ ...current, wordmark: "" })}
            />
          ) : null
        }
        control={
          <Input
            aria-label={gt`Wordmark`}
            className="w-full sm:w-52"
            value={skin.wordmark}
            maxLength={WORDMARK_LIMIT}
            placeholder="T3"
            onChange={(event) => commit({ ...current, wordmark: event.currentTarget.value })}
          />
        }
      />
    </SettingsSection>
  );
}
