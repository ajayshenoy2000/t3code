/*
 * Design mode composer (Ajay's fork): a floating glass slab over the preview panel so
 * comments happen where the page is, even fullscreen. Sending writes into the live
 * composer draft and presses its real send button, so it behaves exactly as the main
 * composer. Styled by fork-theme.css under [data-fork-design-composer].
 */

import type { ScopedThreadRef } from "@t3tools/contracts";
import { useGT } from "gt-react";
import { ArrowUpIcon, PenLineIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";

import { useComposerDraftStore } from "./composerDraftStore";

export function ForkPreviewComposer(props: { threadRef: ScopedThreadRef }) {
  const gt = useGT();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [open, setOpen] = useState(false);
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
        setOpen(false);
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

  if (!open) {
    return (
      <button
        type="button"
        data-fork-design-composer-chip="true"
        aria-label={gt`Open design composer`}
        onClick={() => {
          setOpen(true);
          requestAnimationFrame(() => textareaRef.current?.focus());
        }}
      >
        <PenLineIcon aria-hidden />
      </button>
    );
  }

  return (
    <div data-fork-design-composer="true">
      <textarea
        ref={textareaRef}
        data-fork-design-composer-input="true"
        aria-label={gt`Design comment`}
        placeholder={gt`Comment on this page…`}
        rows={1}
        value={text}
        autoFocus
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            setOpen(false);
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
      <button
        type="button"
        data-fork-design-composer-close="true"
        aria-label={gt`Close design composer`}
        onClick={() => setOpen(false)}
      >
        <XIcon aria-hidden />
      </button>
    </div>
  );
}
