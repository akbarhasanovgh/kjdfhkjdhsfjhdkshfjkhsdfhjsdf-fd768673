import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { 
  Bot, 
  Send, 
  Loader2, 
  Lock, 
  Crown, 
  Sparkles,
  MessageSquare,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { useSubscription, useIncrementUsage, useCheckUsageLimit } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Markdown from "react-markdown";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface CourseAIHelperProps {
  courseName: string;
  videoTitle?: string;
  className?: string;
  embedded?: boolean; // When true, shows the chat directly without toggle button
}

export function CourseAIHelper({ courseName, videoTitle, className, embedded = false }: CourseAIHelperProps) {
  const { user } = useAuth();
  const { tier, canPerformAction } = useSubscription();
  const incrementUsage = useIncrementUsage();
  const checkLimit = useCheckUsageLimit();
  const [isOpen, setIsOpen] = useState(embedded); // Start open if embedded
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isFreeUser = tier === "free";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading || !user) return;

    // Check usage limit
    const canProceed = await checkLimit.mutateAsync("ai_requests");
    if (!canProceed) {
      toast.error("You've reached your monthly AI request limit. Upgrade for more!");
      return;
    }

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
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
      const hiddenContext = `You are an AI learning assistant helping a student understand course material.

COURSE CONTEXT:
- Course: ${courseName}
${videoTitle ? `- Current Video: ${videoTitle}` : ""}

YOUR ROLE:
1. Help the student understand concepts from this course
2. Explain difficult terms and definitions clearly
3. Answer questions about the course content
4. Provide examples and analogies to clarify concepts
5. If asked about word definitions, explain them in the context of the course topic
6. Be encouraging and supportive

GUIDELINES:
- Keep explanations clear and concise
- Use bullet points and formatting for readability
- If you don't know something specific to this course, say so
- Always relate your answers back to the learning context
- Encourage the student to continue learning

Now respond to the student's question:`;

      // Get session for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-advisor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          messages: [
            ...messages.map(m => ({ role: m.role, content: m.content })),
            { role: "user", content: `${hiddenContext}\n\n${userMessage}` }
          ],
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
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Increment usage on success
      await incrementUsage.mutateAsync("ai_requests");
    } catch (error) {
      console.error("AI Helper error:", error);
      toast.error("Failed to get response. Please try again.");
      // Remove the last user message if there was an error
      setMessages(prev => prev.slice(0, -1));
      setInput(userMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Premium wall for free users
  if (isFreeUser) {
    return (
      <div className={cn(embedded ? "h-full flex items-center justify-center" : "border-t", className)}>
        <div className={cn(embedded ? "text-center p-4" : "m-4")}>
          <Lock className="h-8 w-8 mx-auto mb-3 text-amber-500" />
          <h3 className="font-semibold mb-2 flex items-center justify-center gap-2">
            <Bot className="h-5 w-5" />
            AI Learning Assistant - Premium Feature
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Get instant help understanding course concepts, definitions, and more. 
            Available for Premium and Elite users.
          </p>
          <Link to="/pricing">
            <Button className="gap-2">
              <Crown className="h-4 w-4" />
              Upgrade to Access
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <div className={cn(embedded ? "h-full flex items-center justify-center" : "border-t", className)}>
        <div className="text-center p-4">
          <Bot className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
          <h3 className="font-semibold mb-2">AI Learning Assistant</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Sign in to get AI-powered help with course concepts.
          </p>
          <Link to="/auth">
            <Button size="sm">Sign In</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Embedded mode - always show chat
  if (embedded) {
    return (
      <div className={cn("flex flex-col h-full", className)}>
        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="text-center py-6">
              <MessageSquare className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-3">
                Ask me anything about this course!
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {[
                  "Explain this concept",
                  "What does this word mean?",
                  "Give me an example",
                ].map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => setInput(suggestion)}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border"
                    )}
                  >
                    {message.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <Markdown>{message.content}</Markdown>
                      </div>
                    ) : (
                      <p>{message.content}</p>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-card border rounded-lg px-3 py-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        {/* Input */}
        <div className="p-3 border-t bg-card">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about concepts, definitions..."
              className="min-h-[40px] max-h-[80px] resize-none text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <Button
              size="icon"
              onClick={sendMessage}
              disabled={!input.trim() || isLoading}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Non-embedded mode with toggle button
  return (
    <div className={cn("border-t", className)}>
      {/* Toggle Button */}
      {!isOpen && (
        <div className="p-4">
          <Button 
            onClick={() => setIsOpen(true)}
            className="w-full gap-2"
            variant="outline"
          >
            <Bot className="h-4 w-4" />
            <Sparkles className="h-4 w-4" />
            AI Learning Assistant
            <Badge variant="secondary" className="ml-2">
              {tier === "premium" ? "Premium" : "Elite"}
            </Badge>
          </Button>
        </div>
      )}

      {/* Chat Interface */}
      {isOpen && (
        <div className="flex flex-col bg-muted/30 h-[300px]">
          {/* Header */}
          <div className="p-3 border-b bg-card flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <span className="font-semibold text-sm">AI Learning Assistant</span>
              <Badge variant="outline" className="text-xs hidden sm:inline-flex">
                {courseName}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="text-center py-6">
                <MessageSquare className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
                <p className="text-sm text-muted-foreground mb-3">
                  Ask me anything about this course!
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {[
                    "Explain this concept",
                    "What does this word mean?",
                    "Give me an example",
                  ].map((suggestion) => (
                    <Button
                      key={suggestion}
                      variant="outline"
                      size="sm"
                      className="text-xs"
                      onClick={() => setInput(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex",
                      message.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-card border"
                      )}
                    >
                      {message.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <Markdown>{message.content}</Markdown>
                        </div>
                      ) : (
                        <p>{message.content}</p>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-card border rounded-lg px-3 py-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Input */}
          <div className="p-3 border-t bg-card">
            <div className="flex gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about concepts, definitions..."
                className="min-h-[40px] max-h-[80px] resize-none text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />
              <Button
                size="icon"
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
