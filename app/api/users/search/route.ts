import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { toPublicUser } from "@/server/chat";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const query = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
  if (query.length < 1) return NextResponse.json({ users: [] });

  const users = await prisma.user.findMany({
    where: {
      id: { not: session.user.id },
      username: { startsWith: query, mode: "insensitive" },
    },
    orderBy: { username: "asc" },
    take: 10,
    select: {
      id: true,
      username: true,
      displayName: true,
      bio: true,
      lastSeen: true,
      createdAt: true,
      theme: true,
    },
  });

  return NextResponse.json({ users: users.map(toPublicUser) });
}
