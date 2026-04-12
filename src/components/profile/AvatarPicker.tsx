import { useAvatarOptions } from "@/hooks/useAvatarOptions";
import { useSubscription } from "@/hooks/useSubscription";
import { cn } from "@/lib/utils";

import { motion } from "framer-motion";
import { toast } from "sonner";
import { Check, Crown, Lock, SpinnerGap } from "@phosphor-icons/react";

interface AvatarPickerProps {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
}

const TIER_ORDER: Record<string, number> = { free: 0, premium: 1, elite: 2 };
const TIER_LABELS: Record<string, string> = { free: "Bepul", premium: "Premium", elite: "Elite" };
const TIER_COLORS: Record<string, string> = {
  free: "bg-green-brand",
  premium: "bg-coral",
  elite: "bg-yellow-brand",
};

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  const { data: avatars, isLoading } = useAvatarOptions();
  const { tier } = useSubscription();

  const userTierLevel = TIER_ORDER[tier || "free"] ?? 0;

  const canSelect = (requiredTier: string) => {
    const required = TIER_ORDER[requiredTier] ?? 0;
    return userTierLevel >= required;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-4">
        <SpinnerGap className="h-5 w-5 animate-spin text-muted-foreground" />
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

  // Group by required_tier (free first, then premium, then elite)
  const tierGroups = ["free", "premium", "elite"].filter((t) =>
    avatars.some((a) => a.required_tier === t)
  );

  return (
    <div className="space-y-4">
      {/* Remove avatar button */}
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="w-full text-xs font-bold uppercase text-destructive hover:text-destructive/80 border-2 border-destructive/20 hover:border-destructive/40 rounded-lg py-2 transition-all"
        >
          Avatarni olib tashlash
        </button>
      )}
      {tierGroups.map((tierKey) => (
        <div key={tierKey}>
          <div className="flex items-center gap-2 mb-2">
            <div className={cn("w-2 h-2 rounded-full", TIER_COLORS[tierKey])} />
            <p className="text-[10px] uppercase font-black text-muted-foreground tracking-wider">
              {TIER_LABELS[tierKey]}
            </p>
            {!canSelect(tierKey) && (
              <Lock className="h-3 w-3 text-muted-foreground" />
            )}
          </div>
          <div className="grid grid-cols-5 gap-2.5">
            {avatars
              .filter((a) => a.required_tier === tierKey)
              .map((avatar) => {
                const selected = value === avatar.image_url;
                const locked = !canSelect(avatar.required_tier);
                return (
                  <motion.button
                    key={avatar.id}
                    type="button"
                    whileTap={locked ? {} : { scale: 0.9 }}
                    onClick={() => {
                      if (locked) {
                        toast.error(
                          `Bu avatar faqat ${TIER_LABELS[avatar.required_tier]} obunachilari uchun`
                        );
                        return;
                      }
                      onChange(avatar.image_url);
                    }}
                    className={cn(
                      "relative rounded-full overflow-hidden aspect-square",
                      "border-3 transition-all duration-200",
                      locked
                        ? "border-foreground/10 opacity-60 cursor-not-allowed grayscale-[40%]"
                        : selected
                        ? "border-coral ring-2 ring-coral/30 scale-105"
                        : "border-foreground/20 hover:border-foreground/50"
                    )}
                  >
                    <img
                      src={avatar.image_url}
                      alt={avatar.name}
                      className="w-full h-full object-cover"
                    />
                    {/* Selected check */}
                    {selected && !locked && (
                      <div className="absolute inset-0 bg-coral/30 flex items-center justify-center">
                        <div className="w-5 h-5 bg-coral rounded-full flex items-center justify-center">
                          <Check className="h-3 w-3 text-white" />
                        </div>
                      </div>
                    )}
                    {/* Locked overlay */}
                    {locked && (
                      <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
                        <div className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center",
                          TIER_COLORS[avatar.required_tier]
                        )}>
                          <Crown className="h-3 w-3 text-white" />
                        </div>
                      </div>
                    )}
                  </motion.button>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}
