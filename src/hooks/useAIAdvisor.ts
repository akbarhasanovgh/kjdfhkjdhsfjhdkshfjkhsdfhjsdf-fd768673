import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Profile } from "./useProfile";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function useAIAdvisor(profile: Profile | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();

  // displayMessage allows showing a different message to the user than what's sent to the AI
  // hiddenContext is prepended to the message for the AI but not shown to the user
  // universityName is forwarded to the edge function so it can tailor the roadmap
  const sendMessage = useCallback(async (input: string, displayMessage?: string, hiddenContext?: string, universityName?: string, language?: "uz" | "en") => {
    const userMsg: Message = { role: "user", content: displayMessage || input };
    // If hiddenContext is provided, prepend it to the input for the AI
    const aiContent = hiddenContext ? `${hiddenContext}\n\nUSER MESSAGE: ${input}` : input;
    const aiMsg: Message = { role: "user", content: aiContent };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    let assistantSoFar = "";
    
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

      // COST OPTIMIZATION: Only send last 4 messages to reduce token usage
      const recentMessages = messages.slice(-4);
      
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
          profile: messages.length === 0 && profile ? {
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
  }, [messages, profile, queryClient]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  // Append a fully-formed user/assistant message pair WITHOUT calling the AI.
  // Used for slash commands (e.g. /wiki) that resolve client-side via a
  // dedicated edge function. Returns the index of the assistant placeholder
  // so the UI can attach inline content (e.g. a WikiPanel) to it.
  const appendCommandTurn = useCallback(
    (userText: string, assistantPlaceholder: string): number => {
      let assistantIndex = 0;
      setMessages((prev) => {
        assistantIndex = prev.length + 1;
        return [
          ...prev,
          { role: "user", content: userText },
          { role: "assistant", content: assistantPlaceholder },
        ];
      });
      return assistantIndex;
    },
    [],
  );

  return { messages, isLoading, sendMessage, clearMessages, appendCommandTurn };
}
