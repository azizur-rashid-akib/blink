export type ThemeName =
  | "MIDNIGHT"
  | "FOREST"
  | "AURORA"
  | "OCEAN"
  | "SUNSET"
  | "GRAPHITE"
  | "NEON"
  | "LAVENDER";

export type PublicUser = {
  id: string;
  username: string;
  displayName: string | null;
  bio?: string | null;
  createdAt?: string;
  lastSeen: string;
  theme?: ThemeName;
};

export type ReplyPreview = {
  id: string;
  content: string;
  senderId: string;
} | null;

export type MessageDTO = {
  id: string;
  clientId: string | null;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  seenAt: string | null;
  expiresAt: string | null;
  replyTo: ReplyPreview;
  optimistic?: boolean;
  failed?: boolean;
};

export type ConversationDTO = {
  id: string;
  updatedAt: string;
  otherUser: PublicUser;
  lastMessage: MessageDTO | null;
  unreadCount: number;
};

export type SessionUser = {
  id: string;
  username: string;
  displayName: string | null;
  bio: string | null;
  theme: ThemeName;
  createdAt: string;
};
