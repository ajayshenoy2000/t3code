/*
 * Fork update pill (Ajay's fork only, branch ajay/main): a sidebar pill that polls the
 * upstream GitHub release API every 6 hours and, when the fork is behind, offers a
 * "Sync the fork" action that seeds a draft thread with a merge prompt. Report-only:
 * the merge never runs until Ajay sends the draft.
 */

import { ArrowUpCircleIcon, ExternalLinkIcon, XIcon } from "lucide-react";
import { useGT } from "gt-react";
import { useEffect, useState } from "react";

import { Button } from "./components/ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "./components/ui/popover";
import { useHandleNewThread } from "./hooks/useHandleNewThread";

const UPSTREAM_REPO = "pingdotgg/t3code";
const FORK_REPO = "ajayshenoy2000/t3code";
const CACHE_KEY = "t3code:fork-update:v1";
const DISMISSED_KEY = "t3code:fork-update-dismissed:v1";
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

interface ForkUpdateInfo {
  checkedAt: number;
  tag: string;
  notesUrl: string;
  publishedAt: string;
  behindBy: number;
  highlights: string[];
}

function readCache(): ForkUpdateInfo | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ForkUpdateInfo;
    if (typeof parsed.tag !== "string" || typeof parsed.checkedAt !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(info: ForkUpdateInfo): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(info));
  } catch {
    // Private mode; the pill just re-checks each session.
  }
}

function readDismissedTag(): string | null {
  try {
    return window.localStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}

function extractHighlights(body: string): string[] {
  const lines = body.split("\n").map((line) => line.trim());
  const bullets = lines.filter((line) => line.startsWith("- "));
  const source = bullets.length > 0 ? bullets : lines.filter((line) => line.length > 12);
  return source
    .slice(0, 4)
    .map((line) => line.replace(/^- /, "").replace(/[*`]/g, "").slice(0, 120));
}

async function fetchForkUpdate(): Promise<ForkUpdateInfo> {
  const releaseResponse = await fetch(
    `https://api.github.com/repos/${UPSTREAM_REPO}/releases/latest`,
  );
  if (!releaseResponse.ok) throw new Error(String(releaseResponse.status));
  const release = (await releaseResponse.json()) as {
    tag_name?: string;
    html_url?: string;
    published_at?: string;
    body?: string;
  };
  const tag = release.tag_name;
  if (!tag) throw new Error("no tag");

  let behindBy = 0;
  try {
    const compareResponse = await fetch(
      `https://api.github.com/repos/${UPSTREAM_REPO}/compare/${encodeURIComponent(tag)}...${FORK_REPO}:main`,
    );
    if (compareResponse.ok) {
      const compare = (await compareResponse.json()) as { behind_by?: number };
      behindBy = compare.behind_by ?? 0;
    }
  } catch {
    // Compare is best-effort; release info alone is still worth showing.
  }

  return {
    checkedAt: Date.now(),
    tag,
    notesUrl: release.html_url ?? `https://github.com/${UPSTREAM_REPO}/releases/tag/${tag}`,
    publishedAt: release.published_at ?? "",
    behindBy,
    highlights: extractHighlights(release.body ?? ""),
  };
}

function syncPrompt(info: ForkUpdateInfo): string {
  return [
    `Sync Ajay's t3code fork to upstream ${info.tag}:`,
    "",
    "- Work in the local checkout of ajayshenoy2000/t3code; create one if none exists.",
    '- Add remote "upstream" = https://github.com/pingdotgg/t3code if missing, fetch it, and merge upstream/main into ajay/main.',
    "- Keep the fork reskin intact: every fork-* file and every small fork stamp in upstream files wins its conflict; re-apply stamps that upstream moved.",
    "- Run vp run check:changed and fix anything it flags in fork files.",
    '- Push ajay/main and the fast-forwarded main to the "fork" remote only. Never push to origin.',
    "- Report the new upstream base version and any conflicts that needed judgment.",
  ].join("\n");
}

export function ForkUpdatePill() {
  const gt = useGT();
  const { defaultProjectRef, handleNewThread } = useHandleNewThread();
  const [info, setInfo] = useState<ForkUpdateInfo | null>(() => readCache());
  const [dismissedTag, setDismissedTag] = useState<string | null>(() => readDismissedTag());

  // Keeps the pill in step with the GitHub release API on a 6h interval.
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- polls the upstream release API on an interval while mounted
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const fresh = await fetchForkUpdate();
        if (!cancelled) {
          writeCache(fresh);
          setInfo(fresh);
        }
      } catch {
        // Offline or rate-limited: keep showing the last known state.
      }
    };
    const cached = readCache();
    if (!cached || Date.now() - cached.checkedAt > CHECK_INTERVAL_MS) void run();
    const timer = window.setInterval(() => void run(), CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  if (!info || info.behindBy <= 0 || dismissedTag === info.tag) {
    return null;
  }

  const dismiss = () => {
    setDismissedTag(info.tag);
    try {
      window.localStorage.setItem(DISMISSED_KEY, info.tag);
    } catch {
      // Private mode; dismissal just lasts this session.
    }
  };

  const syncWithAgent = () => {
    if (!defaultProjectRef) {
      // No project to thread in: fall back to the release notes.
      window.open(info.notesUrl, "_blank", "noopener");
      return;
    }
    void handleNewThread(defaultProjectRef, { prompt: syncPrompt(info) });
  };

  const publishedLabel = info.publishedAt
    ? new Date(info.publishedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : "";

  return (
    <div data-fork-update-pill="true">
      <Popover>
        <PopoverTrigger
          render={
            <button data-fork-update-trigger="true" type="button">
              <ArrowUpCircleIcon aria-hidden size={14} strokeWidth={2} />
              <span data-fork-update-label="true">
                {gt`Fork update`} · {info.tag}
              </span>
            </button>
          }
        />
        <PopoverPopup align="start" side="top" sideOffset={8}>
          <div data-fork-update-popover="true">
            <div data-fork-update-popover-head="true">
              <span data-fork-update-popover-title="true">{gt`Upstream ${info.tag} is out`}</span>
              {publishedLabel ? (
                <span data-fork-update-popover-date="true">{publishedLabel}</span>
              ) : null}
            </div>
            <div data-fork-update-popover-behind="true">
              {gt`The fork is ${info.behindBy} commits behind upstream.`}
            </div>
            {info.highlights.length > 0 ? (
              <ul data-fork-update-popover-highlights="true">
                {info.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
            ) : null}
            <div data-fork-update-popover-actions="true">
              <Button onClick={syncWithAgent} size="sm">
                {gt`Sync the fork`}
              </Button>
              <Button
                onClick={() => window.open(info.notesUrl, "_blank", "noopener")}
                size="sm"
                variant="ghost"
              >
                <ExternalLinkIcon aria-hidden size={13} strokeWidth={2} />
                {gt`Release notes`}
              </Button>
            </div>
          </div>
        </PopoverPopup>
      </Popover>
      <button
        aria-label={gt`Dismiss fork update`}
        data-fork-update-dismiss="true"
        onClick={dismiss}
        type="button"
      >
        <XIcon aria-hidden size={12} strokeWidth={2} />
      </button>
    </div>
  );
}
