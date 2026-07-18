import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasValidOrigin } from "@/lib/security";
import { conversationChannel } from "@/lib/pusher";
import { triggerRealtime } from "@/lib/realtime";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

  const { id } = await params;
  const message = await prisma.message.findUnique({
    where: { id },
    select: { id: true, senderId: true, conversationId: true },
  });

  if (!message) return NextResponse.json({ ok: true });
  if (message.senderId !== session.user.id) {
    return NextResponse.json({ error: "You can only delete your own messages" }, { status: 403 });
  }

  await prisma.message.delete({ where: { id } });
  await triggerRealtime(conversationChannel(message.conversationId), "message:deleted", {
    messageId: message.id,
  });

  return NextResponse.json({ ok: true });
}
