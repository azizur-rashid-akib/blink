import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/api";
import { hasValidOrigin } from "@/lib/security";
import { seenSchema } from "@/lib/validation";
import { expiresAfterSeen } from "@/utils/message-expiry";
import { conversationChannel } from "@/lib/pusher";
import { triggerRealtime } from "@/lib/realtime";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

    const { conversationId } = seenSchema.parse(await request.json());
    const membership = await prisma.participant.findUnique({
      where: { conversationId_userId: { conversationId, userId: session.user.id } },
      select: { userId: true },
    });
    if (!membership) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const seenAt = new Date();
    const expiresAt = expiresAfterSeen(seenAt);

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const rows = await tx.message.updateManyAndReturn({
        where: {
          conversationId,
          senderId: { not: session.user.id },
          seenAt: null,
        },
        data: { seenAt, expiresAt },
        select: { id: true },
      });

      await tx.participant.update({
        where: { conversationId_userId: { conversationId, userId: session.user.id } },
        data: { lastReadAt: seenAt },
      });
      return rows as Array<{ id: string }>;
    });

    const ids = (updated as Array<{ id: string }>).map((message) => message.id);
    if (!ids.length) return NextResponse.json({ updated: 0 });

    await triggerRealtime(conversationChannel(conversationId), "message:seen", {
      messageIds: ids,
      seenBy: session.user.id,
      seenAt: seenAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    });

    return NextResponse.json({ updated: ids.length, messageIds: ids, seenAt, expiresAt });
  } catch (error) {
    return apiError(error, "Could not mark messages as seen");
  }
}
