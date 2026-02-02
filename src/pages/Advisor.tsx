import { useTranslation } from "react-i18next";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import { UsageBadge } from "@/components/subscription/SubscriptionGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useRef, useEffect } from "react";
import { Brain, Send, Loader2, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";

function formatAIResponse(content: string): string {
  let formatted = content
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```\w*\n?/g, '').trim());
  
  return formatted;
}

export default function Advisor() {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const { messages, isLoading, sendMessage } = useAIAdvisor(profile);
  const [input, setInput] = useState("");
  const { user } = useAuth();
  const { canPerformAction, getLimits } = useSubscription();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const hasProcessedInitialPrompt = useRef(false);

  // Handle initial prompt from navigation state
  useEffect(() => {
    const state = location.state as { initialPrompt?: string } | null;
    if (state?.initialPrompt && !hasProcessedInitialPrompt.current && !isLoading && messages.length === 0) {
      hasProcessedInitialPrompt.current = true;
      sendMessage(state.initialPrompt);
      // Clear the state to prevent re-triggering
      window.history.replaceState({}, document.title);
    }
  }, [location.state, sendMessage, isLoading, messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    
    if (user && !canPerformAction("ai_requests")) {
      const limits = getLimits();
      toast.error(`You've used all ${limits.ai_requests.max} AI requests this month. Upgrade to get more!`);
      return;
    }
    
    sendMessage(input);
    setInput("");
    
    setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ["usage", user?.id] });
    }, 1000);
  };

  return (
    <Layout showFooter={false}>
      <div className="container max-w-3xl py-4 sm:py-8 px-3 sm:px-4 flex flex-col h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-accent flex items-center justify-center shrink-0">
            <Brain className="w-4 h-4 sm:w-5 sm:h-5 text-accent-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg sm:text-xl font-semibold">{t("advisor.title")}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground truncate">{t("advisor.subtitle")}</p>
          </div>
          {user && (
            <UsageBadge usageType="ai_requests" />
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 sm:space-y-4 mb-3 sm:mb-4">
          {messages.length === 0 && (
            <div className="text-center py-8 sm:py-12 text-muted-foreground">
              <Brain className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm sm:text-base">{t("advisor.emptyState")}</p>
              <p className="text-xs sm:text-sm mt-2">{t("advisor.trySuggestion")}</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3 sm:p-4 rounded-lg ${msg.role === "user" ? "bg-primary text-primary-foreground ml-8 sm:ml-12" : "bg-secondary mr-8 sm:mr-12"}`}
            >
              <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">
                {msg.role === "assistant" ? formatAIResponse(msg.content) : msg.content}
              </div>
            </motion.div>
          ))}
          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex items-center gap-2 text-muted-foreground p-3 sm:p-4">
              <Loader2 className="w-4 h-4 animate-spin" /> 
              <span className="text-xs sm:text-sm">{t("advisor.thinking")}</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {user && !canPerformAction("ai_requests") ? (
          <div className="p-3 sm:p-4 rounded-lg border border-amber-500/30 bg-amber-500/5 text-center">
            <Lock className="h-5 w-5 mx-auto mb-2 text-amber-500" />
            <p className="text-sm font-medium">Monthly limit reached</p>
            <p className="text-xs text-muted-foreground mb-3">
              You've used all your AI requests for this month
            </p>
            <Button asChild size="sm">
              <a href="/pricing">
                Upgrade for More
              </a>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("advisor.placeholder")}
              disabled={isLoading}
              className="h-11 text-base"
            />
            <Button type="submit" disabled={isLoading || !input.trim()} size="icon" className="h-11 w-11 shrink-0">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        )}
      </div>
    </Layout>
  );
}
