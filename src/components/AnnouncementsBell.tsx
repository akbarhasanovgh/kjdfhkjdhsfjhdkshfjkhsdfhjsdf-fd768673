import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Megaphone, Sparkles, Rocket, GraduationCap, BookOpen, Star, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAnnouncements, type Announcement } from "@/hooks/useAnnouncements";
import { cn } from "@/lib/utils";

interface AnnouncementsBellProps {
  className?: string;
}

/**
 * Color tokens cycled per announcement (OnePrep-style colored chips & CTAs).
 * Uses semantic project tokens defined in index.css.
 */
const ACCENTS = [
  { bg: "bg-[hsl(var(--coral))]", text: "text-[hsl(var(--coral))]", soft: "bg-[hsl(var(--coral)/0.12)]" },
  { bg: "bg-[hsl(var(--blue))]", text: "text-[hsl(var(--blue))]", soft: "bg-[hsl(var(--blue)/0.12)]" },
  { bg: "bg-[hsl(var(--green))]", text: "text-[hsl(var(--green))]", soft: "bg-[hsl(var(--green)/0.12)]" },
  { bg: "bg-[hsl(var(--pink))]", text: "text-[hsl(var(--pink))]", soft: "bg-[hsl(var(--pink)/0.12)]" },
  { bg: "bg-[hsl(var(--yellow))]", text: "text-[hsl(var(--yellow))]", soft: "bg-[hsl(var(--yellow)/0.12)]" },
] as const;

const ICONS = [Sparkles, Rocket, GraduationCap, BookOpen, Star, Gift, Megaphone] as const;

function pickIcon(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return ICONS[h % ICONS.length];
}

function AnnouncementCard({
  a,
  index,
  onNavigate,
}: {
  a: Announcement;
  index: number;
  onNavigate: () => void;
}) {
  const accent = ACCENTS[index % ACCENTS.length];
  const Icon = pickIcon(a.id);

  const href = a.blog_post_id
    ? `/blog/${a.blog_post_id}`
    : a.link_url || null;
  const isExternal =
    href?.startsWith("http://") || href?.startsWith("https://");

  const ctaLabel = a.blog_post_id ? "Batafsil" : a.link_url ? "Ko'rish" : null;

  const Cta =
    href && ctaLabel ? (
      isExternal ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          className={cn(
            "inline-flex items-center justify-center px-4 py-1.5 rounded-full text-xs font-semibold text-white transition-transform active:scale-95",
            accent.bg
          )}
        >
          {ctaLabel}
        </a>
      ) : (
        <Link
          to={href}
          onClick={onNavigate}
          className={cn(
            "inline-flex items-center justify-center px-4 py-1.5 rounded-full text-xs font-semibold text-white transition-transform active:scale-95",
            accent.bg
          )}
        >
          {ctaLabel}
        </Link>
      )
    ) : null;

  return (
    <div className="rounded-xl bg-muted/40 dark:bg-muted/20 p-3 flex gap-3">
      {/* Colored icon avatar */}
      <div
        className={cn(
          "shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white",
          accent.bg
        )}
      >
        <Icon className="w-5 h-5" strokeWidth={2.4} />
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-bold leading-tight text-foreground">
          {a.title}
        </h4>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed whitespace-pre-wrap">
          {a.message}
        </p>

        {a.image_url && (
          <img
            src={a.image_url}
            alt=""
            loading="lazy"
            className="w-full h-28 object-cover rounded-lg mt-2 border border-border/40"
          />
        )}

        {Cta && <div className="mt-2.5">{Cta}</div>}
      </div>
    </div>
  );
}

export function AnnouncementsBell({ className }: AnnouncementsBellProps) {
  const [open, setOpen] = useState(false);
  const { data: announcements = [], isLoading } = useAnnouncements();

  const hasItems = announcements.length > 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="E'lonlar"
          className={cn(
            "relative h-9 w-9 rounded-xl border-0",
            "hover:bg-foreground/[0.06] active:scale-95",
            "transition-all duration-200",
            "text-muted-foreground hover:text-foreground",
            className
          )}
        >
          <Bell className="w-4 h-4" />
          {hasItems && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[hsl(var(--coral))] ring-2 ring-background" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[min(400px,calc(100vw-1rem))] p-0 overflow-hidden rounded-2xl border-border/60 shadow-xl"
      >
        <div className="px-4 pt-4 pb-2">
          <h3 className="text-lg font-bold tracking-tight">E'lonlar</h3>
        </div>

        <ScrollArea className="max-h-[460px]">
          <div className="px-3 pb-3 space-y-2">
            {isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Yuklanmoqda...
              </div>
            ) : !hasItems ? (
              <div className="p-8 text-center">
                <Bell className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  Hozircha e'lonlar yo'q
                </p>
              </div>
            ) : (
              announcements.map((a, i) => (
                <AnnouncementCard
                  key={a.id}
                  a={a}
                  index={i}
                  onNavigate={() => setOpen(false)}
                />
              ))
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
