import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { useProfile } from "@/hooks/useProfile";
import { useAIAdvisor } from "@/hooks/useAIAdvisor";
import { useSubscription } from "@/hooks/useSubscription";
import {
  useAiConversations,
  deleteAiConversation,
  deleteOlderAiConversations,
  type AiConversation,
} from "@/hooks/useAiConversations";
import { useQueryClient } from "@tanstack/react-query";


import { useState, useRef, useEffect } from "react";
import {
  Bot, Send, Loader2, Lock, ArrowUpRight, GraduationCap, Crown,
  Award, Activity, PenSquare, Plus, Check, BookOpen, Clock3,
} from "lucide-react";
import edupathLogo from "@/assets/edupath-logo.png";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { WikiPanel, type WikiTarget } from "@/components/advisor/WikiPanel";
import { StreamedText } from "@/components/advisor/StreamedText";
import { ThinkingOrbs } from "@/components/advisor/ThinkingOrbs";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";

import { stripMarkdown } from "@/lib/stripMarkdown";

function formatAIResponse(content: string): string {
  return stripMarkdown(content);
}

// ─── Starter prompt templates (empty state) ──────────────────────────────────
// Four high-leverage opening questions per language, each paired with an icon
// and accent color so the empty state reads as a quick visual menu rather than
// a wall of pills. Tapping a card fills the composer so the student can edit
// before sending.
type StarterTemplate = {
  text: string;
  icon: typeof GraduationCap;
  /** Tailwind class fragments for icon foreground + soft tinted bg. */
  color: string;
  bg: string;
};

const STARTER_TEMPLATES: Record<"uz" | "en", StarterTemplate[]> = {
  uz: [
    { text: "MITga topshirish uchun batafsil yo'l xaritasini tuzib ber", icon: GraduationCap, color: "text-blue-500", bg: "bg-blue-500/10" },
    { text: "SAT 1500+ ball olish uchun 3 oylik tayyorgarlik rejasi",   icon: Award,         color: "text-amber-500", bg: "bg-amber-500/10" },
    { text: "Computer Science yo'nalishi uchun kuchli faoliyatlar ro'yxati", icon: Activity, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { text: "Common App essay mavzusi tanlashda yordam berasanmi?",     icon: PenSquare,     color: "text-rose-500", bg: "bg-rose-500/10" },
  ],
  en: [
    { text: "Build me a step-by-step roadmap to get into MIT",          icon: GraduationCap, color: "text-blue-500", bg: "bg-blue-500/10" },
    { text: "3-month plan to score 1500+ on the SAT",                   icon: Award,         color: "text-amber-500", bg: "bg-amber-500/10" },
    { text: "Strong extracurricular ideas for a Computer Science applicant", icon: Activity, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { text: "Help me pick a Common App essay topic",                    icon: PenSquare,     color: "text-rose-500", bg: "bg-rose-500/10" },
  ],
};

const LANGUAGE_LABEL: Record<"uz" | "en", string> = {
  uz: "O'zbekcha",
  en: "English",
};

export default function Advisor() {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const {
    messages,
    isLoading,
    isHydrating,
    activeConversationId,
    sendMessage,
    appendCommandTurn,
    loadConversation,
    clearMessages,
  } = useAIAdvisor(profile);
  const { data: advisorConversations = [], isLoading: historyLoading } = useAiConversations("advisor");

  useSEO({
    title: "AI Ustoz – shaxsiy maslahatchi",
    description: "AI yordamida universitetga topshirish, test tayyorgarlik va karyera bo'yicha shaxsiy maslahat oling.",
    keywords: "AI maslahatchi, universitetga topshirish maslahat, college counselor, AI advisor",
  });
  const [input, setInput] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem("advisor:draft") ?? "";
  });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { canPerformAction, getLimits, isPremium, tier } = useSubscription();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  // Whether the transcript should auto-follow new content. Flips off when
  // the user scrolls up; flips back on when they scroll near the bottom.
  const stickToBottomRef = useRef(true);
  const location = useLocation();
  const navigate = useNavigate();
  const hasProcessedInitialPrompt = useRef(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  
  const [topicImages, setTopicImages] = useState<{
    name: string;
    type: "university" | "scholarship" | "activity";
    images: string[];
    description: string | null;
  } | null>(null);

  // Per-assistant-message enrichment: related visuals (up to 2) + whiteboard handoff.
  // Each item is either a Wikimedia image or a Wikipedia link card (fallback so
  // we never render empty placeholders). Keyed by the index of the assistant
  // message in `messages`.
  type EnrichItem =
    | { kind: "image"; url: string }
    | { kind: "link"; url: string; title: string; description?: string };
  const [messageEnrichments, setMessageEnrichments] = useState<
    Record<number, { items: EnrichItem[]; whiteboard: { topic: string } | null }>
  >({});

  // Active conversation language. Drives the AI reply language AND the
  // Wikipedia language for /wiki lookups + the WikiPanel reader. Persisted
  // across sessions so users don't reselect on every visit.
  const [language, setLanguage] = useState<"uz" | "en">(() => {
    if (typeof window === "undefined") return "uz";
    const saved = window.localStorage.getItem("advisor:lang");
    return saved === "en" ? "en" : "uz";
  });
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("advisor:draft", input);
    }
  }, [input]);
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("advisor:lang", language);
    }
  }, [language]);

  // Per-message Wikipedia attachments. When the user sends `/wiki <query>`
  // we render an inline WikiPanel under the matching assistant message
  // instead of (or alongside) an AI reply.
  const [wikiTargets, setWikiTargets] = useState<Record<number, WikiTarget>>({});

  // Explicit "Wikipedia mode" toggle. When ON, every send routes to the
  // Wikipedia reader (no AI cost) regardless of `/wiki` prefix.
  const [wikiMode, setWikiMode] = useState(false);

  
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

  // Enrich a free-form question: classify visual intent + fetch up to 2 visuals
  // (images first, falling back to Wikipedia link cards so we never render
  // empty slots) and detect whether a whiteboard handoff would help. Runs in
  // parallel with the chat stream so it never blocks the response.
  const enrichQuestion = async (question: string, assistantIndex: number) => {
    try {
      const { data, error } = await supabase.functions.invoke("chat-enrich", {
        body: { question },
      });
      if (error) return;
      // New shape: data.items = [{kind:'image'|'link', ...}]
      // Legacy fallback: data.images = string[]
      let items: EnrichItem[] = [];
      if (Array.isArray(data?.items)) {
        items = data.items
          .filter((it: any) => it && (it.kind === "image" || it.kind === "link"))
          .slice(0, 2);
      } else if (Array.isArray(data?.images)) {
        items = data.images.slice(0, 2).map((url: string) => ({ kind: "image" as const, url }));
      }
      const whiteboard = data?.whiteboard?.topic ? { topic: String(data.whiteboard.topic) } : null;
      if (items.length === 0 && !whiteboard) return;
      setMessageEnrichments((prev) => ({
        ...prev,
        [assistantIndex]: { items, whiteboard },
      }));
    } catch (e) {
      console.warn("chat-enrich failed", e);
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

    if (state && !hasProcessedInitialPrompt.current && !isLoading && !isHydrating) {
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
        // Skip enrich — these flows already have curated topic images
      } else if (state.initialPrompt) {
        const displayText = state.displayMessage || state.initialPrompt;
        sendMessage(state.initialPrompt, displayText, undefined, state.universityName);
        // Enrich for free-form initial prompts (assistant lands at index 1)
        if (!state.universityName) enrichQuestion(displayText, 1);
      }

      window.history.replaceState({}, document.title);
    }
  }, [location.state, sendMessage, isLoading, isHydrating, messages.length]);

  // Track manual scroll: detach autoscroll when the user moves away from
  // the bottom; re-attach when they return within ~80px of the bottom.
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      stickToBottomRef.current = distanceFromBottom < 80;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Smoothly follow the latest content during streaming, but only when the
  // user is stuck-to-bottom — never fight a manual scroll. We watch both
  // `messages` (turn changes) and `isLoading` so the rAF loop keeps ticking
  // while words are being revealed token-by-token.
  useEffect(() => {
    let raf = 0;
    let lastHeight = 0;
    const tick = () => {
      const el = scrollContainerRef.current;
      if (el && stickToBottomRef.current && el.scrollHeight !== lastHeight) {
        lastHeight = el.scrollHeight;
        // Use instant scroll inside the rAF loop — words reveal every ~25ms,
        // so a continuous "smooth" animation would fight itself and stutter.
        // The visual effect is silky because we're updating every frame.
        el.scrollTop = el.scrollHeight;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [messages.length, isLoading]);

  // Snap to bottom whenever a new turn starts, regardless of prior state.
  useEffect(() => {
    stickToBottomRef.current = true;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw || isLoading) return;

    // ─── Wikipedia routing ────────────────────────────────────────────────
    // Triggered by either: (a) explicit `wikiMode` toggle, or (b) `/wiki ...`
    // slash command. Both bypass the AI entirely and render a WikiPanel inline.
    const slashMatch = raw.match(/^\/wiki\b\s*(.*)$/i);
    const isWikiSend = wikiMode || !!slashMatch;
    if (isWikiSend) {
      const query = (slashMatch ? slashMatch[1] : raw).trim();
      if (!query) {
        toast.error(language === "en"
          ? "Type a topic to search on Wikipedia"
          : "Wikipedia’dan qidirish uchun mavzu yozing");
        return;
      }
      const displayText = slashMatch ? raw : `/wiki ${query}`;
      const ackText =
        language === "en"
          ? `Wikipedia results for "${query}":`
          : `"${query}" bo'yicha Wikipedia natijalari:`;
      const assistantIndex = await appendCommandTurn(displayText, ackText);
      setWikiTargets((prev) => ({
        ...prev,
        [assistantIndex]: { kind: "search", query },
      }));
      setInput("");
      if (typeof window !== "undefined") window.localStorage.removeItem("advisor:draft");
      return;
    }

    if (user && !canPerformAction("ai_requests")) {
      toast.error(`Siz bu oy ${limits.ai_requests.max} ta AI so'rovdan foydalandingiz. Ko'proq olish uchun obunani yangilang!`);
      return;
    }

    // Capture the index the assistant message will land at
    // (user msg lands at messages.length, assistant at messages.length + 1)
    const assistantIndex = messages.length + 1;
    sendMessage(raw, undefined, undefined, undefined, language);
    setInput("");
    if (typeof window !== "undefined") window.localStorage.removeItem("advisor:draft");
    // Fire enrichment in parallel — never blocks the chat
    enrichQuestion(raw, assistantIndex);
  };

  const isEmpty = messages.length === 0;

  return (
    <SidebarLayout>
      {/*
        Layout philosophy:
        - The page itself NEVER scrolls. Height is locked to the parent.
        - Only the chat transcript scrolls — internally — once a conversation exists.
        - Empty state: composer is part of the centered hero (logo · question · input).
        - Active state: composer is pinned to the bottom; transcript fills above it.
        - No decorative motion. One quiet entrance fade. Nothing else moves.
      */}
      <div className="relative h-[calc(100dvh-3.5rem)] flex flex-col bg-background overflow-hidden">
        {isLoading && <ThinkingOrbs />}
        <button
          type="button"
          onClick={() => setHistoryOpen(true)}
          aria-label="Suhbatlar tarixi"
          title="Suhbatlar tarixi"
          className="absolute right-4 top-4 z-20 h-10 w-10 rounded-full bg-card/80 backdrop-blur-xl border border-border/70 text-muted-foreground hover:text-foreground hover:bg-card transition-colors flex items-center justify-center shadow-sm"
        >
          <Clock3 className="h-[18px] w-[18px]" strokeWidth={2.3} />
        </button>
        <div className="relative z-10 flex-1 flex flex-col w-full max-w-3xl mx-auto px-5 sm:px-8 min-h-0">
          {isEmpty ? (
            // ═══════════════ EMPTY STATE — hero centered, composer pinned ═══════════════
            <>
              <div className="flex-1 flex flex-col items-center justify-center min-h-0">
                <div className="flex flex-col items-center animate-fade-in w-full">
                  <img
                    src={edupathLogo}
                    alt="EduPath"
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain mb-7 sm:mb-8 opacity-95 dark:invert"
                  />
                  <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.03em] text-foreground text-center leading-[1.1]">
                    {language === "en" ? "What shall we learn today?" : "Bugun nimani o'rganamiz?"}
                  </h1>
                  <p className="mt-3 text-sm text-muted-foreground tracking-tight text-center max-w-md">
                    {language === "en"
                      ? "Your personal mentor for SAT®, AP®, and university admissions"
                      : "SAT®, AP® va universitetga topshirish bo'yicha shaxsiy ustozingiz"}
                  </p>

                  {/* Starter templates — horizontal cards with icon + accent */}
                  <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-2xl">
                    {STARTER_TEMPLATES[language].map((tpl) => {
                      const Icon = tpl.icon;
                      return (
                        <button
                          key={tpl.text}
                          type="button"
                          onClick={() => setInput(tpl.text)}
                          className="group flex items-center gap-3 p-3 rounded-2xl bg-card border border-border/60 hover:border-foreground/40 hover:bg-secondary/50 text-left transition-colors"
                        >
                          <span className={cn("shrink-0 w-9 h-9 rounded-xl flex items-center justify-center", tpl.bg)}>
                            <Icon className={cn("w-4 h-4", tpl.color)} strokeWidth={2.2} />
                          </span>
                          <span className="text-[13px] leading-snug text-foreground/85 group-hover:text-foreground tracking-tight">
                            {tpl.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pinned composer (same position as active state) */}
              <div className="w-full pb-4 pt-2">
                {user && !canPerformAction("ai_requests") ? (
                  <LockedComposer t={t} />
                ) : (
                  <Composer
                    input={input}
                    setInput={setInput}
                    onSubmit={handleSubmit}
                    isLoading={isLoading}
                    language={language}
                    setLanguage={setLanguage}
                    wikiMode={wikiMode}
                    setWikiMode={setWikiMode}
                    placeholder={
                      wikiMode
                        ? (language === "en" ? "Search Wikipedia…" : "Wikipedia’dan qidiring…")
                        : (language === "en" ? "Ask anything…" : "Bir narsa so'rang…")
                    }
                  />
                )}
                <p className="text-[11px] text-muted-foreground/70 text-center mt-2 tracking-tight">
                  {language === "en"
                    ? "AI may be inaccurate. Verify important decisions."
                    : "AI noto'g'ri javob berishi mumkin. Muhim qarorlar uchun tekshiring."}
                </p>
              </div>
            </>
          ) : (
            // ═══════════════ ACTIVE STATE — transcript + pinned composer ═══════════════
            <>
              {/* Transcript — the only scroll surface on this page */}
              <div ref={scrollContainerRef} className="flex-1 overflow-y-auto scrollbar-thin space-y-5 pt-6 pb-4 -mx-1 px-1 min-h-0">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex animate-fade-in",
                      msg.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn("max-w-[85%] sm:max-w-[78%]", msg.role === "user" ? "ml-10" : "mr-10")}>
                      {/* Sender label for assistant */}
                      {msg.role === "assistant" && (
                        <div className="flex items-center gap-2 mb-2 px-1">
                          <div className="w-5 h-5 rounded-full bg-foreground text-background flex items-center justify-center">
                            <Bot className="w-3 h-3" strokeWidth={2.4} />
                          </div>
                          <span className="text-xs font-medium text-muted-foreground tracking-tight">
                            AI Ustoz
                          </span>
                        </div>
                      )}

                      {/* Optional related-topic gallery above first assistant turn */}
                      {msg.role === "assistant" &&
                        topicImages &&
                        i === messages.findIndex((m) => m.role === "assistant") && (
                          <div className="mb-3 rounded-2xl overflow-hidden border border-border/60 bg-card">
                            <div className="grid grid-cols-2 gap-1 p-1">
                              {topicImages.images.slice(0, 4).map((src, idx) => (
                                <div
                                  key={src}
                                  className={cn(
                                    "relative overflow-hidden rounded-xl bg-secondary/50",
                                    idx === 0 && topicImages.images.length >= 3
                                      ? "col-span-2 aspect-[16/9]"
                                      : "aspect-square"
                                  )}
                                >
                                  <img
                                    src={src}
                                    alt={`${topicImages.name} ${idx === 0 ? "main" : "photo"}`}
                                    loading="lazy"
                                    className="absolute inset-0 w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.currentTarget.parentElement as HTMLElement).style.display = "none";
                                    }}
                                  />
                                </div>
                              ))}
                            </div>
                            <div className="px-4 py-2.5 border-t border-border/50 flex items-center gap-2">
                              {(() => {
                                const Icon =
                                  topicImages.type === "university"
                                    ? GraduationCap
                                    : topicImages.type === "scholarship"
                                    ? Award
                                    : Activity;
                                return (
                                  <Icon
                                    className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                                    strokeWidth={2.2}
                                  />
                                );
                              })()}
                              <span className="text-xs font-medium text-foreground tracking-tight truncate">
                                {topicImages.name}
                              </span>
                            </div>
                          </div>
                        )}

                      {/* Per-message related visuals (max 2) — images, with link-card fallback */}
                      {msg.role === "assistant" &&
                        messageEnrichments[i]?.items?.length > 0 && (
                          <div className="mb-3 grid grid-cols-2 gap-1.5">
                            {messageEnrichments[i].items.slice(0, 2).map((item, idx) => {
                              const single = messageEnrichments[i].items.length === 1;
                              const tileCls = cn(
                                "relative overflow-hidden rounded-2xl border border-border/60 bg-secondary/40",
                                single ? "col-span-2 aspect-[16/9]" : "aspect-square"
                              );
                              if (item.kind === "image") {
                                return (
                                  <div key={`img-${idx}-${item.url}`} className={tileCls}>
                                    <img
                                      src={item.url}
                                      alt={`related ${idx + 1}`}
                                      loading="lazy"
                                      className="absolute inset-0 w-full h-full object-cover"
                                      onError={(e) => {
                                        (e.currentTarget.parentElement as HTMLElement).style.display = "none";
                                      }}
                                    />
                                  </div>
                                );
                              }
                              return (
                                <a
                                  key={`link-${idx}-${item.url}`}
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={cn(
                                    tileCls,
                                    "group flex flex-col justify-between p-3.5 hover:border-foreground/40 hover:bg-secondary/60 transition-colors no-underline"
                                  )}
                                >
                                  <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                                    <ArrowUpRight className="h-3 w-3" strokeWidth={2.4} />
                                    Wikipedia
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <div className="text-sm font-semibold tracking-tight text-foreground line-clamp-2">
                                      {item.title}
                                    </div>
                                    {item.description && (
                                      <div className="text-[11px] leading-snug text-muted-foreground line-clamp-2">
                                        {item.description}
                                      </div>
                                    )}
                                  </div>
                                </a>
                              );
                            })}
                          </div>
                        )}

                      {/* Message bubble */}
                      <div
                        className={cn(
                          "rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 border",
                          msg.role === "user"
                            ? "bg-foreground text-background border-foreground"
                            : "bg-card text-foreground border-border/60"
                        )}
                      >
                        <div
                          className={cn(
                            "whitespace-pre-wrap text-sm leading-relaxed break-words",
                            msg.role === "user" ? "text-background" : "text-foreground"
                          )}
                        >
                          {msg.role === "assistant" ? (
                            <StreamedText text={formatAIResponse(msg.content)} />
                          ) : (
                            msg.content
                          )}
                        </div>
                      </div>

                      {/* Inline Wikipedia panel for /wiki commands */}
                      {msg.role === "assistant" && wikiTargets[i] && (
                        <div className="mt-3">
                          <WikiPanel
                            target={wikiTargets[i]}
                            lang={language}
                            onClose={() =>
                              setWikiTargets((prev) => {
                                const next = { ...prev };
                                delete next[i];
                                return next;
                              })
                            }
                          />
                        </div>
                      )}


                      {/* Free-tier upgrade nudge under first assistant turn */}
                      {msg.role === "assistant" &&
                        tier === "free" &&
                        !isLoading &&
                        msg.content.length > 100 &&
                        i === messages.findIndex((m) => m.role === "assistant") && (
                          <Link
                            to="/pricing"
                            className="mt-3 flex items-center gap-3 p-3.5 rounded-2xl bg-card border border-border/60 hover:border-foreground/30 transition-colors"
                          >
                            <div className="w-9 h-9 rounded-xl bg-foreground text-background flex items-center justify-center shrink-0">
                              <Crown className="h-4 w-4" strokeWidth={2.4} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-foreground tracking-tight">
                                To'liq yo'l xaritasini oching
                              </div>
                              <div className="text-xs text-muted-foreground leading-snug mt-0.5">
                                Scholar — batafsil oy-oylik reja. Ivy — eng aniq, ekspert maslahat.
                              </div>
                            </div>
                            <ArrowUpRight
                              className="h-4 w-4 text-muted-foreground shrink-0"
                              strokeWidth={2.2}
                            />
                          </Link>
                        )}

                    </div>
                  </div>
                ))}

                {/* Thinking indicator */}
                {isLoading && messages[messages.length - 1]?.role === "user" && (
                  <div className="flex justify-start animate-fade-in">
                    <div className="max-w-[85%] mr-10">
                      <div className="flex items-center gap-2 mb-2 px-1">
                        <div className="w-5 h-5 rounded-full bg-foreground text-background flex items-center justify-center">
                          <Bot className="w-3 h-3" strokeWidth={2.4} />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground tracking-tight">
                          AI Ustoz
                        </span>
                      </div>
                      <div className="rounded-2xl px-5 py-3.5 bg-card border border-border/60 inline-flex items-center gap-2.5">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                        <span className="text-sm font-medium text-muted-foreground">
                          {t("advisor.thinking")}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Pinned composer */}
              <div className="w-full pb-4 pt-2">
                {user && !canPerformAction("ai_requests") ? (
                  <LockedComposer t={t} />
                ) : (
                  <Composer
                    input={input}
                    setInput={setInput}
                    onSubmit={handleSubmit}
                    isLoading={isLoading}
                    language={language}
                    setLanguage={setLanguage}
                    wikiMode={wikiMode}
                    setWikiMode={setWikiMode}
                    placeholder={
                      wikiMode
                        ? (language === "en" ? "Search Wikipedia…" : "Wikipedia’dan qidiring…")
                        : (language === "en" ? "Reply…" : "Javob yozing…")
                    }
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <AdvisorHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        conversations={advisorConversations}
        isLoading={historyLoading}
        activeConversationId={activeConversationId}
        onSelect={async (conversationId) => {
          await loadConversation(conversationId);
          setTopicImages(null);
          setMessageEnrichments({});
          setWikiTargets({});
          setHistoryOpen(false);
        }}
        onNewChat={() => {
          clearMessages();
          setTopicImages(null);
          setMessageEnrichments({});
          setWikiTargets({});
          setHistoryOpen(false);
        }}
        onDelete={async (conversationId) => {
          try {
            await deleteAiConversation(conversationId);
            if (activeConversationId === conversationId) clearMessages();
            await queryClient.invalidateQueries({ queryKey: ["ai_conversations"] });
            toast.success("Suhbat o'chirildi");
          } catch {
            toast.error("O'chirishda xatolik");
          }
        }}
        onDeleteOlder={async (days) => {
          if (!user?.id) return;
          const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
          try {
            await deleteOlderAiConversations({ userId: user.id, cutoffISO: cutoff, feature: "advisor" });
            const stillActive = advisorConversations.find(
              (c) => c.id === activeConversationId && c.updated_at < cutoff,
            );
            if (stillActive) clearMessages();
            await queryClient.invalidateQueries({ queryKey: ["ai_conversations"] });
            toast.success(`${days} kundan eski suhbatlar tozalandi`);
          } catch {
            toast.error("Tozalashda xatolik");
          }
        }}
      />
    </SidebarLayout>
  );
}

function AdvisorHistorySheet({
  open,
  onOpenChange,
  conversations,
  isLoading,
  activeConversationId,
  onSelect,
  onNewChat,
  onDelete,
  onDeleteOlder,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversations: AiConversation[];
  isLoading: boolean;
  activeConversationId: string | null;
  onSelect: (conversationId: string) => void | Promise<void>;
  onNewChat: () => void;
  onDelete: (conversationId: string) => void | Promise<void>;
  onDeleteOlder: (days: number) => void | Promise<void>;
}) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [confirmBulk, setConfirmBulk] = useState(false);

  const formatDate = (value: string) => {
    try {
      return new Intl.DateTimeFormat("uz-UZ", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value));
    } catch {
      return "";
    }
  };

  const olderThan30Days = conversations.filter(
    (c) => new Date(c.updated_at).getTime() < Date.now() - 30 * 24 * 60 * 60 * 1000,
  ).length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b border-border/60">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="text-left text-[15px] font-semibold tracking-tight">
                Suhbatlar tarixi
              </SheetTitle>
              <p className="text-left text-[12px] text-muted-foreground tracking-tight mt-1">
                AI Ustozdagi saqlangan suhbatlaringiz
              </p>
            </div>
            <button
              type="button"
              onClick={onNewChat}
              className="shrink-0 h-8 px-3 rounded-full bg-foreground text-background text-[12px] font-semibold tracking-tight hover:bg-foreground/90 transition-colors"
            >
              Yangi
            </button>
          </div>
          {olderThan30Days > 0 && (
            <div className="mt-3">
              {confirmBulk ? (
                <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-secondary/40 px-3 py-2">
                  <span className="text-[12px] text-foreground flex-1">
                    {olderThan30Days} ta eski suhbat o'chirilsinmi?
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteOlder(30);
                      setConfirmBulk(false);
                    }}
                    className="h-7 px-2.5 rounded-full bg-rose-500 text-white text-[11px] font-semibold hover:bg-rose-600 transition-colors"
                  >
                    Tasdiqlash
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulk(false)}
                    className="h-7 px-2.5 rounded-full bg-secondary text-foreground text-[11px] font-semibold hover:bg-secondary/80 transition-colors"
                  >
                    Bekor
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulk(true)}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-border/60 text-[11px] text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
                >
                  <Trash2 className="h-3 w-3" />
                  30 kundan eski ({olderThan30Days})
                </button>
              )}
            </div>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Clock3 className="h-5 w-5" strokeWidth={2.3} />
              </div>
              <div className="text-sm font-semibold tracking-tight text-foreground">
                Hali suhbat yo'q
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Birinchi savolingizdan keyin bu yerda ko'rinadi.
              </p>
            </div>
          ) : (
            conversations.map((conversation) => {
              const active = conversation.id === activeConversationId;
              const pending = pendingDeleteId === conversation.id;
              return (
                <div
                  key={conversation.id}
                  className={cn(
                    "group relative w-full rounded-2xl border transition-colors",
                    active
                      ? "bg-foreground text-background border-foreground"
                      : "bg-card text-foreground border-border/60 hover:border-foreground/35 hover:bg-secondary/40",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    className="w-full text-left p-3.5 pr-12"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "mt-0.5 h-8 w-8 shrink-0 rounded-xl flex items-center justify-center",
                          active ? "bg-background/20" : "bg-primary/10 text-primary",
                        )}
                      >
                        <Bot className={cn("h-4 w-4", active ? "text-background" : "text-primary")} strokeWidth={2.3} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold tracking-tight truncate">
                          {conversation.title || "AI Ustoz suhbati"}
                        </span>
                        <span className={cn("mt-1 block text-[12px]", active ? "text-background/70" : "text-muted-foreground")}>
                          {formatDate(conversation.updated_at)}
                        </span>
                      </span>
                    </div>
                  </button>
                  {pending ? (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete(conversation.id);
                          setPendingDeleteId(null);
                        }}
                        className="h-7 px-2 rounded-full bg-rose-500 text-white text-[11px] font-semibold hover:bg-rose-600 transition-colors"
                        aria-label="O'chirishni tasdiqlash"
                      >
                        O'chir
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        className={cn(
                          "h-7 px-2 rounded-full text-[11px] font-semibold transition-colors",
                          active ? "bg-background/20 text-background hover:bg-background/30" : "bg-secondary text-foreground hover:bg-secondary/80",
                        )}
                        aria-label="Bekor qilish"
                      >
                        Bekor
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingDeleteId(conversation.id);
                      }}
                      className={cn(
                        "absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity",
                        active ? "text-background/80 hover:bg-background/15" : "text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10",
                      )}
                      aria-label="Suhbatni o'chirish"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─────────── Composer (single source of truth) ───────────
// Layout: [+ language menu] [Wikipedia toggle] [pill input] [send]
// The Wikipedia toggle is a clear, visible mode switch — when ON, every send
// goes to the Wikipedia reader (no AI cost). When the input or toggle implies
// a Wikipedia lookup, we show a tiny live preview of the first matching
// article title above the composer so the user can confirm before sending.
function Composer({
  input,
  setInput,
  onSubmit,
  isLoading,
  language,
  setLanguage,
  wikiMode,
  setWikiMode,
  placeholder,
}: {
  input: string;
  setInput: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  language: "uz" | "en";
  setLanguage: (l: "uz" | "en") => void;
  wikiMode: boolean;
  setWikiMode: (v: boolean) => void;
  placeholder: string;
}) {
  const slashMatch = input.trimStart().match(/^\/wiki\b\s*(.*)$/i);
  const isWikiSend = wikiMode || !!slashMatch;
  const wikiQuery = (slashMatch ? slashMatch[1] : input).trim();

  // Live preview: fetch the top Wikipedia hit for the current query (debounced).
  // Pure preview — no navigation, no cost beyond a single cached search call.
  const [preview, setPreview] = useState<{ title: string; url: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  useEffect(() => {
    if (!isWikiSend || wikiQuery.length < 2) {
      setPreview(null);
      setPreviewLoading(false);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    const t = setTimeout(async () => {
      try {
        const { data, error } = await supabase.functions.invoke("wiki", {
          body: { mode: "search", query: wikiQuery, lang: language },
        });
        if (cancelled) return;
        if (error) {
          setPreview(null);
        } else {
          const hit = data?.results?.[0];
          setPreview(hit ? { title: hit.title, url: hit.url } : null);
        }
      } catch {
        if (!cancelled) setPreview(null);
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [isWikiSend, wikiQuery, language]);

  return (
    <form onSubmit={onSubmit} className="w-full">
      {/* Live Wikipedia preview — confirms what will be opened on send */}
      {isWikiSend && wikiQuery.length >= 2 && (
        <div className="mb-2 mx-1 flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/60 border border-border/60 text-[12px] text-muted-foreground">
          <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" strokeWidth={2.4} />
          {previewLoading ? (
            <span className="tracking-tight">
              {language === "en" ? "Searching Wikipedia…" : "Wikipedia qidirilmoqda…"}
            </span>
          ) : preview ? (
            <span className="tracking-tight truncate">
              {language === "en" ? "Top match: " : "Birinchi natija: "}
              <span className="text-foreground font-medium">{preview.title}</span>
            </span>
          ) : (
            <span className="tracking-tight">
              {language === "en" ? "No matches yet" : "Hech narsa topilmadi"}
            </span>
          )}
        </div>
      )}

      <div
        className={cn(
          "flex items-center gap-1.5 p-1.5 rounded-full bg-card border transition-colors",
          isWikiSend
            ? "border-primary/50 ring-1 ring-primary/15"
            : "border-border/70 focus-within:border-foreground/40"
        )}
      >
        {/* Language menu */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={language === "en" ? "Language" : "Til tanlash"}
              className="shrink-0 h-11 w-11 rounded-full bg-secondary/60 hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <Plus className="w-4 h-4" strokeWidth={2.4} />
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="start"
            className="w-56 p-2 rounded-2xl border border-border/70 bg-card"
          >
            <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {language === "en" ? "Language" : "Til"}
            </div>
            {(["uz", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={cn(
                  "w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm hover:bg-secondary/60 transition-colors",
                  language === code ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <span className="flex items-center gap-2.5 tracking-tight">
                  <span className="text-base">{code === "uz" ? "🇺🇿" : "🇬🇧"}</span>
                  <span>{LANGUAGE_LABEL[code]}</span>
                </span>
                {language === code && (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                )}
              </button>
            ))}
          </PopoverContent>
        </Popover>

        {/* ─── Wikipedia mode toggle ───────────────────────────────────── */}
        {/* Clear, visible switch — pressed state shows it’s active. */}
        <button
          type="button"
          onClick={() => setWikiMode(!wikiMode)}
          aria-pressed={wikiMode}
          aria-label={language === "en" ? "Toggle Wikipedia mode" : "Wikipedia rejimini yoqish"}
          title={
            language === "en"
              ? "Wikipedia mode — searches Wikipedia instead of asking the AI"
              : "Wikipedia rejimi — AI o'rniga Wikipedia’dan qidiradi"
          }
          className={cn(
            "shrink-0 h-11 inline-flex items-center gap-1.5 px-3 rounded-full text-[12px] font-semibold tracking-tight transition-colors",
            wikiMode
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}
        >
          <BookOpen className="w-3.5 h-3.5" strokeWidth={2.4} />
          <span className="hidden sm:inline">Wikipedia</span>
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          disabled={isLoading}
          autoComplete="off"
          className="flex-1 h-11 bg-transparent border-0 outline-none px-2 text-[15px] font-normal text-foreground placeholder:text-muted-foreground/60 disabled:opacity-50"
        />

        {/* Compact lang badge so the active language is always visible */}
        <span className="hidden sm:inline-flex shrink-0 items-center px-2 h-6 rounded-full bg-secondary/70 text-[10px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
          {language}
        </span>

        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          aria-label={language === "en" ? "Send" : "Yuborish"}
          className={cn(
            "shrink-0 h-11 w-11 rounded-full flex items-center justify-center disabled:opacity-25 disabled:cursor-not-allowed",
            isWikiSend ? "bg-primary text-primary-foreground" : "bg-foreground text-background"
          )}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
          ) : (
            <Send className="w-4 h-4 -ml-0.5" strokeWidth={2.2} />
          )}
        </button>
      </div>
    </form>
  );
}

// ─────────── Locked composer (limit reached) ───────────
function LockedComposer({ t }: { t: (k: string) => string }) {
  return (
    <div className="rounded-2xl bg-card border border-border/70 p-5 sm:p-6 text-center">
      <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center mx-auto mb-3">
        <Lock className="h-5 w-5 text-foreground" strokeWidth={2.2} />
      </div>
      <p className="font-semibold tracking-tight mb-1 text-foreground">
        {t("advisor.monthlyLimitReached")}
      </p>
      <p className="text-sm text-muted-foreground mb-4">{t("advisor.usedAllRequests")}</p>
      <Link
        to="/pricing"
        className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-foreground text-background text-sm font-medium tracking-tight"
      >
        {t("advisor.upgradeForMore")}
        <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
      </Link>
    </div>
  );
}
