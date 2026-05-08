import { useState } from "react";
import { useAvatarOptions } from "@/hooks/useAvatarOptions";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";
import { Check, Loader2, Lock, Crown, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

interface AvatarPickerProps {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  /** Number of avatars to show before "show more" (default 8) */
  initialCount?: number;
}

const TIER_ORDER: Record<string, number> = { free: 0, premium: 1, elite: 2 };
const TIER_LABELS: Record<string, string> = { free: "Bepul", premium: "Scholar", elite: "Ivy" };

export function AvatarPicker({ value, onChange, initialCount = 8 }: AvatarPickerProps) {
  const { data: avatars, isLoading } = useAvatarOptions();
  const { tier } = useSubscription();
  const [expanded, setExpanded] = useState(false);

  const userTierLevel = TIER_ORDER[tier || "free"] ?? 0;

  const canSelect = (requiredTier: string) => {
    const required = TIER_ORDER[requiredTier] ?? 0;
    return userTierLevel >= required;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!avatars?.length) {
    return (
      <p className="text-xs text-muted-foreground text-center py-3">
        Hali avatar tanlovlari mavjud emas
      </p>
    );
  }

  const visible = expanded ? avatars : avatars.slice(0, initialCount);
  const hasMore = avatars.length > initialCount;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
        {visible.map((avatar) => {
          const selected = value === avatar.image_url;
          const locked = !canSelect(avatar.required_tier);
          return (
            <motion.button
              key={avatar.id}
              type="button"
              whileTap={locked ? {} : { scale: 0.92 }}
              onClick={() => {
                if (locked) {
                  toast.error(
                    `Bu avatar faqat ${TIER_LABELS[avatar.required_tier]} obunachilari uchun`,
                  );
                  return;
                }
                onChange(avatar.image_url);
              }}
              className={cn(
                "relative rounded-full overflow-hidden aspect-square",
                "border-2 transition-all duration-200",
                locked
                  ? "border-border opacity-60 cursor-not-allowed grayscale-[40%]"
                  : selected
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:border-foreground/40",
              )}
            >
              <img
                src={avatar.image_url}
                alt={avatar.name}
                className="w-full h-full object-cover"
                style={{ objectPosition: avatar.object_position || "center" }}
              />
              {selected && !locked && (
                <div className="absolute inset-0 bg-primary/30 flex items-center justify-center">
                  <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                    <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} />
                  </div>
                </div>
              )}
              {locked && (
                <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full bg-foreground/80 flex items-center justify-center">
                    <Crown className="h-3 w-3 text-background" />
                  </div>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        {hasMore && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-full border border-border hover:border-foreground/40"
          >
            <ChevronDown
              className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")}
            />
            {expanded ? "Kamroq" : `Yana ${avatars.length - initialCount} ta`}
          </button>
        )}
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-xs font-medium text-muted-foreground hover:text-destructive transition-colors px-3 py-1.5 rounded-full border border-border hover:border-destructive/40"
          >
            Olib tashlash
          </button>
        )}
      </div>
    </div>
  );
}
