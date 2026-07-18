import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/api";
import { hasValidOrigin } from "@/lib/security";
import { typingSchema } from "@/lib/validation";
import { conversationChannel } from "@/lib/pusher";
import { triggerRealtime } from "@/lib/realtime";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

    const input = typingSchema.parse(await request.json());
    const participant = await prisma.participant.findUnique({
      where: {
        conversationId_userId: {
          conversationId: input.conversationId,
          userId: session.user.id,
        },
      },
      select: { userId: true },
    });
    if (!participant) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await triggerRealtime(conversationChannel(input.conversationId), "typing:update", {
      userId: session.user.id,
      isTyping: input.isTyping,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Could not update typing status");
  }
}
