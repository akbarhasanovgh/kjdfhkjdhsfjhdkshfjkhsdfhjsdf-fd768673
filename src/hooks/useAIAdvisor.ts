import { useState, useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Profile } from "./useProfile";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

const ACTIVE_CONVERSATION_KEY = "advisor:activeConversationId";

function getStoredConversationId() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACTIVE_CONVERSATION_KEY);
}

function makeConversationTitle(text?: string) {
  const cleaned = (text ?? "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "AI Ustoz suhbati";
  return cleaned.length > 72 ? `${cleaned.slice(0, 69)}…` : cleaned;
}

function toUiMessages(rows: Array<{ role: string; content: string }>): Message[] {
  return rows
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
}

export function useAIAdvisor(profile: Profile | null) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const [activeConversationId, setActiveConversationIdState] = useState<string | null>(() => getStoredConversationId());
  const activeConversationIdRef = useRef<string | null>(activeConversationId);
  const messagesRef = useRef<Message[]>([]);
  const queryClient = useQueryClient();

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const setActiveConversationId = useCallback((id: string | null) => {
    activeConversationIdRef.current = id;
    setActiveConversationIdState(id);
    if (typeof window !== "undefined") {
      if (id) window.localStorage.setItem(ACTIVE_CONVERSATION_KEY, id);
      else window.localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
    }
  }, []);

  const loadConversation = useCallback(
    async (conversationId: string) => {
      if (!user?.id) return;
      setIsHydrating(true);
      try {
        const { data, error } = await supabase
          .from("ai_messages")
          .select("role, content, created_at")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true });
        if (error) throw error;
        setMessages(toUiMessages(data ?? []));
        setActiveConversationId(conversationId);
      } finally {
        setIsHydrating(false);
      }
    },
    [setActiveConversationId, user?.id],
  );

  useEffect(() => {
    if (!user?.id) {
      setMessages([]);
      setActiveConversationId(null);
      setIsHydrating(false);
      return;
    }

    let cancelled = false;
    const hydrate = async () => {
      setIsHydrating(true);
      try {
        let conversationId = activeConversationIdRef.current;

        if (conversationId) {
          const { data: existing } = await supabase
            .from("ai_conversations")
            .select("id")
            .eq("id", conversationId)
            .eq("feature", "advisor")
            .maybeSingle();
          if (!existing) conversationId = null;
        }

        if (!conversationId) {
          const { data: latest } = await supabase
            .from("ai_conversations")
            .select("id")
            .eq("feature", "advisor")
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          conversationId = latest?.id ?? null;
        }

        if (!conversationId) {
          if (!cancelled) {
            setMessages([]);
            setActiveConversationId(null);
          }
          return;
        }

        const { data, error } = await supabase
          .from("ai_messages")
          .select("role, content, created_at")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true });
        if (error) throw error;

        if (!cancelled) {
          setMessages(toUiMessages(data ?? []));
          setActiveConversationId(conversationId);
        }
      } catch (error) {
        console.error("AI Advisor hydrate error:", error);
        if (!cancelled) setMessages([]);
      } finally {
        if (!cancelled) setIsHydrating(false);
      }
    };

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [setActiveConversationId, user?.id]);

  const ensureConversation = useCallback(
    async (titleSource?: string) => {
      if (!user?.id) throw new Error("Not authenticated");
      const currentId = activeConversationIdRef.current;
      if (currentId) return currentId;

      const { data, error } = await supabase
        .from("ai_conversations")
        .insert({
          user_id: user.id,
          feature: "advisor",
          title: makeConversationTitle(titleSource),
        })
        .select("id")
        .single();

      if (error) throw error;
      setActiveConversationId(data.id);
      queryClient.invalidateQueries({ queryKey: ["ai_conversations"] });
      return data.id;
    },
    [queryClient, setActiveConversationId, user?.id],
  );

  const saveMessage = useCallback(
    async (conversationId: string, message: Message, model?: string | null) => {
      if (!user?.id) return;
      const { error } = await supabase.from("ai_messages").insert({
        conversation_id: conversationId,
        user_id: user.id,
        role: message.role,
        content: message.content,
        model: model ?? null,
      });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["ai_conversations"] });
      queryClient.invalidateQueries({ queryKey: ["ai_messages", conversationId] });
    },
    [queryClient, user?.id],
  );

  // displayMessage allows showing a different message to the user than what's sent to the AI
  // hiddenContext is prepended to the message for the AI but not shown to the user
  // universityName is forwarded to the edge function so it can tailor the roadmap
  const sendMessage = useCallback(async (input: string, displayMessage?: string, hiddenContext?: string, universityName?: string, language?: "uz" | "en") => {
    const userMsg: Message = { role: "user", content: displayMessage || input };
    // If hiddenContext is provided, prepend it to the input for the AI
    const aiContent = hiddenContext ? `${hiddenContext}\n\nUSER MESSAGE: ${input}` : input;
    const aiMsg: Message = { role: "user", content: aiContent };
    const currentMessages = messagesRef.current;
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    let assistantSoFar = "";
    let conversationId: string | null = null;
    
    const upsertAssistant = (nextChunk: string) => {
      assistantSoFar += nextChunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      // Get the current session for proper authentication
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      conversationId = await ensureConversation(userMsg.content);
      await saveMessage(conversationId, userMsg);

      // COST OPTIMIZATION: Only send last 4 messages to reduce token usage
      const recentMessages = currentMessages.slice(-4);
      
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-advisor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ 
          messages: [...recentMessages.map(m => ({ role: m.role, content: m.content })), aiMsg],
          universityName,
          language,
          // Only send profile on first message to save tokens
          profile: currentMessages.length === 0 && profile ? {
            full_name: profile.full_name,
            country: profile.country,
            grade: profile.grade,
            age: profile.age,
            field_of_study: profile.field_of_study,
            target_countries: profile.target_countries,
            sat_score: profile.sat_score,
            ielts_score: profile.ielts_score,
            toefl_score: profile.toefl_score,
            has_tests: profile.has_tests,
            extracurriculars: profile.extracurriculars,
          } : undefined,
        }),
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to get response");
      }
      
      if (!resp.body) {
        throw new Error("No response body");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      if (assistantSoFar.trim() && conversationId) {
        await saveMessage(
          conversationId,
          { role: "assistant", content: assistantSoFar },
          "google/gemini-2.5-flash-lite",
        );
      }
    } catch (error) {
      console.error("AI Advisor error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: `Sorry, I encountered an error: ${errorMessage}. Please try again.` },
      ]);
    } finally {
      setIsLoading(false);
      queryClient.invalidateQueries({ queryKey: ["usage"] });
    }
  }, [ensureConversation, profile, queryClient, saveMessage]);

  const clearMessages = useCallback(() => {
    messagesRef.current = [];
    setMessages([]);
    setActiveConversationId(null);
  }, [setActiveConversationId]);

  // Append a fully-formed user/assistant message pair WITHOUT calling the AI.
  // Used for slash commands (e.g. /wiki) that resolve client-side via a
  // dedicated edge function. Returns the index of the assistant placeholder
  // so the UI can attach inline content (e.g. a WikiPanel) to it.
  const appendCommandTurn = useCallback(
    async (userText: string, assistantPlaceholder: string): Promise<number> => {
      let assistantIndex = 0;
      setMessages((prev) => {
        assistantIndex = prev.length + 1;
        return [
          ...prev,
          { role: "user", content: userText },
          { role: "assistant", content: assistantPlaceholder },
        ];
      });
      try {
        const conversationId = await ensureConversation(userText);
        await saveMessage(conversationId, { role: "user", content: userText });
        await saveMessage(conversationId, { role: "assistant", content: assistantPlaceholder });
      } catch (error) {
        console.error("AI Advisor command save error:", error);
      }
      return assistantIndex;
    },
    [ensureConversation, saveMessage],
  );

  return {
    messages,
    isLoading,
    isHydrating,
    activeConversationId,
    sendMessage,
    clearMessages,
    appendCommandTurn,
    loadConversation,
  };
}
