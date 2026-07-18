import type { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/api";
import { hasValidOrigin } from "@/lib/security";
import { deleteAccountSchema } from "@/lib/validation";

export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

    const { pin } = deleteAccountSchema.parse(await request.json());
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { hashedPin: true },
    });
    if (!user || !(await bcrypt.compare(pin, user.hashedPin))) {
      return NextResponse.json({ error: "PIN is incorrect" }, { status: 400 });
    }

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.conversation.deleteMany({
        where: { participants: { some: { userId: session.user.id } } },
      });
      await tx.user.delete({ where: { id: session.user.id } });
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Could not delete your account");
  }
}
