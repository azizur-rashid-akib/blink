import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/api";
import { hasValidOrigin } from "@/lib/security";
import { rateLimitMessage } from "@/lib/ratelimit";
import { messageSchema } from "@/lib/validation";
import { conversationChannel, userChannel } from "@/lib/pusher";
import { triggerRealtime } from "@/lib/realtime";
import { toMessageDTO } from "@/server/chat";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

    const limited = await rateLimitMessage(session.user.id);
    if (!limited.success) {
      return NextResponse.json({ error: "You are sending messages too quickly" }, { status: 429 });
    }

    const input = messageSchema.parse(await request.json());
    const participant = await prisma.participant.findUnique({
      where: {
        conversationId_userId: {
          conversationId: input.conversationId,
          userId: session.user.id,
        },
      },
      include: {
        conversation: {
          include: {
            participants: { where: { userId: { not: session.user.id } }, select: { userId: true } },
          },
        },
      },
    });

    if (!participant) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    const recipientId = participant.conversation.participants[0]?.userId;
    if (!recipientId) return NextResponse.json({ error: "Recipient not found" }, { status: 409 });

    if (input.replyToId) {
      const reply = await prisma.message.findFirst({
        where: {
          id: input.replyToId,
          conversationId: input.conversationId,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        select: { id: true },
      });
      if (!reply) return NextResponse.json({ error: "Reply target is no longer available" }, { status: 400 });
    }

    if (input.clientId) {
      const duplicate = await prisma.message.findUnique({
        where: {
          senderId_clientId: {
            senderId: session.user.id,
            clientId: input.clientId,
          },
        },
        include: { replyTo: { select: { id: true, content: true, senderId: true } } },
      });
      if (duplicate) return NextResponse.json({ message: toMessageDTO(duplicate) });
    }

    const message = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.message.create({
        data: {
          conversationId: input.conversationId,
          senderId: session.user.id,
          content: input.content,
          replyToId: input.replyToId ?? null,
          clientId: input.clientId,
        },
        include: { replyTo: { select: { id: true, content: true, senderId: true } } },
      });

      await tx.conversation.update({
        where: { id: input.conversationId },
        data: { updatedAt: new Date() },
      });
      return created;
    });

    const dto = toMessageDTO(message);
    await Promise.all([
      triggerRealtime(conversationChannel(input.conversationId), "message:new", dto),
      triggerRealtime(userChannel(recipientId), "inbox:new", {
        conversationId: input.conversationId,
        message: dto,
        sender: {
          id: session.user.id,
          username: session.user.username,
          displayName: session.user.displayName,
        },
      }),
    ]);

    return NextResponse.json({ message: dto }, { status: 201 });
  } catch (error) {
    return apiError(error, "Could not send the message");
  }
}
