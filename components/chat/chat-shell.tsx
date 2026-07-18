"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import type { Channel, PresenceChannel } from "pusher-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { ConversationPanel } from "@/components/chat/conversation-panel";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePresenceHeartbeat } from "@/hooks/use-presence-heartbeat";
import { getPusherClient } from "@/lib/pusher-client";
import type { ConversationDTO, MessageDTO, PublicUser, SessionUser } from "@/types/chat";

export function ChatShell({ initialUser, initialConversationId }: { initialUser: SessionUser; initialConversationId: string | null }) {
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [conversations, setConversations] = useState<ConversationDTO[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [conversation, setConversation] = useState<ConversationDTO | null>(null);
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(Boolean(initialConversationId));
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PublicUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [online, setOnline] = useState(false);
  const [replyTo, setReplyTo] = useState<MessageDTO | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const typingStopRef = useRef<number | null>(null);
  const typingActiveRef = useRef(false);
  const debouncedQuery = useDebouncedValue(query, 220);

  usePresenceHeartbeat();

  useEffect(() => {
    document.documentElement.dataset.theme = user.theme;
    const appearance = localStorage.getItem("blink-appearance") === "light" ? "light" : "dark";
    document.documentElement.dataset.appearance = appearance;
  }, [user.theme]);

  const loadConversations = useCallback(async () => {
    try {
      const response = await fetch("/api/conversations", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { conversations: ConversationDTO[] };
      setConversations(data.conversations);
    } catch {
      toast.error("Could not load conversations");
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  const markSeen = useCallback(async (conversationId: string) => {
    try {
      const response = await fetch("/api/messages/seen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId }),
      });
      if (!response.ok) return;
      const data = (await response.json()) as { messageIds?: string[]; seenAt?: string; expiresAt?: string };
      if (data.messageIds?.length && data.seenAt && data.expiresAt) {
        const ids = new Set(data.messageIds);
        setMessages((current) => current.map((message) => ids.has(message.id) ? { ...message, seenAt: data.seenAt!, expiresAt: data.expiresAt! } : message));
        setConversations((current) => current.map((item) => item.id === conversationId ? { ...item, unreadCount: 0 } : item));
      }
    } catch {
      // A receipt is retried when the conversation is opened again.
    }
  }, []);

  const loadConversation = useCallback(async (conversationId: string) => {
    setLoadingMessages(true);
    setReplyTo(null);
    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`, { cache: "no-store" });
      if (!response.ok) throw new Error("Conversation not found");
      const data = (await response.json()) as { conversation: ConversationDTO; messages: MessageDTO[] };
      setConversation(data.conversation);
      setMessages(data.messages);
      await markSeen(conversationId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load conversation");
      setConversation(null);
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, [markSeen]);

  useEffect(() => { void loadConversations(); }, [loadConversations]);
  useEffect(() => { if (activeId) void loadConversation(activeId); else { setConversation(null); setMessages([]); } }, [activeId, loadConversation]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    fetch(`/api/users/search?q=${encodeURIComponent(debouncedQuery.trim())}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return response.json() as Promise<{ users: PublicUser[] }>;
      })
      .then((data) => setSearchResults(data.users))
      .catch((error) => { if (error instanceof DOMException && error.name === "AbortError") return; toast.error("Search failed"); })
      .finally(() => setSearching(false));
    return () => controller.abort();
  }, [debouncedQuery]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === "Escape" && activeId && window.innerWidth < 768) selectConversation(null);
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => {
    const client = getPusherClient();
    if (!client) return;
    const channel = client.subscribe(`private-user-${user.id}`);
    const selfPresenceName = `presence-user-${user.id}`;
    client.subscribe(selfPresenceName);
    const onInbox = (event: { conversationId: string; message: MessageDTO; sender: { username: string; displayName: string | null } }) => {
      void loadConversations();
      if (event.conversationId !== activeId && document.visibilityState !== "visible" && "Notification" in window && Notification.permission === "granted") {
        new Notification(event.sender.displayName || `@${event.sender.username}`, { body: event.message.content, tag: event.conversationId });
      }
    };
    channel.bind("inbox:new", onInbox);
    return () => {
      channel.unbind("inbox:new", onInbox);
      client.unsubscribe(`private-user-${user.id}`);
      client.unsubscribe(selfPresenceName);
    };
  }, [activeId, loadConversations, user.id]);

  useEffect(() => {
    const client = getPusherClient();
    if (!client || !activeId || !conversation) return;

    const messageChannelName = `private-conversation-${activeId}`;
    const presenceChannelName = `presence-user-${conversation.otherUser.id}`;
    const channel: Channel = client.subscribe(messageChannelName);
    const presence: PresenceChannel = client.subscribe(presenceChannelName) as PresenceChannel;

    const onNew = (message: MessageDTO) => {
      setMessages((current) => {
        const byClient = message.clientId ? current.findIndex((item) => item.clientId === message.clientId) : -1;
        if (byClient >= 0) return current.map((item, index) => index === byClient ? message : item);
        if (current.some((item) => item.id === message.id)) return current;
        return [...current, message];
      });
      void loadConversations();
      if (message.senderId !== user.id && document.visibilityState === "visible") void markSeen(activeId);
    };
    const onSeen = (event: { messageIds: string[]; seenAt: string; expiresAt: string }) => {
      const ids = new Set(event.messageIds);
      setMessages((current) => current.map((message) => ids.has(message.id) ? { ...message, seenAt: event.seenAt, expiresAt: event.expiresAt } : message));
    };
    const onDeleted = (event: { messageId: string }) => {
      setMessages((current) => current.filter((message) => message.id !== event.messageId));
      void loadConversations();
    };
    const onTyping = (event: { userId: string; isTyping: boolean }) => {
      if (event.userId !== user.id) setTyping(event.isTyping);
    };
    const updatePresence = () => setOnline(Boolean(presence.members?.get(conversation.otherUser.id)));
    const onMemberRemoved = (member: { id: string }) => {
      updatePresence();
      if (member.id !== conversation.otherUser.id) return;
      const lastSeen = new Date().toISOString();
      setConversation((current) => current ? { ...current, otherUser: { ...current.otherUser, lastSeen } } : current);
      setConversations((current) => current.map((item) => item.otherUser.id === member.id ? { ...item, otherUser: { ...item.otherUser, lastSeen } } : item));
    };

    channel.bind("message:new", onNew);
    channel.bind("message:seen", onSeen);
    channel.bind("message:deleted", onDeleted);
    channel.bind("typing:update", onTyping);
    presence.bind("pusher:subscription_succeeded", updatePresence);
    presence.bind("pusher:member_added", updatePresence);
    presence.bind("pusher:member_removed", onMemberRemoved);

    return () => {
      channel.unbind_all();
      presence.unbind_all();
      client.unsubscribe(messageChannelName);
      client.unsubscribe(presenceChannelName);
      setTyping(false);
      setOnline(false);
    };
  }, [activeId, conversation, loadConversations, markSeen, user.id]);

  useEffect(() => {
    const expirations = messages.map((message) => message.expiresAt ? new Date(message.expiresAt).getTime() : Number.POSITIVE_INFINITY).filter(Number.isFinite);
    if (!expirations.length) return;
    const next = Math.min(...expirations);
    const delay = Math.max(0, next - Date.now() + 60);
    const timer = window.setTimeout(() => {
      const now = Date.now();
      setMessages((current) => current.filter((message) => !message.expiresAt || new Date(message.expiresAt).getTime() > now));
      void loadConversations();
    }, Math.min(delay, 2_147_000_000));
    return () => window.clearTimeout(timer);
  }, [messages, loadConversations]);

  function selectConversation(id: string | null) {
    setActiveId(id);
    setQuery("");
    router.replace(id ? `/chats?conversation=${id}` : "/chats", { scroll: false });
  }

  async function startConversation(target: PublicUser) {
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: target.id }),
      });
      const data = (await response.json()) as { conversationId?: string; error?: string };
      if (!response.ok || !data.conversationId) throw new Error(data.error || "Could not start conversation");
      await loadConversations();
      selectConversation(data.conversationId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start conversation");
    }
  }

  async function sendMessage(content: string, retry?: MessageDTO) {
    if (!activeId) return;
    const clientId = retry?.clientId ?? crypto.randomUUID();
    const optimistic: MessageDTO = {
      id: retry?.id ?? `optimistic-${clientId}`,
      clientId,
      conversationId: activeId,
      senderId: user.id,
      content,
      createdAt: retry?.createdAt ?? new Date().toISOString(),
      seenAt: null,
      expiresAt: null,
      replyTo: replyTo ? { id: replyTo.id, content: replyTo.content, senderId: replyTo.senderId } : retry?.replyTo ?? null,
      optimistic: true,
    };
    setMessages((current) => retry ? current.map((item) => item.id === retry.id ? optimistic : item) : [...current, optimistic]);
    setReplyTo(null);

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId, content, clientId, replyToId: optimistic.replyTo?.id ?? null }),
      });
      const data = (await response.json()) as { message?: MessageDTO; error?: string };
      if (!response.ok || !data.message) throw new Error(data.error || "Could not send message");
      setMessages((current) => current.map((item) => item.clientId === clientId ? data.message! : item));
      void loadConversations();
    } catch (error) {
      setMessages((current) => current.map((item) => item.clientId === clientId ? { ...item, optimistic: false, failed: true } : item));
      toast.error(error instanceof Error ? error.message : "Message failed to send");
    }
  }

  function notifyTyping() {
    if (!activeId) return;
    if (!typingActiveRef.current) {
      typingActiveRef.current = true;
      void fetch("/api/realtime/typing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: activeId, isTyping: true }) });
    }
    if (typingStopRef.current) window.clearTimeout(typingStopRef.current);
    typingStopRef.current = window.setTimeout(() => {
      typingActiveRef.current = false;
      void fetch("/api/realtime/typing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: activeId, isTyping: false }) });
    }, 1100);
  }

  async function deleteMessage(message: MessageDTO) {
    setMessages((current) => current.filter((item) => item.id !== message.id));
    const response = await fetch(`/api/messages/${message.id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Could not delete the message");
      if (activeId) void loadConversation(activeId);
    }
  }

  async function copyMessage(message: MessageDTO) {
    await navigator.clipboard.writeText(message.content);
    toast.success("Message copied");
  }

  return (
    <main className="h-dvh overflow-hidden p-0 sm:p-3 lg:p-5">
      <motion.div initial={{ opacity: 0, scale: 0.992 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} className="glass mx-auto grid h-full max-w-[1500px] overflow-hidden rounded-none sm:rounded-[2rem] md:grid-cols-[360px_minmax(0,1fr)]">
        <ChatSidebar
          user={user}
          conversations={conversations}
          activeId={activeId}
          loading={loadingConversations}
          query={query}
          setQuery={setQuery}
          searchResults={searchResults}
          searching={searching}
          onSelectConversation={(id) => selectConversation(id)}
          onStartConversation={(target) => void startConversation(target)}
          onOpenSettings={() => setSettingsOpen(true)}
          searchInputRef={searchInputRef}
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={activeId ?? "empty"} initial={{ opacity: 0, x: activeId ? 10 : 0 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className={activeId ? "min-h-0" : "hidden min-h-0 md:block"}>
            <ConversationPanel
              user={user}
              conversation={conversation}
              messages={messages}
              loading={loadingMessages}
              online={online}
              typing={typing}
              replyTo={replyTo}
              onBack={() => selectConversation(null)}
              onReply={setReplyTo}
              onCancelReply={() => setReplyTo(null)}
              onSend={(content) => sendMessage(content)}
              onTyping={notifyTyping}
              onCopy={(message) => void copyMessage(message)}
              onDelete={(message) => void deleteMessage(message)}
              onRetry={(message) => void sendMessage(message.content, message)}
            />
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} user={user} onUserChange={setUser} />
    </main>
  );
}
