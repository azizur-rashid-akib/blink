import { z } from "zod";
import { sanitizeMessage, sanitizeSingleLine } from "@/lib/sanitize";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(20, "Username must be at most 20 characters")
  .regex(/^[A-Za-z0-9_]+$/, "Use only letters, numbers, and underscores")
  .transform((value) => value.toLowerCase());

export const pinSchema = z
  .string()
  .regex(/^\d{4,8}$/, "PIN must contain 4–8 digits");

export const authSchema = z.object({
  username: usernameSchema,
  pin: pinSchema,
});

export const registerSchema = authSchema;

export const messageSchema = z.object({
  conversationId: z.string().cuid(),
  content: z.string().max(5000).transform(sanitizeMessage).pipe(z.string().min(1).max(4000)),
  replyToId: z.string().cuid().nullable().optional(),
  clientId: z.string().uuid().optional(),
});

export const seenSchema = z.object({
  conversationId: z.string().cuid(),
});

export const typingSchema = z.object({
  conversationId: z.string().cuid(),
  isTyping: z.boolean(),
});

export const startConversationSchema = z.object({
  userId: z.string().cuid(),
});

export const themeSchema = z.enum([
  "MIDNIGHT",
  "FOREST",
  "AURORA",
  "OCEAN",
  "SUNSET",
  "GRAPHITE",
  "NEON",
  "LAVENDER",
]);

export const profileSchema = z.object({
  displayName: z
    .string()
    .max(50)
    .transform(sanitizeSingleLine)
    .transform((value) => value || null),
  bio: z
    .string()
    .max(160)
    .transform(sanitizeMessage)
    .transform((value) => value || null),
  theme: themeSchema,
});

export const changePinSchema = z.object({
  currentPin: pinSchema,
  newPin: pinSchema,
}).refine((data) => data.currentPin !== data.newPin, {
  message: "Choose a different PIN",
  path: ["newPin"],
});

export const deleteAccountSchema = z.object({ pin: pinSchema });
