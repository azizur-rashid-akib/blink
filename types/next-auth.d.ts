import type { DefaultSession } from "next-auth";
import type { Theme } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      username: string;
      displayName: string | null;
      bio: string | null;
      theme: Theme;
      createdAt: string;
    } & DefaultSession["user"];
  }

  interface User {
    username: string;
    displayName: string | null;
    bio: string | null;
    theme: Theme;
    createdAt: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    username: string;
    displayName: string | null;
    bio: string | null;
    theme: Theme;
    createdAt: string;
  }
}
