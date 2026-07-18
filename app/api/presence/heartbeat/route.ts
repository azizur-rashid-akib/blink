import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hasValidOrigin } from "@/lib/security";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

  const lastSeen = new Date();
  await prisma.user.update({ where: { id: session.user.id }, data: { lastSeen } });
  return NextResponse.json({ lastSeen: lastSeen.toISOString() });
}
