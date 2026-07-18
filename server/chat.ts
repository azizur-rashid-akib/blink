import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ConversationDTO, MessageDTO, PublicUser } from "@/types/chat";

function activeMessageWhere(): Prisma.MessageWhereInput {
  return { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] };
}

const messageInclude = {
  replyTo: {
    select: { id: true, content: true, senderId: true },
  },
} satisfies Prisma.MessageInclude;

type MessageWithReply = Prisma.MessageGetPayload<{ include: typeof messageInclude }>;

type ConversationMembershipRow = {
  conversationId: string;
  conversation: {
    id: string;
    updatedAt: Date;
    participants: Array<{
      user: {
        id: string;
        username: string;
        displayName: string | null;
        bio: string | null;
        createdAt: Date;
        lastSeen: Date;
        theme: PublicUser["theme"];
      };
    }>;
    messages: MessageWithReply[];
  };
};

export function toMessageDTO(message: MessageWithReply): MessageDTO {
  return {
    id: message.id,
    clientId: message.clientId,
    conversationId: message.conversationId,
    senderId: message.senderId,
    content: message.content,
    createdAt: message.createdAt.toISOString(),
    seenAt: message.seenAt?.toISOString() ?? null,
    expiresAt: message.expiresAt?.toISOString() ?? null,
    replyTo: message.replyTo
      ? {
          id: message.replyTo.id,
          content: message.replyTo.content,
          senderId: message.replyTo.senderId,
        }
      : null,
  };
}

export function toPublicUser(user: {
  id: string;
  username: string;
  displayName: string | null;
  bio?: string | null;
  createdAt?: Date;
  lastSeen: Date;
  theme?: PublicUser["theme"];
}): PublicUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    createdAt: user.createdAt?.toISOString(),
    lastSeen: user.lastSeen.toISOString(),
    theme: user.theme,
  };
}

export async function listConversations(userId: string): Promise<ConversationDTO[]> {
  const memberships = await prisma.participant.findMany({
    where: { userId },
    orderBy: { conversation: { updatedAt: "desc" } },
    include: {
      conversation: {
        include: {
          participants: {
            where: { userId: { not: userId } },
            include: { user: true },
          },
          messages: {
            where: activeMessageWhere(),
            orderBy: { createdAt: "desc" },
            take: 1,
            include: messageInclude,
          },
        },
      },
    },
  });

  const typedMemberships = memberships as ConversationMembershipRow[];
  const conversationIds = typedMemberships.map((membership) => membership.conversationId);
  const unread = conversationIds.length
    ? await prisma.message.groupBy({
        by: ["conversationId"],
        where: {
          conversationId: { in: conversationIds },
          senderId: { not: userId },
          seenAt: null,
          ...activeMessageWhere(),
        },
        _count: { _all: true },
      })
    : [];

  const typedUnread = unread as Array<{ conversationId: string; _count: { _all: number } }>;
  const unreadMap = new Map(typedUnread.map((entry) => [entry.conversationId, entry._count._all]));

  return typedMemberships.flatMap(({ conversation }) => {
    const other = conversation.participants[0]?.user;
    if (!other) return [];

    return [
      {
        id: conversation.id,
        updatedAt: conversation.updatedAt.toISOString(),
        otherUser: toPublicUser(other),
        lastMessage: conversation.messages[0] ? toMessageDTO(conversation.messages[0]) : null,
        unreadCount: unreadMap.get(conversation.id) ?? 0,
      },
    ];
  });
}

export async function getConversationMessages(userId: string, conversationId: string) {
  const participant = await prisma.participant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    include: {
      conversation: {
        include: {
          participants: {
            where: { userId: { not: userId } },
            include: { user: true },
          },
        },
      },
    },
  });

  if (!participant) return null;

  const messages = await prisma.message.findMany({
    where: { conversationId, ...activeMessageWhere() },
    orderBy: { createdAt: "asc" },
    take: 300,
    include: messageInclude,
  });

  const other = participant.conversation.participants[0]?.user;
  if (!other) return null;

  return {
    conversation: {
      id: conversationId,
      updatedAt: participant.conversation.updatedAt.toISOString(),
      otherUser: toPublicUser(other),
      lastMessage: (messages as MessageWithReply[]).at(-1) ? toMessageDTO((messages as MessageWithReply[]).at(-1)!) : null,
      unreadCount: (messages as MessageWithReply[]).filter((message) => message.senderId !== userId && !message.seenAt).length,
    } satisfies ConversationDTO,
    messages: (messages as MessageWithReply[]).map(toMessageDTO),
  };
}
