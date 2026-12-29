import { supabase } from "./supabase.js";

function extractPresence(state) {
  const entries = [];
  for (const [key, metas] of Object.entries(state || {})) {
    if (!Array.isArray(metas) || !metas.length) continue;
    const meta =
      metas.find((item) => item && typeof item === "object") || metas[0];
    entries.push({
      id: typeof meta?.id === "string" ? meta.id : key,
      name: meta?.name,
      joinedAt: meta?.joinedAt,
      raceId: meta?.raceId ?? null,
    });
  }
  return entries;
}

export function createSupabaseRoomTransport(client = supabase) {
  if (!client) return null;
  return {
    connect({ channelName, selfId, onPresence, onBroadcast, onStatus }) {
      let closed = false;
      const channel = client.channel(channelName, {
        config: {
          broadcast: { self: false },
          presence: { key: selfId },
        },
      });

      channel.on("presence", { event: "sync" }, () => {
        if (!closed) onPresence(extractPresence(channel.presenceState()));
      });

      for (const event of ["start", "progress", "finish"]) {
        channel.on("broadcast", { event }, (message) => {
          if (!closed) onBroadcast(event, message?.payload);
        });
      }

      channel.subscribe((status) => {
        if (closed) return;
        if (status === "SUBSCRIBED") {
          onPresence(extractPresence(channel.presenceState()));
          onStatus("connected");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          onStatus("error");
        } else if (status === "CLOSED") {
          onStatus("disconnected");
        }
      });

      return {
        track(presenceState) {
          if (closed) return;
          channel.track(presenceState).catch(() => {});
        },
        send(event, payload) {
          if (closed) return;
          channel.send({ type: "broadcast", event, payload }).catch(() => {});
        },
        disconnect() {
          if (closed) return;
          closed = true;
          channel.untrack().catch(() => {});
          client.removeChannel(channel);
        },
      };
    },
  };
}

export function getRoomTransport() {
  if (import.meta.env.DEV && globalThis.__roomTransport) {
    return globalThis.__roomTransport;
  }
  return createSupabaseRoomTransport(supabase);
}
