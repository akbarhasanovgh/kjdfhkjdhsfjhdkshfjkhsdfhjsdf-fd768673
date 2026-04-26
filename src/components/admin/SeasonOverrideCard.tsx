/**
 * Admin-only control that flips the platform-wide season override.
 *   Auto    → every viewer follows their device clock (default behavior).
 *   Winter / Spring / Summer / Autumn → forced for everyone, instantly,
 *   via Supabase Realtime.
 */
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Snowflake, Flower2, Sun, Leaf, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  setSeasonOverride,
  useSeasonOverride,
  type SeasonOverride,
} from "@/hooks/useSeasonOverride";

const OPTIONS: Array<{
  value: SeasonOverride;
  label: string;
  hint: string;
  icon: typeof Sparkles;
  ring: string;
}> = [
  { value: "auto", label: "Avto", hint: "Sana bo'yicha", icon: Sparkles, ring: "ring-primary/30" },
  { value: "winter", label: "Qish", hint: "Qor", icon: Snowflake, ring: "ring-sky-400/40" },
  { value: "spring", label: "Bahor", hint: "Gulbarglar", icon: Flower2, ring: "ring-pink-400/40" },
  { value: "summer", label: "Yoz", hint: "Quyosh", icon: Sun, ring: "ring-amber-400/40" },
  { value: "autumn", label: "Kuz", hint: "Barglar", icon: Leaf, ring: "ring-orange-400/40" },
];

export function SeasonOverrideCard() {
  const { override, effectiveSeason, loading } = useSeasonOverride();
  const [pending, setPending] = useState<SeasonOverride | null>(null);

  const apply = async (value: SeasonOverride) => {
    if (value === override) return;
    setPending(value);
    try {
      const applied = await setSeasonOverride(value);
      toast.success(
        applied === "auto"
          ? "Mavsum avtomatik aniqlanadi"
          : `Mavsum hammaga «${optLabel(applied)}» qilib o'rnatildi`,
      );
    } catch (e) {
      toast.error("O'zgartirib bo'lmadi", {
        description: e instanceof Error ? e.message : "Qayta urinib ko'ring",
      });
    } finally {
      setPending(null);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" />
          Mavsum boshqaruvi
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Bosh sahifa ({"/home"}) fonidagi mavsumiy effektlarni hamma uchun bir vaqtda boshqaring.
          {" "}<span className="font-medium text-foreground/80">Avto</span> rejimida har bir foydalanuvchining qurilma soati bo'yicha ishlaydi.
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isActive = opt.value === override;
            const isPending = pending === opt.value;
            return (
              <Button
                key={opt.value}
                variant="outline"
                disabled={loading || pending !== null}
                onClick={() => apply(opt.value)}
                className={cn(
                  "h-auto flex flex-col items-center gap-1.5 py-3 px-2 transition-all",
                  isActive && cn("ring-2 ring-offset-2 ring-offset-background bg-muted", opt.ring),
                )}
              >
                {isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
                <span className="text-xs font-semibold">{opt.label}</span>
                <span className="text-[10px] text-muted-foreground">{opt.hint}</span>
              </Button>
            );
          })}
        </div>
        {!loading && (
          <p className="mt-3 text-xs text-muted-foreground">
            Joriy holat:{" "}
            <span className="font-medium text-foreground">
              {override === "auto" ? `Avto (${optLabel(effectiveSeason)})` : optLabel(override)}
            </span>
            {override !== "auto" && " — barcha foydalanuvchilar uchun majburiy."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function optLabel(value: SeasonOverride) {
  return OPTIONS.find((option) => option.value === value)?.label ?? value;
}
