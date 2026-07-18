export const MESSAGE_TTL_MS = 24 * 60 * 60 * 1000;

export function expiresAfterSeen(seenAt: Date) {
  return new Date(seenAt.getTime() + MESSAGE_TTL_MS);
}

export function isMessageExpired(expiresAt: string | Date | null, now = Date.now()) {
  return Boolean(expiresAt && new Date(expiresAt).getTime() <= now);
}
