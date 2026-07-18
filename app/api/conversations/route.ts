import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/api";
import { hasValidOrigin } from "@/lib/security";
import { startConversationSchema } from "@/lib/validation";
import { listConversations } from "@/server/chat";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const conversations = await listConversations(session.user.id);
  return NextResponse.json({ conversations });
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

    const { userId } = startConversationSchema.parse(await request.json());
    if (userId === session.user.id) {
      return NextResponse.json({ error: "You cannot message yourself" }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const directKey = [session.user.id, userId].sort().join(":");
    const existing = await prisma.conversation.findUnique({
      where: { directKey },
      select: { id: true },
    });

    const conversation = await prisma.conversation.upsert({
      where: { directKey },
      update: {},
      create: {
        directKey,
        participants: {
          create: [{ userId: session.user.id }, { userId }],
        },
      },
      select: { id: true },
    });

    return NextResponse.json({ conversationId: conversation.id }, { status: existing ? 200 : 201 });
  } catch (error) {
    return apiError(error, "Could not start the conversation");
  }
}
