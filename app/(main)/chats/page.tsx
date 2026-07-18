import type { Metadata } from "next";
import { auth } from "@/auth";
import { ChatShell } from "@/components/chat/chat-shell";

export const metadata: Metadata = { title: "Chats" };
export const dynamic = "force-dynamic";

export default async function ChatsPage({
  searchParams,
}: {
  searchParams: Promise<{ conversation?: string }>;
}) {
  const session = await auth();
  const params = await searchParams;
  return <ChatShell initialUser={session!.user} initialConversationId={params.conversation ?? null} />;
}
