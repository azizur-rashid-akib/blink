"use client";

import { motion } from "framer-motion";
import { MessageCircle, Search, Settings2, UserPlus, X } from "lucide-react";
import type { RefObject } from "react";
import { Brand } from "@/components/brand";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatClock } from "@/lib/utils";
import type { ConversationDTO, PublicUser, SessionUser } from "@/types/chat";

export function ChatSidebar({
  user,
  conversations,
  activeId,
  loading,
  query,
  setQuery,
  searchResults,
  searching,
  onSelectConversation,
  onStartConversation,
  onOpenSettings,
  searchInputRef,
}: {
  user: SessionUser;
  conversations: ConversationDTO[];
  activeId: string | null;
  loading: boolean;
  query: string;
  setQuery: (query: string) => void;
  searchResults: PublicUser[];
  searching: boolean;
  onSelectConversation: (id: string) => void;
  onStartConversation: (user: PublicUser) => void;
  onOpenSettings: () => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
}) {
  const searchMode = query.trim().length > 0;

  return (
    <aside className={cn("flex h-full min-h-0 flex-col", activeId ? "hidden md:flex" : "flex")}>
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <Brand />
        <Button size="icon" variant="ghost" onClick={onOpenSettings} aria-label="Open settings">
          <Settings2 className="h-5 w-5" />
        </Button>
      </div>

      <div className="px-4 pb-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted))]" />
          <Input
            ref={searchInputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search usernames"
            autoCapitalize="none"
            spellCheck={false}
            className="h-11 pl-11 pr-11"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[hsl(var(--muted))]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border bg-[hsl(var(--surface-soft))] px-1.5 py-0.5 text-[10px] text-[hsl(var(--muted))]">
              ⌘K
            </kbd>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[hsl(var(--muted))]">
          {searchMode ? "People" : "Recent chats"}
        </h2>
        {!searchMode && conversations.length ? (
          <span className="text-xs text-[hsl(var(--muted))]">{conversations.length}</span>
        ) : null}
      </div>

      <ScrollArea className="min-h-0 flex-1 px-2">
        <div className="space-y-1 pb-4">
          {loading || searching ? (
            Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 rounded-2xl p-3">
                <Skeleton className="h-11 w-11 rounded-2xl" />
                <div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-3 w-4/5" /></div>
              </div>
            ))
          ) : searchMode ? (
            searchResults.length ? (
              searchResults.map((result) => (
                <motion.button
                  layout
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={result.id}
                  type="button"
                  onClick={() => onStartConversation(result)}
                  className="focus-ring flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:bg-[hsl(var(--surface-soft)/0.68)]"
                >
                  <Avatar name={result.displayName ?? result.username} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{result.displayName || result.username}</span>
                    <span className="block truncate text-xs text-[hsl(var(--muted))]">@{result.username}</span>
                  </span>
                  <UserPlus className="h-4 w-4 text-[hsl(var(--accent))]" />
                </motion.button>
              ))
            ) : (
              <div className="px-5 py-12 text-center">
                <Search className="mx-auto h-6 w-6 text-[hsl(var(--muted))]" />
                <p className="mt-3 text-sm font-semibold">No matching usernames</p>
                <p className="mt-1 text-xs text-[hsl(var(--muted))]">Try a shorter or different username.</p>
              </div>
            )
          ) : conversations.length ? (
            conversations.map((conversation) => {
              const other = conversation.otherUser;
              const active = activeId === conversation.id;
              return (
                <motion.button
                  layout
                  key={conversation.id}
                  type="button"
                  onClick={() => onSelectConversation(conversation.id)}
                  className={cn(
                    "focus-ring group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl p-3 text-left transition",
                    active
                      ? "bg-[hsl(var(--accent)/0.12)] shadow-[inset_0_0_0_1px_hsl(var(--accent)/0.18)]"
                      : "hover:bg-[hsl(var(--surface-soft)/0.62)]",
                  )}
                >
                  {active ? <motion.span layoutId="active-chat" className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full bg-[hsl(var(--accent))]" /> : null}
                  <Avatar name={other.displayName ?? other.username} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-bold">{other.displayName || other.username}</span>
                      <span className="shrink-0 text-[10px] text-[hsl(var(--muted))]">
                        {conversation.lastMessage ? formatClock(conversation.lastMessage.createdAt) : "New"}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-2">
                      <span className={cn("truncate text-xs", conversation.unreadCount ? "font-semibold text-[hsl(var(--foreground))]" : "text-[hsl(var(--muted))]") }>
                        {conversation.lastMessage
                          ? `${conversation.lastMessage.senderId === user.id ? "You: " : ""}${conversation.lastMessage.content}`
                          : `Start a conversation with @${other.username}`}
                      </span>
                      {conversation.unreadCount ? <Badge>{conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}</Badge> : null}
                    </span>
                  </span>
                </motion.button>
              );
            })
          ) : (
            <div className="px-6 py-14 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[hsl(var(--accent)/0.1)] text-[hsl(var(--accent))]">
                <MessageCircle className="h-6 w-6" />
              </span>
              <p className="mt-4 text-sm font-bold">No conversations yet</p>
              <p className="mt-2 text-xs leading-5 text-[hsl(var(--muted))]">Search for a username above to send your first private text.</p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-[hsl(var(--border)/0.65)] p-3">
        <button type="button" onClick={onOpenSettings} className="focus-ring flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-[hsl(var(--surface-soft)/0.62)]">
          <Avatar name={user.displayName ?? user.username} size="sm" online />
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{user.displayName || user.username}</span><span className="block truncate text-xs text-[hsl(var(--muted))]">@{user.username}</span></span>
          <Settings2 className="h-4 w-4 text-[hsl(var(--muted))]" />
        </button>
      </div>
    </aside>
  );
}
