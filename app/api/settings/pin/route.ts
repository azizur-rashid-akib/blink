import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/api";
import { hasValidOrigin } from "@/lib/security";
import { changePinSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

    const input = changePinSchema.parse(await request.json());
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { hashedPin: true },
    });
    if (!user || !(await bcrypt.compare(input.currentPin, user.hashedPin))) {
      return NextResponse.json({ error: "Current PIN is incorrect" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: { hashedPin: await bcrypt.hash(input.newPin, 12) },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error, "Could not change your PIN");
  }
}
