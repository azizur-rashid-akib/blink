import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { getClientIp, hasValidOrigin } from "@/lib/security";
import { rateLimitRegistration } from "@/lib/ratelimit";
import { apiError } from "@/lib/api";

export async function POST(request: Request) {
  try {
    if (!hasValidOrigin(request)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }

    const ip = getClientIp(request);
    const limited = await rateLimitRegistration(ip);
    if (!limited.success) {
      return NextResponse.json(
        { error: "Too many accounts created from this network. Try again later." },
        { status: 429 },
      );
    }

    const input = registerSchema.parse(await request.json());
    const existing = await prisma.user.findUnique({ where: { username: input.username } });
    if (existing) {
      return NextResponse.json({ error: "That username is already taken" }, { status: 409 });
    }

    const hashedPin = await bcrypt.hash(input.pin, 12);
    const user = await prisma.user.create({
      data: { username: input.username, hashedPin },
      select: { id: true, username: true },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return apiError(error, "Could not create your account");
  }
}
