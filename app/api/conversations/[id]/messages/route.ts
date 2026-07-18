import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getConversationMessages } from "@/server/chat";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const result = await getConversationMessages(session.user.id, id);
  if (!result) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

  return NextResponse.json(result);
}
