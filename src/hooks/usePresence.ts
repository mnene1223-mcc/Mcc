import { useEffect, useState } from "react";
import { useSupabase, useSupabaseAuth } from "@/src/hooks/useSupabase";

export type PresenceState = "online" | "offline";

export function useUserPresence(userId?: string) {
  const supabase = useSupabase();
  const { user } = useSupabaseAuth();
  const [presence, setPresence] = useState<{ state: PresenceState; lastSeen?: string }>({
    state: "offline",
  });

  useEffect(() => {
    if (!userId || !supabase) return;

    const channelName = `presence:${userId}`;
    const channel = supabase.channel(channelName);

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const userPresence = state[userId];
        if (userPresence && userPresence.length > 0) {
          setPresence({ state: "online" });
        } else {
          setPresence({ state: "offline" });
        }
      })
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        if (key === userId) {
          setPresence({ state: "online" });
        }
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        if (key === userId) {
          setPresence({ state: "offline" });
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && user?.id === userId) {
          await channel.track({
            state: "online",
            last_seen: new Date().toISOString(),
          });
        }
      });

    return () => {
      channel.unsubscribe();
    };
  }, [userId, supabase, user?.id]);

  return presence;
}
