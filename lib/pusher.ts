import Pusher from "pusher";

let instance: Pusher | null = null;

export function getPusherServer() {
  if (instance) return instance;

  const appId = process.env.PUSHER_APP_ID;
  const key = process.env.PUSHER_KEY;
  const secret = process.env.PUSHER_SECRET;
  const cluster = process.env.PUSHER_CLUSTER;

  if (!appId || !key || !secret || !cluster) {
    throw new Error("Pusher server environment variables are missing");
  }

  instance = new Pusher({ appId, key, secret, cluster, useTLS: true });
  return instance;
}

export function conversationChannel(id: string) {
  return `private-conversation-${id}`;
}

export function presenceUserChannel(id: string) {
  return `presence-user-${id}`;
}

export function userChannel(id: string) {
  return `private-user-${id}`;
}
