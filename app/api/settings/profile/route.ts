import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/api";
import { hasValidOrigin } from "@/lib/security";
import { profileSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!hasValidOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });

    const input = profileSchema.parse(await request.json());
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: input,
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        theme: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      user: { ...user, createdAt: user.createdAt.toISOString() },
    });
  } catch (error) {
    return apiError(error, "Could not update your profile");
  }
}
