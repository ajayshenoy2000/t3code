/*
 * Design mode composer (Ajay's fork), Cursor agents-window style (Ajay, 2026-12-13:
 * "composer as is on the preview at the bottom"): slim glass bar docked at the preview's
 * bottom edge. Sending writes into the live composer draft and presses its real send
 * button, so it behaves exactly as the main composer. Styled under [data-fork-design-composer].
 */

import type { ScopedThreadRef } from "@t3tools/contracts";
import { useGT } from "gt-react";
import { ArrowUpIcon, PenLineIcon } from "lucide-react";
import { useRef, useState } from "react";

import { useComposerDraftStore } from "./composerDraftStore";

export function ForkPreviewComposer(props: { threadRef: ScopedThreadRef }) {
  const gt = useGT();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const send = () => {
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    const store = useComposerDraftStore.getState();
    // Keep anything already drafted (annotations included); the comment rides along.
    const existing = store.getComposerDraft(props.threadRef)?.prompt.trim() ?? "";
    store.setPrompt(props.threadRef, existing ? `${existing}\n\n${value}` : value);
    // The live composer enables its submit once it commits the draft; press then.
    const started = Date.now();
    const press = () => {
      const form = document.querySelector<HTMLFormElement>("form[data-chat-composer-form]");
      const button = form?.querySelector<HTMLButtonElement>(
        'button[type="submit"]:not([disabled])',
      );
      if (button) {
        button.click();
        setText("");
        setSending(false);
        return;
      }
      if (Date.now() - started < 1500) {
        requestAnimationFrame(press);
      } else {
        setSending(false);
      }
    };
    requestAnimationFrame(press);
  };

  return (
    <div data-fork-design-composer="true">
      <PenLineIcon aria-hidden data-fork-design-composer-pen="true" />
      <textarea
        ref={textareaRef}
        data-fork-design-composer-input="true"
        aria-label={gt`Design comment`}
        placeholder={gt`Comment on this page…`}
        rows={1}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            textareaRef.current?.blur();
          }
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            send();
          }
        }}
      />
      <button
        type="button"
        data-fork-design-composer-send="true"
        aria-label={gt`Send to session`}
        disabled={!text.trim() || sending}
        onClick={send}
      >
        <ArrowUpIcon aria-hidden />
      </button>
    </div>
  );
}
