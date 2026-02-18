import { useTranslation } from "react-i18next";
import { Layout } from "@/components/Layout";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import { useCreateNotebook } from "@/hooks/useNotebooks";
import { UsageBadge } from "@/components/subscription/SubscriptionGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
      toast.error(`You've used all ${limits.ai_requests.max} AI requests this month. Upgrade to get more!`);
      return;
    }
    
    sendMessage(input);
    setInput("");
    
    setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ["usage", user?.id] });
    }, 1000);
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
              <span>Roadmap saved to Notebook!</span>
              <button 
                onClick={() => navigate('/learning/notebook')}
                className="text-xs underline text-left"
              >
                View in Notebook →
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
        {/* Header */}
        <div className="border-b border-border/40">
          <div className="container max-w-3xl py-8 sm:py-12 px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">
                  AI Assistant
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {t("advisor.title")}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">{t("advisor.subtitle")}</p>
              </div>
              <div className="flex items-center gap-3">
                {user && <UsageBadge usageType="ai_requests" />}
                <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-primary" strokeWidth={1.5} />
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 container max-w-3xl py-6 sm:py-8 px-4 flex flex-col">
          <div className="flex-1 overflow-y-auto space-y-5 mb-6">
            {messages.length === 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-center py-20 sm:py-28"
              >
                <div className="w-16 h-16 rounded-3xl bg-secondary/60 flex items-center justify-center mx-auto mb-6">
                  <Brain className="w-8 h-8 text-muted-foreground/50" strokeWidth={1.5} />
                </div>
                <h2 className="text-lg font-semibold tracking-tight mb-1.5">
                  {t("advisor.emptyState")}
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                  {t("advisor.trySuggestion")}
                </p>
                
                {/* Quick prompts */}
                <div className="mt-8 flex flex-wrap justify-center gap-2 max-w-lg mx-auto">
                  {[
                    { key: "chooseUni", fallback: "Help me choose a university" },
                    { key: "reviewExtras", fallback: "Review my extracurriculars" },
                    { key: "satTips", fallback: "SAT preparation tips" },
                  ].map(({ key, fallback }) => (
                    <button
                      key={key}
                      onClick={() => {
                        setInput(t(`advisor.quickPrompts.${key}`, fallback));
                      }}
                      className="px-4 py-2.5 rounded-full bg-secondary/60 hover:bg-secondary text-sm font-medium transition-all duration-300 flex items-center gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
                      {t(`advisor.quickPrompts.${key}`, fallback)}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
            
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
                className={cn(
                  "relative group",
                  msg.role === "user" ? "ml-10 sm:ml-20" : "mr-4 sm:mr-12"
                )}
              >
                <div className={cn(
                  "rounded-2xl px-5 py-4 transition-all duration-300",
                  msg.role === "user" 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-secondary/50 border border-border/40"
                )}>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {msg.role === "assistant" ? formatAIResponse(msg.content) : msg.content}
                  </div>
                </div>
                
                {/* Save button for assistant messages */}
                {msg.role === "assistant" && user && msg.content.length > 200 && (
                  <AnimatePresence>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="absolute -bottom-3 right-4"
                    >
                      {savedMessages.has(i) ? (
                        <div className="flex items-center gap-1.5 text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-full font-medium">
                          <Bookmark className="h-3 w-3 fill-current" />
                          Saved
                        </div>
                      ) : (
                        <button
                          className="flex items-center gap-1.5 text-xs bg-background border border-border/60 px-3 py-1.5 rounded-full font-medium hover:bg-secondary transition-all duration-300"
                          onClick={() => handleSaveRoadmap(msg.content, i)}
                          disabled={createNotebook.isPending}
                        >
                          {!isPremium && <Lock className="h-3 w-3" strokeWidth={1.5} />}
                          <Bookmark className="h-3 w-3" strokeWidth={1.5} />
                          {isPremium ? "Save" : "Premium"}
                        </button>
                      )}
                    </motion.div>
                  </AnimatePresence>
                )}
              </motion.div>
            ))}
            
            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-secondary/50 border border-border/40 mr-4 sm:mr-12">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" /> 
                <span className="text-sm text-muted-foreground">{t("advisor.thinking")}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          {user && !canPerformAction("ai_requests") ? (
            <div className="rounded-2xl border border-border/60 bg-secondary/30 p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Lock className="h-5 w-5 text-primary" strokeWidth={1.5} />
              </div>
              <p className="font-semibold tracking-tight mb-1">{t("advisor.monthlyLimitReached")}</p>
              <p className="text-sm text-muted-foreground mb-4">
                {t("advisor.usedAllRequests")}
              </p>
              <Button asChild className="rounded-full px-6">
                <Link to="/pricing">
                  {t("advisor.upgradeForMore")}
                  <ArrowUpRight className="h-4 w-4 ml-2" strokeWidth={1.5} />
                </Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex gap-2.5">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("advisor.placeholder")}
                disabled={isLoading}
                className="h-12 text-base rounded-2xl bg-secondary/40 border-border/40 focus:border-primary/30 px-5"
              />
              <Button 
                type="submit" 
                disabled={isLoading || !input.trim()} 
                size="icon" 
                className="h-12 w-12 shrink-0 rounded-2xl"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
              </Button>
            </form>
          )}
        </div>
      </div>
    </Layout>
  );
}
