import { useState, useRef, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Send, Sparkles, User, Bot } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  articleTitle: string;
  articleExtract: string;
}

const RESEARCH_AI_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/research-ai`;

const SUGGESTIONS = [
  "Explain this topic in simple terms",
  "What are the key takeaways?",
  "How does this relate to modern research?",
  "Generate study questions about this",
  "What are common misconceptions?",
];

export default function ResearchAIDeepDive({ articleTitle, articleExtract }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const streamResponse = useCallback(
    async (question: string) => {
      setIsLoading(true);
      let assistantContent = "";

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          toast.error("Please log in to use AI Deep Dive.");
          setIsLoading(false);
          return;
        }

        const response = await fetch(RESEARCH_AI_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            action: "deep-dive",
            articleTitle,
            articleExtract,
            question,
          }),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          if (response.status === 403) {
            toast.error(err.error || "Monthly limit reached. Upgrade your plan.");
          } else if (response.status === 429) {
            toast.error("Rate limit reached. Please try again later.");
          } else if (response.status === 402) {
            toast.error("AI credits exhausted.");
          } else {
            toast.error(err.error || "Failed to get AI response");
          }
          setIsLoading(false);
          return;
        }

        if (!response.body) throw new Error("No response body");

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        // Add empty assistant message
        setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let newlineIdx: number;
          while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
            let line = buffer.slice(0, newlineIdx);
            buffer = buffer.slice(newlineIdx + 1);
            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (!line.startsWith("data: ")) continue;

            const jsonStr = line.slice(6).trim();
            if (jsonStr === "[DONE]") break;

            try {
              const parsed = JSON.parse(jsonStr);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                assistantContent += content;
                setMessages((prev) =>
                  prev.map((m, i) =>
                    i === prev.length - 1
                      ? { ...m, content: assistantContent }
                      : m
                  )
                );
              }
            } catch {
              // partial JSON, ignore
            }
          }
        }

        // Flush remaining buffer
        if (buffer.trim()) {
          for (let raw of buffer.split("\n")) {
            if (!raw.startsWith("data: ")) continue;
            const jsonStr = raw.slice(6).trim();
            if (jsonStr === "[DONE]") continue;
            try {
              const parsed = JSON.parse(jsonStr);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                assistantContent += content;
                setMessages((prev) =>
                  prev.map((m, i) =>
                    i === prev.length - 1
                      ? { ...m, content: assistantContent }
                      : m
                  )
                );
              }
            } catch {}
          }
        }
      } catch (e) {
        console.error("AI Deep Dive error:", e);
        toast.error("Failed to get AI response. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [articleTitle, articleExtract]
  );

  const handleSend = (text?: string) => {
    const question = text || input.trim();
    if (!question) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    streamResponse(question);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend();
  };

  return (
    <div className="space-y-4">
      {/* Messages */}
      <ScrollArea className="h-[400px]" ref={scrollRef}>
        <div className="space-y-4 p-1">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <div className="w-14 h-14 bg-secondary flex items-center justify-center mx-auto mb-4">
                <Sparkles className="h-7 w-7 text-yellow-brand" />
              </div>
              <h4 className="font-bold uppercase tracking-tight text-sm mb-2">
                AI Deep Dive
              </h4>
              <p className="text-xs text-muted-foreground mb-4 max-w-sm mx-auto">
                Ask anything about "{articleTitle}" — get explanations,
                study questions, or deeper analysis.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <Button
                    key={s}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => handleSend(s)}
                    disabled={isLoading}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}
            >
              {msg.role === "assistant" && (
                <div className="w-7 h-7 bg-blue-brand flex items-center justify-center shrink-0 mt-1">
                  <Bot className="h-4 w-4 text-white" />
                </div>
              )}
              <Card
                className={`max-w-[85%] ${
                  msg.role === "user"
                    ? "bg-foreground text-background border-foreground"
                    : "border-2 border-foreground/10"
                }`}
              >
                <CardContent className="p-3">
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none text-foreground text-sm">
                      <ReactMarkdown>{msg.content || "..."}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm">{msg.content}</p>
                  )}
                </CardContent>
              </Card>
              {msg.role === "user" && (
                <div className="w-7 h-7 bg-yellow-brand flex items-center justify-center shrink-0 mt-1">
                  <User className="h-4 w-4 text-foreground" />
                </div>
              )}
            </div>
          ))}

          {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
            <div className="flex gap-3">
              <div className="w-7 h-7 bg-blue-brand flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <Card className="border-2 border-foreground/10">
                <CardContent className="p-3">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a follow-up question..."
          className="h-10 border-2 border-foreground"
          disabled={isLoading}
        />
        <Button
          type="submit"
          size="icon"
          className="h-10 w-10 shrink-0"
          disabled={isLoading || !input.trim()}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  );
}
