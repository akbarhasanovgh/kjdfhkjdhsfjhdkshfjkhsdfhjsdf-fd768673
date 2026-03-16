import { useTranslation } from "react-i18next";
import { Layout } from "@/components/Layout";
import { useSEO } from "@/hooks/useSEO";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import { useCreateNotebook } from "@/hooks/useNotebooks";
import { UsageBadge } from "@/components/subscription/SubscriptionGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useState, useRef, useEffect } from "react";
import { Brain, Send, Loader2, Lock, Bookmark, Sparkles, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

function formatAIResponse(content: string): string {
  let formatted = content
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```\w*\n?/g, '').trim());
  
  return formatted;
}

function convertToNotebookHTML(content: string): string {
  let html = content;
  
  html = html.replace(/^### (.+)$/gm, '<h2 class="text-xl font-semibold my-2">$1</h2>');
  html = html.replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold my-2">$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold my-2">$1</h1>');
  
  html = html.replace(/^(\d+)\.\s*([A-Z][A-Z\s&]+):?\s*$/gm, '<h2 class="text-xl font-semibold my-3">$1. $2</h2>');
  html = html.replace(/^(\d+)\)\s*([A-Z][A-Z\s&]+):?\s*$/gm, '<h2 class="text-xl font-semibold my-3">$1. $2</h2>');
  
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  
  const lines = html.split('\n');
  let inList = false;
  let result: string[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isBullet = /^[-•*]\s+/.test(line.trim());
    const isNumberedItem = /^\d+\.\s+[a-z]/.test(line.trim());
    
    if (isBullet || isNumberedItem) {
      if (!inList) {
        result.push('<ul style="list-style-type: disc; padding-left: 1.5rem; margin: 0.5rem 0;">');
        inList = true;
      }
      const cleanLine = line.trim().replace(/^[-•*]\s+/, '').replace(/^\d+\.\s+/, '');
      result.push(`<li style="margin: 0.25rem 0;">${cleanLine}</li>`);
    } else {
      if (inList) {
        result.push('</ul>');
        inList = false;
      }
      
      if (line.trim() && !line.includes('<h1') && !line.includes('<h2')) {
        result.push(`<p style="margin: 0.5rem 0;">${line}</p>`);
      } else if (line.includes('<h1') || line.includes('<h2')) {
        result.push(line);
      } else if (!line.trim()) {
        result.push('<br/>');
      }
    }
  }
  
  if (inList) {
    result.push('</ul>');
  }
  
  html = result.join('\n')
    .replace(/(<br\/>){3,}/g, '<br/><br/>')
    .replace(/<p style="[^"]*"><\/p>/g, '')
    .replace(/<p style="[^"]*"><br\/><\/p>/g, '');
  
  return html;
}

function extractUniversityName(content: string): string | null {
  const patterns = [
    /(?:roadmap|accepted|admission|apply|applying|get into|entrance).*?(?:to|into|for|at)\s+([A-Z][A-Za-z\s&'.-]+(?:University|Institute|College|School|MIT|Harvard|Stanford|Yale|Princeton|Columbia|Berkeley|UCLA|Caltech|Oxford|Cambridge))/i,
    /([A-Z][A-Za-z\s&'.-]*(?:University|Institute|College|MIT|Harvard|Stanford|Yale|Princeton|Columbia|Berkeley|UCLA|Caltech|Oxford|Cambridge))/i,
    /(?:University of [A-Z][A-Za-z\s]+)/i,
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match) {
      let name = match[1] || match[0];
      name = name.trim().replace(/\s+/g, ' ');
      if (name.length > 50) {
        name = name.substring(0, 50).trim();
      }
      return name;
    }
  }
  return null;
}

export default function Advisor() {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const { messages, isLoading, sendMessage } = useAIAdvisor(profile);

  useSEO({
    title: "AI Ustoz – shaxsiy maslahatchi",
    description: "AI yordamida universitetga topshirish, test tayyorgarlik va karyera bo'yicha shaxsiy maslahat oling.",
    keywords: "AI maslahatchi, universitetga topshirish maslahat, college counselor, AI advisor",
  });
  const [input, setInput] = useState("");
  const { user } = useAuth();
  const { canPerformAction, getLimits, isPremium } = useSubscription();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const hasProcessedInitialPrompt = useRef(false);
  const [savedMessages, setSavedMessages] = useState<Set<number>>(new Set());

  const createNotebook = useCreateNotebook();

  useEffect(() => {
    const state = location.state as { 
      initialPrompt?: string; 
      displayMessage?: string; 
      universityName?: string;
      initialMessage?: string;
      hiddenContext?: string;
    } | null;
    
    if (state && !hasProcessedInitialPrompt.current && !isLoading && messages.length === 0) {
      hasProcessedInitialPrompt.current = true;
      
      if (state.initialMessage && state.hiddenContext) {
        sendMessage(state.initialMessage, state.initialMessage, state.hiddenContext);
      } else if (state.initialPrompt) {
        const displayText = state.displayMessage || state.initialPrompt;
        sendMessage(state.initialPrompt, displayText);
      }
      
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
      toast.error(`Siz bu oy ${limits.ai_requests.max} ta AI so'rovdan foydalandingiz. Ko'proq olish uchun obunani yangilang!`);
      return;
    }
    
    sendMessage(input);
    setInput("");
    
    // Refresh usage data after the AI call
    setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ["usage", user?.id] });
    }, 2000);
  };

  const handleSaveRoadmap = (content: string, messageIndex: number) => {
    if (!isPremium) {
      toast.error("Saving roadmaps is a Premium feature. Upgrade to save your roadmaps!");
      return;
    }

    const universityName = extractUniversityName(content);
    const title = universityName 
      ? `${universityName} Roadmap` 
      : `Roadmap - ${new Date().toLocaleDateString()}`;

    const htmlContent = convertToNotebookHTML(content);

    createNotebook.mutate(
      { 
        title, 
        content: htmlContent, 
        folder: "Saved" 
      },
      {
        onSuccess: () => {
          setSavedMessages(prev => new Set(prev).add(messageIndex));
          toast.success(
            <div className="flex flex-col gap-1">
              <span>Roadmap saqlandi!</span>
              <button 
                onClick={() => navigate('/learning/notebook')}
                className="text-xs underline text-left"
              >
                Inshoda ko'rish →
              </button>
            </div>
          );
        },
        onError: () => {
          toast.error("Failed to save roadmap. Please try again.");
        },
      }
    );
  };

  return (
    <Layout showFooter={false}>
      <div className="min-h-[calc(100vh-4rem)] flex flex-col">
        {/* Header — consistent accent color instead of jarring black */}
        <div className="border-b-2 border-foreground bg-foreground text-background">
          <div className="container max-w-4xl py-6 sm:py-8 px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-background flex items-center justify-center">
                  <Brain className="w-6 h-6 sm:w-7 sm:h-7 text-foreground" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
                    {t("advisor.title")}
                  </h1>
                  <p className="text-sm text-background/60">{t("advisor.subtitle")}</p>
                </div>
              </div>
              {user && <UsageBadge usageType="ai_requests" />}
            </motion.div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 container max-w-4xl py-4 sm:py-6 px-4 flex flex-col">
          <div className="flex-1 overflow-y-auto space-y-4 mb-4">
            {messages.length === 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16 sm:py-24"
              >
                <div className="w-20 h-20 bg-secondary flex items-center justify-center mx-auto mb-6">
                  <Brain className="w-10 h-10 opacity-50" />
                </div>
                <h2 className="text-xl font-bold uppercase tracking-tight mb-2">
                  {t("advisor.emptyState")}
                </h2>
                <p className="text-muted-foreground max-w-md mx-auto">
                  {t("advisor.trySuggestion")}
                </p>
                
                {/* Quick prompts */}
                <div className="mt-8 flex flex-wrap justify-center gap-2 max-w-lg mx-auto">
                  {[
                    { key: "chooseUni", fallback: "Help me choose a university" },
                    { key: "reviewExtras", fallback: "Review my extracurriculars" },
                    { key: "satTips", fallback: "SAT preparation tips" },
                  ].map(({ key, fallback }) => (
                    <Button
                      key={key}
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setInput(t(`advisor.quickPrompts.${key}`, fallback));
                      }}
                      className="text-xs"
                    >
                      <Sparkles className="h-3 w-3 mr-1" />
                      {t(`advisor.quickPrompts.${key}`, fallback)}
                    </Button>
                  ))}
                </div>
              </motion.div>
            )}
            
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "relative group",
                  msg.role === "user" ? "ml-8 sm:ml-16" : "mr-8 sm:mr-16"
                )}
              >
                <Card className={cn(
                  "border-2",
                  msg.role === "user" 
                    ? "bg-foreground text-background border-foreground" 
                    : "bg-secondary border-foreground/20"
                )}>
                  <CardContent className="p-4 sm:p-5">
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {msg.role === "assistant" ? formatAIResponse(msg.content) : msg.content}
                    </div>
                  </CardContent>
                </Card>
                
                {/* Save button for assistant messages */}
                {msg.role === "assistant" && user && msg.content.length > 200 && (
                  <AnimatePresence>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="absolute -bottom-3 right-4"
                    >
                      {savedMessages.has(i) ? (
                        <div className="flex items-center gap-1 text-xs bg-accent text-accent-foreground px-3 py-1.5 font-bold uppercase tracking-wide">
                          <Bookmark className="h-3 w-3 fill-current" />
                          Saved
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1 bg-background font-bold uppercase"
                          onClick={() => handleSaveRoadmap(msg.content, i)}
                          disabled={createNotebook.isPending}
                        >
                          {!isPremium && <Lock className="h-3 w-3" />}
                          <Bookmark className="h-3 w-3" />
                          {isPremium ? "Save" : "Premium"}
                        </Button>
                      )}
                    </motion.div>
                  </AnimatePresence>
                )}
              </motion.div>
            ))}
            
            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex items-center gap-3 p-4 bg-secondary border-2 border-foreground/20 mr-8 sm:mr-16">
                <Loader2 className="w-5 h-5 animate-spin" /> 
                <span className="text-sm font-medium">{t("advisor.thinking")}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          {user && !canPerformAction("ai_requests") ? (
            <Card className="border-2 border-accent bg-accent/10">
              <CardContent className="py-6 text-center">
                <div className="w-12 h-12 bg-accent flex items-center justify-center mx-auto mb-3">
                  <Lock className="h-6 w-6 text-accent-foreground" />
                </div>
                <p className="font-bold uppercase tracking-tight mb-1">{t("advisor.monthlyLimitReached")}</p>
                <p className="text-sm text-muted-foreground mb-4">
                  {t("advisor.usedAllRequests")}
                </p>
                <Button asChild>
                  <Link to="/pricing">
                    {t("advisor.upgradeForMore")}
                    <ArrowUpRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <form onSubmit={handleSubmit} className="flex gap-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("advisor.placeholder")}
                disabled={isLoading}
                className="h-12 text-base"
              />
              <Button 
                type="submit" 
                disabled={isLoading || !input.trim()} 
                size="icon" 
                className="h-12 w-12 shrink-0"
              >
                <Send className="w-5 h-5" />
              </Button>
            </form>
          )}
        </div>
      </div>
    </Layout>
  );
}
