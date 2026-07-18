import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { authSchema } from "@/lib/validation";
import { getClientIp } from "@/lib/security";
import { rateLimitLogin } from "@/lib/ratelimit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  pages: {
    signIn: "/sign-in",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  providers: [
    Credentials({
      name: "Username and PIN",
      credentials: {
        username: { label: "Username", type: "text" },
        pin: { label: "PIN", type: "password" },
      },
      async authorize(rawCredentials, request) {
        const parsed = authSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const ip = getClientIp(request);
        const limited = await rateLimitLogin(`${ip}:${parsed.data.username}`);
        if (!limited.success) return null;

        const user = await prisma.user.findUnique({
          where: { username: parsed.data.username },
        });
        if (!user) {
          await bcrypt.compare(parsed.data.pin, "$2b$12$ZQJqL1zEJgGue8qQ40wA4e4uE2CTY5G4jTrY3oFA9iZKhAUVJ2nPm");
          return null;
        }

        const validPin = await bcrypt.compare(parsed.data.pin, user.hashedPin);
        if (!validPin) return null;

        await prisma.user.update({
          where: { id: user.id },
          data: { lastSeen: new Date() },
        });

        return {
          id: user.id,
          name: user.displayName ?? user.username,
          username: user.username,
          displayName: user.displayName,
          bio: user.bio,
          theme: user.theme,
          createdAt: user.createdAt.toISOString(),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.username = user.username;
        token.displayName = user.displayName;
        token.bio = user.bio;
        token.theme = user.theme;
        token.createdAt = user.createdAt;
      }

      if (trigger === "update" && session?.user) {
        token.displayName = session.user.displayName ?? token.displayName;
        token.bio = session.user.bio ?? token.bio;
        token.theme = session.user.theme ?? token.theme;
      }

      return token;
    },
    session({ session, token }) {
      const authToken = token as typeof token & {
        id: string;
        username: string;
        displayName: string | null;
        bio: string | null;
        theme: typeof session.user.theme;
        createdAt: string;
      };
      session.user.id = authToken.id;
      session.user.username = authToken.username;
      session.user.displayName = authToken.displayName;
      session.user.bio = authToken.bio;
      session.user.theme = authToken.theme;
      session.user.createdAt = authToken.createdAt;
      session.user.name = authToken.displayName ?? authToken.username;
      return session;
    },
  },
});
