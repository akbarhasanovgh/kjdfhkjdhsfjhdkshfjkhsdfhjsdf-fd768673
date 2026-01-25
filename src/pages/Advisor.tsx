import { useTranslation } from "react-i18next";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import { UsageBadge } from "@/components/subscription/SubscriptionGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Brain, Send, Loader2, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";

export default function Advisor() {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const { messages, isLoading, sendMessage } = useAIAdvisor(profile);
  const [input, setInput] = useState("");
  const { user } = useAuth();
  const { canPerformAction, getLimits, tier } = useSubscription();
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    
    // Check usage limit before sending
    if (user && !canPerformAction("ai_requests")) {
      const limits = getLimits();
      toast.error(`You've used all ${limits.ai_requests.max} AI requests this month. Upgrade to get more!`);
      return;
    }
    
    // Usage is incremented server-side in the edge function
    sendMessage(input);
    setInput("");
    
    // Invalidate usage query after a short delay to refresh the count
    setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ["usage", user?.id] });
    }, 1000);
  };

  return (
    <Layout showFooter={false}>
      <div className="container max-w-3xl py-8 px-4 flex flex-col h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
            <Brain className="w-5 h-5 text-accent-foreground" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-semibold">{t("advisor.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("advisor.subtitle")}</p>
          </div>
          {user && (
            <UsageBadge usageType="ai_requests" />
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
          {messages.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{t("advisor.emptyState")}</p>
              <p className="text-sm mt-2">{t("advisor.trySuggestion")}</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-lg ${msg.role === "user" ? "bg-primary text-primary-foreground ml-12" : "bg-secondary mr-12"}`}
            >
              <div className="whitespace-pre-wrap text-sm">{msg.content}</div>
            </motion.div>
          ))}
          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex items-center gap-2 text-muted-foreground p-4">
              <Loader2 className="w-4 h-4 animate-spin" /> {t("advisor.thinking")}
            </div>
          )}
        </div>

        {user && !canPerformAction("ai_requests") ? (
          <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/5 text-center">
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
            />
            <Button type="submit" disabled={isLoading || !input.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </form>
        )}
      </div>
    </Layout>
  );
}
