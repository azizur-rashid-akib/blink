"use client";

import { CheckCheck, Clock3, Copy, Reply, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar } from "@/components/ui/avatar";
import { cn, formatClock } from "@/lib/utils";
import type { MessageDTO, PublicUser } from "@/types/chat";

export function MessageBubble({
  message,
  own,
  otherUser,
  isLastOwn,
  onReply,
  onCopy,
  onDelete,
  onRetry,
}: {
  message: MessageDTO;
  own: boolean;
  otherUser: PublicUser;
  isLastOwn: boolean;
  onReply: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onRetry: () => void;
}) {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [menu]);

  const status = message.failed ? "Failed" : message.optimistic ? "Sending" : message.seenAt ? "Seen" : "Delivered";

  return (
    <div className={cn("group flex items-end gap-2.5", own ? "justify-end" : "justify-start")}>
      {!own ? <Avatar name={otherUser.displayName ?? otherUser.username} size="sm" className="mb-1 hidden sm:inline-flex" /> : null}
      <div className={cn("max-w-[86%] sm:max-w-[72%]", own && "items-end")}>
        <button
          type="button"
          onContextMenu={(event) => {
            event.preventDefault();
            setMenu({ x: Math.min(event.clientX, window.innerWidth - 190), y: Math.min(event.clientY, window.innerHeight - 180) });
          }}
          onDoubleClick={onReply}
          className={cn(
            "focus-ring block w-full rounded-[1.35rem] px-4 py-3 text-left text-sm leading-6 shadow-sm transition duration-200",
            own
              ? "rounded-br-md bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-[0_10px_28px_hsl(var(--accent)/0.18)]"
              : "rounded-bl-md border border-[hsl(var(--border)/0.65)] bg-[hsl(var(--surface-strong)/0.82)] text-[hsl(var(--foreground))]",
            message.failed && "ring-1 ring-[hsl(var(--danger))]",
          )}
          title="Right-click for message actions · double-click to reply"
        >
          {message.replyTo ? (
            <span className={cn("mb-2 block rounded-xl border-l-2 px-3 py-2 text-xs", own ? "border-black/25 bg-black/10" : "border-[hsl(var(--accent))] bg-[hsl(var(--surface-soft)/0.75)]")}>
              <span className="mb-0.5 block font-bold opacity-80">Replying to {message.replyTo.senderId === message.senderId ? "a message" : "the other person"}</span>
              <span className="block truncate opacity-70">{message.replyTo.content}</span>
            </span>
          ) : null}
          <span className="whitespace-pre-wrap break-words">{message.content}</span>
        </button>
        <div className={cn("mt-1.5 flex items-center gap-1.5 px-1 text-[10px] text-[hsl(var(--muted))] opacity-0 transition group-hover:opacity-100", own ? "justify-end" : "justify-start")}>
          <span>{formatClock(message.createdAt)}</span>
          {message.expiresAt ? <Clock3 className="h-3 w-3" aria-label={`Expires ${new Date(message.expiresAt).toLocaleString()}`} /> : null}
        </div>
        {own && isLastOwn ? (
          <button type="button" onClick={message.failed ? onRetry : undefined} className={cn("mt-1 flex items-center gap-1 text-[10px] font-semibold", message.failed ? "cursor-pointer text-[hsl(var(--danger))]" : "ml-auto text-[hsl(var(--muted))]")}>
            {message.failed ? <RotateCcw className="h-3 w-3" /> : <CheckCheck className="h-3 w-3" />}
            {status}
          </button>
        ) : null}
      </div>

      {menu && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed z-[80] min-w-44 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--surface-strong)/0.98)] p-1.5 text-sm shadow-2xl backdrop-blur-xl" style={{ left: menu.x, top: menu.y }}>
              <button type="button" onClick={onReply} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[hsl(var(--surface-soft))]"><Reply className="h-4 w-4" /> Reply</button>
              <button type="button" onClick={onCopy} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left hover:bg-[hsl(var(--surface-soft))]"><Copy className="h-4 w-4" /> Copy text</button>
              {own && !message.optimistic ? <button type="button" onClick={onDelete} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[hsl(var(--danger))] hover:bg-[hsl(var(--danger)/0.08)]"><Trash2 className="h-4 w-4" /> Delete</button> : null}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
