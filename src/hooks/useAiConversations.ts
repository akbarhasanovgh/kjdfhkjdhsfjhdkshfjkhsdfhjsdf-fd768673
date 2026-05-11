import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type AiConversation = {
  id: string;
  user_id: string;
  feature: string;
  title: string | null;
  created_at: string;
  updated_at: string;
};

export type AiMessage = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  model: string | null;
  tokens: number | null;
  created_at: string;
};

/** List the current user's AI conversations, newest first. */
export function useAiConversations(feature?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["ai_conversations", user?.id, feature ?? "all"],
    enabled: !!user?.id,
    staleTime: 30_000,
    queryFn: async (): Promise<AiConversation[]> => {
      let q = supabase
        .from("ai_conversations")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(200);
      if (feature) q = q.eq("feature", feature);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as AiConversation[];
    },
  });
}

/** Load the full message thread for one conversation. */
export function useAiMessages(conversationId: string | null | undefined) {
  return useQuery({
    queryKey: ["ai_messages", conversationId],
    enabled: !!conversationId,
    staleTime: 60_000,
    queryFn: async (): Promise<AiMessage[]> => {
      const { data, error } = await supabase
        .from("ai_messages")
        .select("*")
        .eq("conversation_id", conversationId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as AiMessage[];
    },
  });
}

export async function deleteAiConversation(id: string) {
  // ai_messages has ON DELETE CASCADE → single round-trip removes both.
  const { error } = await supabase.from("ai_conversations").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Bulk-delete all conversations older than `cutoffISO` for the current user.
 * Uses a single DELETE with a server-side filter (cascade clears messages),
 * so the cost is one round-trip regardless of how many rows are removed.
 */
export async function deleteOlderAiConversations(params: {
  userId: string;
  cutoffISO: string;
  feature?: string;
}) {
  let q = supabase
    .from("ai_conversations")
    .delete()
    .eq("user_id", params.userId)
    .lt("updated_at", params.cutoffISO);
  if (params.feature) q = q.eq("feature", params.feature);
  const { error } = await q;
  if (error) throw error;
}

export async function renameAiConversation(id: string, title: string) {
  const { error } = await supabase
    .from("ai_conversations")
    .update({ title })
    .eq("id", id);
  if (error) throw error;
}
