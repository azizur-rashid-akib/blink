"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Clock3, LockKeyhole, MessageSquareText, MoreHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Composer } from "@/components/chat/composer";
import { MessageBubble } from "@/components/chat/message-bubble";
import { formatRelativeTime } from "@/lib/utils";
import type { ConversationDTO, MessageDTO, SessionUser } from "@/types/chat";

export function ConversationPanel({
  user,
  conversation,
  messages,
  loading,
  online,
  typing,
  replyTo,
  onBack,
  onReply,
  onCancelReply,
  onSend,
  onTyping,
  onCopy,
  onDelete,
  onRetry,
}: {
  user: SessionUser;
  conversation: ConversationDTO | null;
  messages: MessageDTO[];
  loading: boolean;
  online: boolean;
  typing: boolean;
  replyTo: MessageDTO | null;
  onBack: () => void;
  onReply: (message: MessageDTO) => void;
  onCancelReply: () => void;
  onSend: (content: string) => Promise<void>;
  onTyping: () => void;
  onCopy: (message: MessageDTO) => void;
  onDelete: (message: MessageDTO) => void;
  onRetry: (message: MessageDTO) => void;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastOwnId = useMemo(
    () => [...messages].reverse().find((message) => message.senderId === user.id)?.id,
    [messages, user.id],
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: messages.length > 1 ? "smooth" : "auto", block: "end" });
  }, [messages.length, typing]);

  if (!conversation && !loading) {
    return (
      <section className="hidden h-full min-h-0 place-items-center md:grid">
        <div className="max-w-md px-8 text-center">
          <div className="relative mx-auto h-28 w-36">
            <div className="absolute left-0 top-5 h-20 w-24 rotate-[-7deg] rounded-[1.8rem] border border-[hsl(var(--accent)/0.24)] bg-[hsl(var(--accent)/0.08)]" />
            <div className="absolute right-0 top-0 h-20 w-24 rotate-[8deg] rounded-[1.8rem] border border-[hsl(var(--accent-2)/0.24)] bg-[hsl(var(--accent-2)/0.08)]" />
            <span className="absolute inset-0 m-auto grid h-14 w-14 place-items-center rounded-2xl bg-[hsl(var(--surface-strong))] shadow-xl"><MessageSquareText className="h-6 w-6 text-[hsl(var(--accent))]" /></span>
          </div>
          <h2 className="mt-5 text-2xl font-black tracking-[-0.04em]">Quiet by design.</h2>
          <p className="mt-3 text-sm leading-6 text-[hsl(var(--muted))]">Choose a conversation or search a username. Blink carries text and nothing else.</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border bg-[hsl(var(--surface-soft)/0.5)] px-4 py-2 text-xs text-[hsl(var(--muted))]"><LockKeyhole className="h-3.5 w-3.5" /> Seen messages disappear after 24 hours</div>
        </div>
      </section>
    );
  }

  return (
    <section className="flex h-full min-h-0 flex-col bg-[hsl(var(--surface)/0.2)]">
      <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-[hsl(var(--border)/0.62)] px-3 backdrop-blur-xl sm:px-5">
        <Button variant="ghost" size="icon" onClick={onBack} className="md:hidden" aria-label="Back to conversations"><ArrowLeft className="h-5 w-5" /></Button>
        {loading || !conversation ? (
          <><Skeleton className="h-11 w-11 rounded-2xl" /><div className="space-y-2"><Skeleton className="h-3 w-28" /><Skeleton className="h-2.5 w-20" /></div></>
        ) : (
          <>
            <Avatar name={conversation.otherUser.displayName ?? conversation.otherUser.username} online={online} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-sm font-bold sm:text-base">{conversation.otherUser.displayName || conversation.otherUser.username}</h1>
              <p className="truncate text-xs text-[hsl(var(--muted))]">
                {typing ? <span className="font-semibold text-[hsl(var(--accent))]">typing…</span> : online ? <span className="text-[hsl(var(--success))]">Online</span> : `Last seen ${formatRelativeTime(conversation.otherUser.lastSeen)}`}
              </p>
            </div>
            <div className="hidden items-center gap-2 rounded-full border bg-[hsl(var(--surface-soft)/0.46)] px-3 py-1.5 text-[10px] text-[hsl(var(--muted))] sm:flex"><Clock3 className="h-3.5 w-3.5" /> 24h after seen</div>
            <Button variant="ghost" size="icon" aria-label="Conversation details"><MoreHorizontal className="h-5 w-5" /></Button>
          </>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6">
        <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-end">
          {loading ? (
            <div className="space-y-4 pb-4">
              <Skeleton className="ml-auto h-14 w-2/3 rounded-[1.35rem]" />
              <Skeleton className="h-20 w-3/4 rounded-[1.35rem]" />
              <Skeleton className="ml-auto h-14 w-1/2 rounded-[1.35rem]" />
            </div>
          ) : messages.length ? (
            <div className="space-y-3 pb-3">
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
                    transition={{ duration: 0.2 }}
                  >
                    <MessageBubble
                      message={message}
                      own={message.senderId === user.id}
                      otherUser={conversation!.otherUser}
                      isLastOwn={message.id === lastOwnId}
                      onReply={() => onReply(message)}
                      onCopy={() => onCopy(message)}
                      onDelete={() => onDelete(message)}
                      onRetry={() => onRetry(message)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
              {typing ? (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-end gap-2.5">
                  <Avatar name={conversation!.otherUser.displayName ?? conversation!.otherUser.username} size="sm" className="hidden sm:inline-flex" />
                  <span className="flex items-center gap-1 rounded-[1.25rem] rounded-bl-md border bg-[hsl(var(--surface-strong)/0.84)] px-4 py-3">
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[hsl(var(--muted))]" /><span className="typing-dot h-1.5 w-1.5 rounded-full bg-[hsl(var(--muted))]" /><span className="typing-dot h-1.5 w-1.5 rounded-full bg-[hsl(var(--muted))]" />
                  </span>
                </motion.div>
              ) : null}
            </div>
          ) : (
            <div className="grid flex-1 place-items-center py-14 text-center">
              <div><Avatar name={conversation!.otherUser.displayName ?? conversation!.otherUser.username} size="xl" /><h2 className="mt-4 text-xl font-black">Start with a text</h2><p className="mt-2 max-w-xs text-sm leading-6 text-[hsl(var(--muted))]">This is a private, text-only conversation with @{conversation!.otherUser.username}.</p></div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <Composer disabled={loading || !conversation} replyTo={replyTo} onCancelReply={onCancelReply} onSend={onSend} onTyping={onTyping} />
    </section>
  );
}
