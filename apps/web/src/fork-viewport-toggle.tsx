/*
 * Fork viewport quick-toggle (Ajay, 2026-12-13: "quick desktop and mobile toggle right
 * there and dropdown for further details"): Desktop is upstream's fill mode, Mobile the
 * first phone preset; the device-toolbar dropdown stays. Stamped by PreviewView; skin in fork-theme.css.
 */

import { FILL_PREVIEW_VIEWPORT, type PreviewViewportSetting } from "@t3tools/contracts";
import { PREVIEW_VIEWPORT_PRESETS, resolvePreviewViewport } from "@t3tools/shared/previewViewport";
import { useGT } from "gt-react";
import { MonitorIcon, SmartphoneIcon } from "lucide-react";

import { SharedTooltipTrigger } from "./components/ui/shared-tooltip";

/** First phone preset in DevTools default order, falling back to the first preset. */
const MOBILE_PRESET =
  PREVIEW_VIEWPORT_PRESETS.find((preset) => preset.category === "Phone") ??
  PREVIEW_VIEWPORT_PRESETS[0];

function activeSegment(viewport: PreviewViewportSetting): "desktop" | "mobile" | null {
  if (viewport._tag === "fill") return "desktop";
  if (viewport._tag === "preset" && viewport.presetId === MOBILE_PRESET?.id) return "mobile";
  return null;
}

export function ForkViewportToggle(props: {
  viewport: PreviewViewportSetting;
  onChange: (setting: PreviewViewportSetting) => void;
}) {
  const gt = useGT();
  const active = activeSegment(props.viewport);
  return (
    <div data-fork-viewport-toggle="true" role="group" aria-label={gt`Preview viewport`}>
      <SharedTooltipTrigger
        render={
          <button
            type="button"
            data-fork-viewport-segment="desktop"
            aria-pressed={active === "desktop"}
            aria-label={gt`Desktop`}
            onClick={() => props.onChange(FILL_PREVIEW_VIEWPORT)}
          >
            <MonitorIcon aria-hidden />
          </button>
        }
        label={gt`Desktop`}
        side="bottom"
      />
      <SharedTooltipTrigger
        render={
          <button
            type="button"
            data-fork-viewport-segment="mobile"
            aria-pressed={active === "mobile"}
            aria-label={gt`Mobile`}
            onClick={() => {
              if (!MOBILE_PRESET) return;
              props.onChange(
                resolvePreviewViewport({
                  mode: "preset",
                  preset: MOBILE_PRESET.id,
                  orientation: "portrait",
                }),
              );
            }}
          >
            <SmartphoneIcon aria-hidden />
          </button>
        }
        label={
          MOBILE_PRESET
            ? gt({ context: "phone viewport preset" })`${{ label: MOBILE_PRESET.label }}`
            : gt`Mobile`
        }
        side="bottom"
      />
    </div>
  );
}
