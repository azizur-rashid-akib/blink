"use client";

import * as Popover from "@radix-ui/react-popover";
import { CornerDownLeft, Smile, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MessageDTO } from "@/types/chat";

const emojis = ["😀", "😂", "🥹", "😍", "🤝", "👍", "❤️", "✨", "🔥", "🎉", "👀", "🙏", "💯", "✅", "🚀", "🌙"];

export function Composer({
  disabled,
  replyTo,
  onCancelReply,
  onSend,
  onTyping,
}: {
  disabled?: boolean;
  replyTo: MessageDTO | null;
  onCancelReply: () => void;
  onSend: (content: string) => Promise<void>;
  onTyping: () => void;
}) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [replyTo]);

  function resize() {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`;
  }

  async function submit() {
    const content = value.trim();
    if (!content || sending || disabled) return;
    setSending(true);
    setValue("");
    requestAnimationFrame(resize);
    try {
      await onSend(content);
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }

  return (
    <div className="border-t border-[hsl(var(--border)/0.65)] bg-[hsl(var(--surface)/0.58)] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:px-5 sm:pb-5">
      {replyTo ? (
        <div className="mx-auto mb-2 flex max-w-4xl items-center gap-3 rounded-2xl border border-[hsl(var(--accent)/0.22)] bg-[hsl(var(--accent)/0.07)] px-4 py-2.5 text-xs">
          <CornerDownLeft className="h-4 w-4 shrink-0 text-[hsl(var(--accent))]" />
          <span className="min-w-0 flex-1"><span className="block font-bold">Replying</span><span className="block truncate text-[hsl(var(--muted))]">{replyTo.content}</span></span>
          <button type="button" onClick={onCancelReply} className="focus-ring rounded-lg p-1 text-[hsl(var(--muted))]"><X className="h-4 w-4" /></button>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-4xl items-end gap-2 rounded-[1.6rem] border border-[hsl(var(--border)/0.85)] bg-[hsl(var(--surface-strong)/0.9)] p-2 shadow-[0_14px_40px_hsl(var(--shadow)/0.22)] transition focus-within:border-[hsl(var(--accent)/0.48)]">
        <Popover.Root>
          <Popover.Trigger asChild>
            <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label="Open emoji picker"><Smile className="h-5 w-5" /></Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content sideOffset={10} align="start" className="z-50 grid w-64 grid-cols-8 gap-1 rounded-2xl border bg-[hsl(var(--surface-strong))] p-3 shadow-2xl">
              {emojis.map((emoji) => <button key={emoji} type="button" onClick={() => { setValue((current) => `${current}${emoji}`); textareaRef.current?.focus(); }} className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-lg hover:bg-[hsl(var(--surface-soft))]">{emoji}</button>)}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => { setValue(event.target.value.slice(0, 4000)); resize(); onTyping(); }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submit();
            }
          }}
          rows={1}
          maxLength={4000}
          autoFocus
          disabled={disabled}
          placeholder="Write a message"
          className="max-h-36 min-h-10 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm leading-5 outline-none placeholder:text-[hsl(var(--muted)/0.68)] disabled:opacity-50"
        />

        <Button type="button" size="icon" onClick={() => void submit()} disabled={!value.trim() || sending || disabled} className={cn("shrink-0 rounded-2xl transition", value.trim() && "rotate-0")} aria-label="Send message">
          <CornerDownLeft className="h-5 w-5" />
        </Button>
      </div>
      <div className="mx-auto mt-1.5 flex max-w-4xl justify-between px-2 text-[10px] text-[hsl(var(--muted)/0.68)]">
        <span>Enter to send · Shift+Enter for a new line</span>
        {value.length > 3600 ? <span>{value.length}/4000</span> : null}
      </div>
    </div>
  );
}
