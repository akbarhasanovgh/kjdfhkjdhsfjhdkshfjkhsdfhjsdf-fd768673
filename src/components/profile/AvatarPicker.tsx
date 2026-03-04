import { useAvatarOptions } from "@/hooks/useAvatarOptions";
import { cn } from "@/lib/utils";
import { Check, Loader2, User } from "lucide-react";
import { motion } from "framer-motion";

interface AvatarPickerProps {
  value: string | null | undefined;
  onChange: (url: string) => void;
}

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  const { data: avatars, isLoading } = useAvatarOptions();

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

  // Group by category
  const categories = [...new Set(avatars.map((a) => a.category))];

  return (
    <div className="space-y-3">
      {categories.map((cat) => (
        <div key={cat}>
          {categories.length > 1 && (
            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider mb-2">
              {cat}
            </p>
          )}
          <div className="grid grid-cols-5 gap-2.5">
            {avatars
              .filter((a) => a.category === cat)
              .map((avatar) => {
                const selected = value === avatar.image_url;
                return (
                  <motion.button
                    key={avatar.id}
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onChange(avatar.image_url)}
                    className={cn(
                      "relative rounded-full overflow-hidden aspect-square",
                      "border-3 transition-all duration-200",
                      selected
                        ? "border-coral ring-2 ring-coral/30 scale-105"
                        : "border-foreground/20 hover:border-foreground/50"
                    )}
                  >
                    <img
                      src={avatar.image_url}
                      alt={avatar.name}
                      className="w-full h-full object-cover"
                    />
                    {selected && (
                      <div className="absolute inset-0 bg-coral/30 flex items-center justify-center">
                        <div className="w-5 h-5 bg-coral rounded-full flex items-center justify-center">
                          <Check className="h-3 w-3 text-white" />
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
