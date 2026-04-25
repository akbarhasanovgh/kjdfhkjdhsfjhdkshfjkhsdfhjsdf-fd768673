import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import { useCreateNotebook } from "@/hooks/useNotebooks";
import { Input } from "@/components/ui/input";
import { useState, useRef, useEffect } from "react";
import { Bot, Send, Loader2, Lock, Bookmark, Sparkles, ArrowUpRight, GraduationCap, Lightbulb, Target, Crown, Award, Activity, HelpCircle, BookOpen, FileQuestion, ChevronRight } from "lucide-react";
import edupathLogo from "@/assets/edupath-logo.png";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

function formatAIResponse(content: string): string {
  return content
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/```[\s\S]*?```/g, (match) => match.replace(/```\w*\n?/g, '').trim());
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
  const result: string[] = [];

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
  if (inList) result.push('</ul>');

  return result.join('\n')
    .replace(/(<br\/>){3,}/g, '<br/><br/>')
    .replace(/<p style="[^"]*"><\/p>/g, '')
    .replace(/<p style="[^"]*"><br\/><\/p>/g, '');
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
      if (name.length > 50) name = name.substring(0, 50).trim();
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
  const { canPerformAction, getLimits, isPremium, tier } = useSubscription();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const hasProcessedInitialPrompt = useRef(false);
  const [savedMessages, setSavedMessages] = useState<Set<number>>(new Set());
  const [topicImages, setTopicImages] = useState<{
    name: string;
    type: "university" | "scholarship" | "activity";
    images: string[];
    description: string | null;
  } | null>(null);

  const createNotebook = useCreateNotebook();
  const limits = getLimits();

  // Fetch related images via edge function (universities, scholarships, activities)
  const fetchTopicImages = async (
    name: string,
    type: "university" | "scholarship" | "activity"
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke("university-images", {
        body: { topicName: name, topicType: type },
      });
      if (error) throw error;
      // Only show if we actually got related images back
      if (data?.images?.length) {
        setTopicImages({ name, type, images: data.images, description: data.description ?? null });
      }
    } catch (e) {
      console.warn("topic-images failed", e);
    }
  };

  useEffect(() => {
    const state = location.state as {
      initialPrompt?: string;
      displayMessage?: string;
      universityName?: string;
      topicName?: string;
      topicType?: "university" | "scholarship" | "activity";
      initialMessage?: string;
      hiddenContext?: string;
    } | null;

    if (state && !hasProcessedInitialPrompt.current && !isLoading && messages.length === 0) {
      hasProcessedInitialPrompt.current = true;

      // Resolve topic for image fetch — supports university (legacy), scholarship, activity
      const topicName = state.topicName ?? state.universityName;
      const topicType = state.topicType ?? (state.universityName ? "university" : undefined);
      // Skip images for scholarships entirely (per product decision —
      // generic scholarship photos are rarely meaningful).
      if (topicName && topicType && topicType !== "scholarship") {
        fetchTopicImages(topicName, topicType);
      }

      if (state.initialMessage && state.hiddenContext) {
        sendMessage(state.initialMessage, state.initialMessage, state.hiddenContext, state.universityName);
      } else if (state.initialPrompt) {
        const displayText = state.displayMessage || state.initialPrompt;
        sendMessage(state.initialPrompt, displayText, undefined, state.universityName);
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
      toast.error(`Siz bu oy ${limits.ai_requests.max} ta AI so'rovdan foydalandingiz. Ko'proq olish uchun obunani yangilang!`);
      return;
    }

    sendMessage(input);
    setInput("");
  };

  const handleSaveRoadmap = (content: string, messageIndex: number) => {
    if (!isPremium) {
      toast.error("Roadmaplarni saqlash Premium xususiyati. Saqlash uchun obunani yangilang!");
      return;
    }

    const universityName = extractUniversityName(content);
    const title = universityName ? `${universityName} Roadmap` : `Roadmap - ${new Date().toLocaleDateString()}`;
    const htmlContent = convertToNotebookHTML(content);

    createNotebook.mutate(
      { title, content: htmlContent, folder: "Saved" },
      {
        onSuccess: () => {
          setSavedMessages(prev => new Set(prev).add(messageIndex));
          toast.success(
            <div className="flex flex-col gap-1">
              <span>Roadmap saqlandi!</span>
              <button onClick={() => navigate('/learning/notebook')} className="text-xs underline text-left">
                Inshoda ko'rish →
              </button>
            </div>
          );
        },
        onError: () => toast.error("Roadmapni saqlashda xatolik. Qayta urinib ko'ring."),
      }
    );
  };

  // OnePrep "Preppy"-style quick prompts: bold action + dim continuation, colored icon tile
  const quickPrompts = [
    {
      key: "quizMe",
      bold: "Imtihon qil",
      rest: "SAT matematika strategiyalari bo'yicha",
      icon: HelpCircle,
      tint: "hsl(199 89% 48%)", // sky blue
    },
    {
      key: "explainReading",
      bold: "Tushuntir",
      rest: "o'qish matnlarini qanday yechish kerak",
      icon: Lightbulb,
      tint: "hsl(38 92% 50%)", // amber
    },
    {
      key: "studyAP",
      bold: "Tayyorgarlik",
      rest: "AP imtihonlari bo'yicha maslahatlar",
      icon: BookOpen,
      tint: "hsl(258 90% 66%)", // indigo
    },
    {
      key: "improveScore",
      bold: "Strategiyalar",
      rest: "ballimni oshirish uchun",
      icon: Target,
      tint: "hsl(160 84% 39%)", // emerald
    },
    {
      key: "practiceQ",
      bold: "Ko'rsat",
      rest: "chiziqli tenglamalar bo'yicha amaliy savol",
      icon: FileQuestion,
      tint: "hsl(280 87% 65%)", // violet
    },
  ];

  const isEmpty = messages.length === 0;

  return (
    <SidebarLayout>
      <div className="h-[100dvh] flex flex-col bg-background relative overflow-hidden">
        {/* ───────────────── Magical aurora backdrop ───────────────── */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* Soft dotted noise — adds depth without distraction */}
          <div
            className="absolute inset-0 opacity-[0.025]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, hsl(var(--foreground)) 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
          {/* Aurora orb — top-left */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5 }}
            className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full blur-[120px]"
            style={{
              background:
                "radial-gradient(circle, hsl(var(--accent) / 0.18), transparent 70%)",
              animation: "advisor-float-1 18s ease-in-out infinite",
            }}
          />
          {/* Aurora orb — bottom-right */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5, delay: 0.3 }}
            className="absolute -bottom-32 -right-24 w-[36rem] h-[36rem] rounded-full blur-[120px]"
            style={{
              background:
                "radial-gradient(circle, hsl(199 89% 48% / 0.14), transparent 70%)",
              animation: "advisor-float-2 22s ease-in-out infinite",
            }}
          />
          {/* Aurora orb — center violet */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5, delay: 0.6 }}
            className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full blur-[120px]"
            style={{
              background:
                "radial-gradient(circle, hsl(280 87% 65% / 0.10), transparent 70%)",
              animation: "advisor-float-3 26s ease-in-out infinite",
            }}
          />
          <style>{`
            @keyframes advisor-float-1 {
              0%, 100% { transform: translate(0, 0) scale(1); }
              50% { transform: translate(40px, 30px) scale(1.08); }
            }
            @keyframes advisor-float-2 {
              0%, 100% { transform: translate(0, 0) scale(1); }
              50% { transform: translate(-50px, -20px) scale(1.1); }
            }
            @keyframes advisor-float-3 {
              0%, 100% { transform: translate(-50%, 0) scale(1); }
              50% { transform: translate(-50%, 40px) scale(0.95); }
            }
            @keyframes advisor-pulse-ring {
              0%, 100% { transform: scale(1); opacity: 0.4; }
              50% { transform: scale(1.15); opacity: 0.7; }
            }
            @keyframes advisor-shimmer {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(100%); }
            }
          `}</style>
        </div>

        {/* ───────────────── Floating usage pill (top-right) ───────────────── */}
        {user && !isEmpty && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-3 right-4 sm:top-4 sm:right-6 lg:right-10 z-20"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card/70 backdrop-blur-2xl border border-border/50 shadow-[0_4px_20px_-6px_hsl(var(--foreground)/0.15)]">
              <Sparkles className="h-3 w-3 text-accent" strokeWidth={2.6} />
              <span className="text-[11px] font-medium tracking-tight tabular-nums">
                <span className="text-foreground font-semibold">{limits.ai_requests.used}</span>
                <span className="text-muted-foreground">/{limits.ai_requests.max}</span>
              </span>
            </div>
          </motion.div>
        )}

        {/* ───────────────── Main column ───────────────── */}
        <div className="relative z-10 flex-1 flex flex-col w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-3 min-h-0">
          {isEmpty ? (
            // ═══════════════ EMPTY STATE — magical hero ═══════════════
            <div className="flex-1 flex flex-col items-center justify-center min-h-0">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="w-full max-w-xl flex flex-col items-center"
              >
                {/* Mascot with breathing aurora ring */}
                <div className="relative mb-5 sm:mb-6">
                  {/* Outer pulse ring */}
                  <div
                    className="absolute inset-0 rounded-full bg-gradient-to-br from-accent/30 via-accent/10 to-transparent blur-2xl"
                    style={{ animation: "advisor-pulse-ring 4s ease-in-out infinite" }}
                  />
                  {/* Inner halo */}
                  <div className="absolute inset-0 rounded-full bg-accent/20 blur-xl scale-110" />
                  {/* Logo */}
                  <motion.img
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.8, ease: [0.175, 0.885, 0.32, 1.275] }}
                    src={edupathLogo}
                    alt="AI Ustoz"
                    className="relative w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-[0_12px_32px_hsl(var(--foreground)/0.3)]"
                  />
                  {/* Orbital sparkle */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6, duration: 0.5, ease: "backOut" }}
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-accent to-accent/60 flex items-center justify-center shadow-[0_4px_14px_-2px_hsl(var(--accent)/0.6)]"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-accent-foreground" strokeWidth={2.6} />
                  </motion.div>
                </div>

                {/* Headline + tagline */}
                <motion.h1
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-foreground text-center leading-tight"
                >
                  Bugun nimani o'rganamiz?
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-2 text-[13px] sm:text-sm text-muted-foreground tracking-tight text-center max-w-md"
                >
                  SAT®, AP® va universitetga topshirish bo'yicha shaxsiy ustozingiz
                </motion.p>

                {/* Quick prompt list */}
                <div className="w-full mt-7 sm:mt-9 flex flex-col gap-1.5">
                  {quickPrompts.map(({ key, bold, rest, icon: Icon, tint }, i) => (
                    <motion.button
                      key={key}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.35 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      onClick={() => setInput(`${bold} ${rest}`)}
                      className="group relative flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-2.5 rounded-2xl border border-transparent hover:border-border/60 hover:bg-card/60 hover:backdrop-blur-xl transition-all duration-300 text-left overflow-hidden"
                    >
                      {/* Shimmer on hover */}
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none overflow-hidden rounded-2xl">
                        <div
                          className="absolute inset-y-0 -inset-x-full w-1/2 bg-gradient-to-r from-transparent via-foreground/[0.04] to-transparent"
                          style={{ animation: "advisor-shimmer 1.4s ease-in-out" }}
                        />
                      </div>
                      <div
                        className="relative shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-105 group-hover:rotate-[-2deg]"
                        style={{
                          backgroundColor: `color-mix(in hsl, ${tint} 16%, transparent)`,
                          color: tint,
                          boxShadow: `inset 0 0 0 1px color-mix(in hsl, ${tint} 24%, transparent), 0 4px 12px -4px color-mix(in hsl, ${tint} 35%, transparent)`,
                        }}
                      >
                        <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.2} />
                      </div>
                      <p className="relative flex-1 text-[13.5px] sm:text-sm leading-snug tracking-tight truncate">
                        <span className="font-semibold text-foreground">{bold}</span>
                        <span className="text-muted-foreground"> {rest}</span>
                      </p>
                      <ChevronRight
                        className="relative h-4 w-4 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0"
                        strokeWidth={2.2}
                      />
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            </div>
          ) : (
            // ═══════════════ CHAT TRANSCRIPT ═══════════════
            <div className="flex-1 overflow-y-auto scrollbar-thin space-y-4 mb-3 pr-2 -mr-2 min-h-0">
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "relative group flex",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div className={cn("max-w-[85%] sm:max-w-[80%]", msg.role === "user" ? "ml-8" : "mr-8")}>
                    {/* Sender chip for assistant */}
                    {msg.role === "assistant" && (
                      <div className="flex items-center gap-2 mb-1.5 px-1">
                        <div className="w-5 h-5 rounded-full bg-foreground text-background flex items-center justify-center">
                          <Bot className="w-3 h-3" strokeWidth={2.4} />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground tracking-tight">AI Ustoz</span>
                      </div>
                    )}

                    {/* Related image gallery — shown above the FIRST assistant message */}
                    {msg.role === "assistant" &&
                      topicImages &&
                      i === messages.findIndex((m) => m.role === "assistant") && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                          className="mb-3 rounded-3xl overflow-hidden border border-border/50 bg-card"
                        >
                          <div className="grid grid-cols-2 gap-1 sm:gap-1.5 p-1.5">
                            {topicImages.images.slice(0, 4).map((src, idx) => (
                              <div
                                key={src}
                                className={cn(
                                  "relative overflow-hidden rounded-2xl bg-secondary/50",
                                  idx === 0 && topicImages.images.length >= 3 ? "col-span-2 aspect-[16/9]" : "aspect-square"
                                )}
                              >
                                <img
                                  src={src}
                                  alt={`${topicImages.name} ${idx === 0 ? "main" : "photo"}`}
                                  loading="lazy"
                                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                                  onError={(e) => {
                                    (e.currentTarget.parentElement as HTMLElement).style.display = "none";
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                          <div className="px-4 py-2.5 border-t border-border/40 flex items-center gap-2">
                            {(() => {
                              const Icon =
                                topicImages.type === "university" ? GraduationCap :
                                topicImages.type === "scholarship" ? Award : Activity;
                              return <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={2.2} />;
                            })()}
                            <span className="text-xs font-medium text-foreground tracking-tight truncate">
                              {topicImages.name}
                            </span>
                            <span className="text-[10px] text-muted-foreground ml-auto shrink-0">
                              {topicImages.type === "university" ? "campus" :
                               topicImages.type === "scholarship" ? "grant" : "faoliyat"}
                            </span>
                          </div>
                        </motion.div>
                      )}

                    <div
                      className={cn(
                        "rounded-3xl px-4 py-3 sm:px-5 sm:py-4 border transition-all",
                        msg.role === "user"
                          ? "bg-foreground text-background border-foreground rounded-tr-md shadow-[0_8px_24px_-8px_hsl(var(--foreground)/0.35)]"
                          : "bg-card/80 backdrop-blur-xl border-border/50 rounded-tl-md shadow-[0_4px_20px_-8px_hsl(var(--foreground)/0.08)]"
                      )}
                    >
                      <div className={cn(
                        "whitespace-pre-wrap text-sm leading-relaxed break-words",
                        msg.role === "user" ? "text-background" : "text-foreground"
                      )}>
                        {msg.role === "assistant" ? formatAIResponse(msg.content) : msg.content}
                      </div>
                    </div>

                    {/* Upgrade CTA below first assistant message for free users */}
                    {msg.role === "assistant" &&
                      tier === "free" &&
                      !isLoading &&
                      msg.content.length > 100 &&
                      i === messages.findIndex((m) => m.role === "assistant") && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 }}
                          className="mt-3"
                        >
                          <Link
                            to="/pricing"
                            className="group flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-br from-accent/10 via-card to-card border border-accent/20 hover:border-accent/40 hover:shadow-[0_8px_30px_-12px_hsl(var(--accent)/0.4)] transition-all"
                          >
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent/70 text-accent-foreground flex items-center justify-center shrink-0">
                              <Crown className="h-4 w-4" strokeWidth={2.4} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-foreground tracking-tight">
                                To'liq yo'l xaritasini oching
                              </div>
                              <div className="text-xs text-muted-foreground leading-snug mt-0.5">
                                Premium — batafsil oy-oylik reja. Elite — eng aniq, ekspert maslahat.
                              </div>
                            </div>
                            <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" strokeWidth={2.2} />
                          </Link>
                        </motion.div>
                      )}

                    {msg.role === "assistant" && user && msg.content.length > 200 && (
                      <AnimatePresence>
                        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex justify-end">
                          {savedMessages.has(i) ? (
                            <div className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-accent/15 text-accent font-medium">
                              <Bookmark className="h-3 w-3 fill-current" strokeWidth={2.2} />
                              Saqlandi
                            </div>
                          ) : (
                            <button
                              onClick={() => handleSaveRoadmap(msg.content, i)}
                              disabled={createNotebook.isPending}
                              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-card border border-border/50 hover:border-border hover:bg-secondary/60 font-medium tracking-tight text-foreground transition-colors disabled:opacity-50"
                            >
                              {!isPremium && <Lock className="h-3 w-3" strokeWidth={2.4} />}
                              <Bookmark className="h-3 w-3" strokeWidth={2.2} />
                              {isPremium ? "Saqlash" : "Premium"}
                            </button>
                          )}
                        </motion.div>
                      </AnimatePresence>
                    )}
                  </div>
                </motion.div>
              ))}

              {isLoading && messages[messages.length - 1]?.role === "user" && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="max-w-[85%] mr-8">
                    <div className="flex items-center gap-2 mb-1.5 px-1">
                      <div className="w-5 h-5 rounded-full bg-foreground text-background flex items-center justify-center">
                        <Bot className="w-3 h-3" strokeWidth={2.4} />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground tracking-tight">AI Ustoz</span>
                    </div>
                    <div className="rounded-3xl rounded-tl-md px-5 py-4 bg-card/80 backdrop-blur-xl border border-border/50 flex items-center gap-2.5">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                      <span className="text-sm font-medium text-muted-foreground">{t("advisor.thinking")}</span>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* ───────────────── Composer — perfectly centered ───────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: isEmpty ? 0.5 : 0, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-2xl mx-auto pb-safe"
          >
            {user && !canPerformAction("ai_requests") ? (
              <div className="rounded-3xl bg-gradient-to-br from-accent/10 via-card/80 to-card/80 backdrop-blur-xl border border-accent/20 p-5 sm:p-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-accent/15 flex items-center justify-center mx-auto mb-3">
                  <Lock className="h-6 w-6 text-accent" strokeWidth={2.2} />
                </div>
                <p className="font-semibold tracking-tight mb-1 text-foreground">{t("advisor.monthlyLimitReached")}</p>
                <p className="text-sm text-muted-foreground mb-4">{t("advisor.usedAllRequests")}</p>
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-foreground text-background text-sm font-medium tracking-tight transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  {t("advisor.upgradeForMore")}
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="relative">
                {/* Soft glow behind input */}
                <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-accent/20 via-transparent to-accent/10 blur-2xl opacity-60 pointer-events-none" />
                <div className="relative flex items-center gap-2 p-1.5 rounded-full bg-card/85 backdrop-blur-2xl border border-border/60 shadow-[0_10px_40px_-12px_hsl(var(--foreground)/0.18)] focus-within:border-foreground/30 focus-within:shadow-[0_16px_50px_-12px_hsl(var(--foreground)/0.28)] transition-all duration-300">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={isEmpty ? "Bir narsa so'rang..." : t("advisor.placeholder")}
                    disabled={isLoading}
                    className="flex-1 h-11 !border-0 !bg-transparent px-4 text-sm font-medium placeholder:text-muted-foreground/50 !shadow-none focus-visible:!ring-0 focus-visible:!ring-offset-0 focus-visible:!outline-none focus-visible:!shadow-none focus-visible:!border-0 hover:!border-0"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="shrink-0 h-11 w-11 rounded-full bg-foreground text-background flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-[0_6px_18px_-4px_hsl(var(--foreground)/0.4)]"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
                    ) : (
                      <Send className="w-4 h-4 -ml-0.5" strokeWidth={2.2} />
                    )}
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground/60 text-center mt-2.5 font-medium tracking-tight">
                  AI noto'g'ri javob berishi mumkin. Muhim qarorlar uchun tekshiring.
                </p>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </SidebarLayout>
  );
}
