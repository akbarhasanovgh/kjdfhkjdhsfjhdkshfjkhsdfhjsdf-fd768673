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
import { Brain, Send, Loader2, Lock, Bookmark } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, Link, useNavigate } from "react-router-dom";

function formatAIResponse(content: string): string {
  let formatted = content
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```\w*\n?/g, '').trim());
  
  return formatted;
}

// Convert AI response to structured HTML for notebook
function convertToNotebookHTML(content: string): string {
  let html = content;
  
  // Convert markdown headers to HTML
  html = html.replace(/^### (.+)$/gm, '<h2 class="text-xl font-semibold my-2">$1</h2>');
  html = html.replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold my-2">$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold my-2">$1</h1>');
  
  // Convert numbered sections like "1. TITLE" or "1) TITLE" to headers
  html = html.replace(/^(\d+)\.\s*([A-Z][A-Z\s&]+):?\s*$/gm, '<h2 class="text-xl font-semibold my-3">$1. $2</h2>');
  html = html.replace(/^(\d+)\)\s*([A-Z][A-Z\s&]+):?\s*$/gm, '<h2 class="text-xl font-semibold my-3">$1. $2</h2>');
  
  // Convert bold text
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  
  // Convert bullet points to list items
  const lines = html.split('\n');
  let inList = false;
  let result: string[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isBullet = /^[-•*]\s+/.test(line.trim());
    const isNumberedItem = /^\d+\.\s+[a-z]/.test(line.trim()); // lowercase numbered items like "1. do something"
    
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
      
      // Wrap non-empty, non-header lines in paragraphs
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
  
  // Clean up excessive breaks
  html = result.join('\n')
    .replace(/(<br\/>){3,}/g, '<br/><br/>')
    .replace(/<p style="[^"]*"><\/p>/g, '')
    .replace(/<p style="[^"]*"><br\/><\/p>/g, '');
  
  return html;
}

function extractUniversityName(content: string): string | null {
  // Common university name patterns
  const patterns = [
    /(?:roadmap|accepted|admission|apply|applying|get into|entrance).*?(?:to|into|for|at)\s+([A-Z][A-Za-z\s&'.-]+(?:University|Institute|College|School|MIT|Harvard|Stanford|Yale|Princeton|Columbia|Berkeley|UCLA|Caltech|Oxford|Cambridge))/i,
    /([A-Z][A-Za-z\s&'.-]*(?:University|Institute|College|MIT|Harvard|Stanford|Yale|Princeton|Columbia|Berkeley|UCLA|Caltech|Oxford|Cambridge))/i,
    /(?:University of [A-Z][A-Za-z\s]+)/i,
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match) {
      let name = match[1] || match[0];
      // Clean up the name
      name = name.trim().replace(/\s+/g, ' ');
      // Truncate if too long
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

  // Handle initial prompt from navigation state (e.g., from "Get Roadmap" button or "Get AI Advice" button)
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
        // New pattern: initialMessage (shown to user) + hiddenContext (sent to AI)
        sendMessage(state.initialMessage, state.initialMessage, state.hiddenContext);
      } else if (state.initialPrompt) {
        // Legacy pattern: initialPrompt + displayMessage
        const displayText = state.displayMessage || state.initialPrompt;
        sendMessage(state.initialPrompt, displayText);
      }
      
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

  const handleSaveRoadmap = (content: string, messageIndex: number) => {
    if (!isPremium) {
      toast.error("Saving roadmaps is a Premium feature. Upgrade to save your roadmaps!");
      return;
    }

    const universityName = extractUniversityName(content);
    const title = universityName 
      ? `${universityName} Roadmap` 
      : `Roadmap - ${new Date().toLocaleDateString()}`;

    // Convert to structured HTML for notebook
    const htmlContent = convertToNotebookHTML(content);

    createNotebook.mutate(
      { 
        title, 
        content: htmlContent, 
        folder: "Roadmaps" 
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
              className={`relative group ${msg.role === "user" ? "ml-8 sm:ml-12" : "mr-8 sm:mr-12"}`}
            >
              <div className={`p-3 sm:p-4 rounded-lg ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                <div className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">
                  {msg.role === "assistant" ? formatAIResponse(msg.content) : msg.content}
                </div>
              </div>
              
              {/* Save button for assistant messages */}
              {msg.role === "assistant" && user && msg.content.length > 200 && (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute -bottom-2 right-2"
                  >
                    {savedMessages.has(i) ? (
                      <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 bg-background px-2 py-1 rounded-full border">
                        <Bookmark className="h-3 w-3 fill-current" />
                        Saved to Notebook
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1 bg-background"
                        onClick={() => handleSaveRoadmap(msg.content, i)}
                        disabled={createNotebook.isPending}
                      >
                        {!isPremium && <Lock className="h-3 w-3" />}
                        <Bookmark className="h-3 w-3" />
                        {isPremium ? "Save to Notebook" : "Premium"}
                      </Button>
                    )}
                  </motion.div>
                </AnimatePresence>
              )}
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
              <Link to="/pricing">
                Upgrade for More
              </Link>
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
