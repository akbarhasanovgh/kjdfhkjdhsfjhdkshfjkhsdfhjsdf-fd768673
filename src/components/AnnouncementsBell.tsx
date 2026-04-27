import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, ExternalLink, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

interface AnnouncementsBellProps {
  className?: string;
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
            "relative h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80 hover:text-foreground",
            className
          )}
        >
          <Bell className="w-4 h-4" />
          {hasItems && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-background" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(380px,calc(100vw-1rem))] p-0 overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold">E'lonlar</h3>
          </div>
          {hasItems && (
            <Badge variant="secondary" className="text-[10px] h-5 px-2">
              {announcements.length}
            </Badge>
          )}
        </div>

        <ScrollArea className="max-h-[420px]">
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
            <ul className="divide-y divide-border/60">
              {announcements.map((a) => {
                const href = a.blog_post_id
                  ? `/blog/${a.blog_post_id}`
                  : a.link_url || null;
                const isExternal =
                  href?.startsWith("http://") || href?.startsWith("https://");

                const ReadMore = href ? (
                  isExternal ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-1.5"
                      onClick={() => setOpen(false)}
                    >
                      Batafsil o'qish
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <Link
                      to={href}
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-1.5"
                      onClick={() => setOpen(false)}
                    >
                      Batafsil o'qish →
                    </Link>
                  )
                ) : null;

                return (
                  <li key={a.id} className="p-4 hover:bg-muted/40 transition-colors">
                    {a.image_url && (
                      <img
                        src={a.image_url}
                        alt=""
                        loading="lazy"
                        className="w-full h-32 object-cover rounded-md mb-3 border border-border/40"
                      />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold leading-tight">
                        {a.title}
                      </h4>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0 mt-0.5">
                        {formatDistanceToNow(new Date(a.created_at), {
                          addSuffix: false,
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed whitespace-pre-wrap">
                      {a.message}
                    </p>
                    {ReadMore}
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
