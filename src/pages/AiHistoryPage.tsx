import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import {
  useAiConversations,
  useAiMessages,
  deleteAiConversation,
  type AiConversation,
} from "@/hooks/useAiConversations";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Bot,
  GraduationCap,
  PenSquare,
  Search as SearchIcon,
  Sparkles,
  MessageSquare,
  Trash2,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

const FEATURE_META: Record<
  string,
  { label: string; icon: typeof Bot; tone: string; bg: string; href: string }
> = {
  advisor: {
    label: "AI Ustoz",
    icon: Bot,
    tone: "text-violet-500",
    bg: "bg-violet-500/10",
    href: "/advisor",
  },
  tutor: {
    label: "AI Tutor",
    icon: GraduationCap,
    tone: "text-sky-500",
    bg: "bg-sky-500/10",
    href: "/learning/courses",
  },
  coach: {
    label: "Bot",
    icon: Sparkles,
    tone: "text-amber-500",
    bg: "bg-amber-500/10",
    href: "/advisor",
  },
  essay: {
    label: "Insho",
    icon: PenSquare,
    tone: "text-rose-500",
    bg: "bg-rose-500/10",
    href: "/learning/notebook",
  },
  search: {
    label: "Qidiruv",
    icon: SearchIcon,
    tone: "text-emerald-500",
    bg: "bg-emerald-500/10",
    href: "/search",
  },
  other: {
    label: "Boshqa",
    icon: MessageSquare,
    tone: "text-foreground",
    bg: "bg-foreground/10",
    href: "/advisor",
  },
};

function featureMeta(key: string) {
  return FEATURE_META[key] ?? FEATURE_META.other;
}

export default function AiHistoryPage() {
  useSEO({
    title: "Suhbatlar tarixi – AI yordamchi bilan barcha muloqotlar",
    description:
      "Sizning AI Ustoz, Tutor va Bot bilan o'tkazgan barcha suhbatlaringiz bir joyda.",
  });

  const { data: conversations = [], isLoading } = useAiConversations();
  const queryClient = useQueryClient();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const buckets: Record<string, AiConversation[]> = {};
    for (const c of conversations) {
      (buckets[c.feature] ??= []).push(c);
    }
    return buckets;
  }, [conversations]);

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteAiConversation(confirmDeleteId);
      toast.success("Suhbat o'chirildi");
      if (activeId === confirmDeleteId) setActiveId(null);
      queryClient.invalidateQueries({ queryKey: ["ai_conversations"] });
    } catch (e: any) {
      toast.error(e?.message ?? "O'chirishda xatolik");
    } finally {
      setConfirmDeleteId(null);
    }
  };

  return (
    <SidebarLayout>
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.03em] text-foreground">
            Suhbatlar tarixi
          </h1>
          <p className="mt-2 text-sm text-muted-foreground tracking-tight">
            AI yordamchilar bilan barcha muloqotlaringiz. Faqat siz ko'rasiz.
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : conversations.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-10">
            {Object.entries(grouped).map(([feature, items]) => {
              const meta = featureMeta(feature);
              const Icon = meta.icon;
              return (
                <section key={feature}>
                  <div className="flex items-center gap-2.5 mb-3">
                    <span
                      className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center",
                        meta.bg
                      )}
                    >
                      <Icon className={cn("w-4 h-4", meta.tone)} strokeWidth={2.2} />
                    </span>
                    <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                      {meta.label}
                    </h2>
                    <span className="text-[12px] text-muted-foreground tabular-nums">
                      {items.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map((c) => (
                      <ConversationCard
                        key={c.id}
                        conv={c}
                        onOpen={() => setActiveId(c.id)}
                        onDelete={() => setConfirmDeleteId(c.id)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Side reader */}
      <Sheet open={!!activeId} onOpenChange={(open) => !open && setActiveId(null)}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-xl p-0 flex flex-col"
        >
          {activeId && (
            <ConversationReader
              id={activeId}
              conversation={conversations.find((c) => c.id === activeId)}
            />
          )}
        </SheetContent>
      </Sheet>

      {/* Delete confirm */}
      <AlertDialog
        open={!!confirmDeleteId}
        onOpenChange={(open) => !open && setConfirmDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suhbatni o'chirasizmi?</AlertDialogTitle>
            <AlertDialogDescription>
              Bu amal qaytarib bo'lmaydi. Suhbatdagi barcha xabarlar yo'qoladi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              O'chirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarLayout>
  );
}

function ConversationCard({
  conv,
  onOpen,
  onDelete,
}: {
  conv: AiConversation;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const meta = featureMeta(conv.feature);
  const updated = useMemo(() => {
    try {
      return formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true });
    } catch {
      return "";
    }
  }, [conv.updated_at]);

  return (
    <div className="group relative">
      <button
        onClick={onOpen}
        className={cn(
          "w-full text-left p-4 rounded-2xl",
          "bg-card border border-border/60 hover:border-foreground/40",
          "transition-colors"
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "shrink-0 w-9 h-9 rounded-xl flex items-center justify-center",
              meta.bg
            )}
          >
            <meta.icon className={cn("w-4 h-4", meta.tone)} strokeWidth={2.2} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-medium tracking-tight text-foreground truncate">
              {conv.title || "Nomsiz suhbat"}
            </div>
            <div className="mt-0.5 text-[12px] text-muted-foreground">
              {updated}
            </div>
          </div>
        </div>
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label="O'chirish"
        className={cn(
          "absolute top-2.5 right-2.5 h-8 w-8 rounded-lg",
          "flex items-center justify-center",
          "text-muted-foreground hover:text-destructive hover:bg-destructive/10",
          "opacity-0 group-hover:opacity-100 transition-opacity"
        )}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function ConversationReader({
  id,
  conversation,
}: {
  id: string;
  conversation: AiConversation | undefined;
}) {
  const { data: messages = [], isLoading } = useAiMessages(id);
  const meta = conversation ? featureMeta(conversation.feature) : featureMeta("other");

  return (
    <>
      <SheetHeader className="px-5 py-4 border-b border-border/60">
        <SheetTitle className="text-left text-[15px] font-semibold tracking-tight">
          {conversation?.title || "Suhbat"}
        </SheetTitle>
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <meta.icon className={cn("w-3.5 h-3.5", meta.tone)} strokeWidth={2.2} />
          <span>{meta.label}</span>
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            Bu suhbatda xabarlar yo'q.
          </div>
        ) : (
          messages
            .filter((m) => m.role !== "system")
            .map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex",
                  m.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words",
                    m.role === "user"
                      ? "bg-foreground text-background"
                      : "bg-secondary/60 text-foreground"
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))
        )}
      </div>

      {conversation && (
        <div className="px-5 py-3 border-t border-border/60">
          <Link to={meta.href} className="block">
            <Button
              className="w-full h-10 rounded-2xl font-semibold text-[13.5px] tracking-tight"
              variant="secondary"
            >
              <span className="flex items-center gap-1.5">
                {meta.label} sahifasiga o'tish
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </Button>
          </Link>
        </div>
      )}
    </>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mb-5">
        <MessageSquare className="w-7 h-7 text-violet-500" strokeWidth={2} />
      </div>
      <h2 className="text-[20px] font-semibold tracking-tight text-foreground">
        Hali suhbatlar yo'q
      </h2>
      <p className="mt-2 text-sm text-muted-foreground max-w-sm">
        AI Ustoz bilan birinchi savolingizni bering — suhbat avtomatik bu yerda
        saqlanadi.
      </p>
      <Link to="/advisor" className="mt-5">
        <Button className="h-10 rounded-full px-5 text-[13.5px] font-semibold">
          AI Ustoz bilan boshlash
          <ArrowUpRight className="ml-1.5 w-3.5 h-3.5" />
        </Button>
      </Link>
    </div>
  );
}
