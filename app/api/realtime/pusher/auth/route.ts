import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getPusherServer } from "@/lib/pusher";
import { hasValidOrigin } from "@/lib/security";

function extractConversationId(channelName: string) {
  return channelName.replace(/^private-conversation-/, "");
}

function extractPresenceUserId(channelName: string) {
  return channelName.replace(/^presence-user-/, "");
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

  const form = await request.formData();
  const socketId = form.get("socket_id");
  const channelName = form.get("channel_name");
  if (typeof socketId !== "string" || typeof channelName !== "string") {
    return NextResponse.json({ error: "Invalid channel authorization request" }, { status: 400 });
  }

  if (channelName === `private-user-${session.user.id}`) {
    return NextResponse.json(getPusherServer().authorizeChannel(socketId, channelName));
  }

  if (channelName.startsWith("private-conversation-")) {
    const conversationId = extractConversationId(channelName);
    const participant = await prisma.participant.findUnique({
      where: { conversationId_userId: { conversationId, userId: session.user.id } },
      select: { userId: true },
    });
    if (!participant) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json(getPusherServer().authorizeChannel(socketId, channelName));
  }

  if (channelName.startsWith("presence-user-")) {
    const targetUserId = extractPresenceUserId(channelName);
    const mayObserve =
      targetUserId === session.user.id ||
      Boolean(
        await prisma.participant.findFirst({
          where: {
            userId: session.user.id,
            conversation: { participants: { some: { userId: targetUserId } } },
          },
          select: { userId: true },
        }),
      );

    if (!mayObserve) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json(
      getPusherServer().authorizeChannel(socketId, channelName, {
        user_id: session.user.id,
        user_info: {
          username: session.user.username,
          displayName: session.user.displayName,
        },
      }),
    );
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
