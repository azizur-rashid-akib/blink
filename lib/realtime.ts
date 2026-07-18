import { getPusherServer } from "@/lib/pusher";

export async function triggerRealtime(channel: string, event: string, data: unknown) {
  try {
    await getPusherServer().trigger(channel, event, data);
  } catch (error) {
    console.error(`Realtime event failed (${event} on ${channel})`, error);
  }
}
