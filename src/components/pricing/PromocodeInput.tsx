import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Ticket, Loader2, Check, Sparkles } from "lucide-react";
import { useActivatePromocode } from "@/hooks/usePromocodes";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { triggerSeasonalBurst } from "@/lib/seasonalBurst";

// IMPORTANT: keep Shell defined OUTSIDE the component. Defining it inside
// would create a new component identity on every render, which would unmount
// and remount the entire input — that's what was eating the user's first keystroke.
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative rounded-[2rem] bg-card/70 backdrop-blur-xl border border-border/60 shadow-[0_10px_40px_-20px_hsl(var(--foreground)/0.12)] overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: "radial-gradient(ellipse 70% 60% at 0% 0%, hsl(var(--primary) / 0.10), transparent 70%)" }}
      />
      <div className="relative p-6 sm:p-7">{children}</div>
    </div>
  );
}

export function PromocodeInput() {
  // Uncontrolled input: typing does not re-render this component.
  const inputRef = useRef<HTMLInputElement>(null);
  const [hasValue, setHasValue] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [activatedTier, setActivatedTier] = useState<string | null>(null);
  const { user } = useAuth();
  const activatePromocode = useActivatePromocode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = inputRef.current?.value ?? "";
    const trimmed = raw.trim();
    if (!trimmed) return;

    const result = await activatePromocode.mutateAsync(trimmed.toUpperCase());
    if (result.success) {
      setActivatedTier(
        result.type === "discount"
          ? `${result.discount_percent}% chegirma`
          : result.tier || null
      );
      setShowSuccess(true);
      // 🌸 Two seasonal petals tumble out of the input — left + right edges.
      const inputEl = inputRef.current;
      if (inputEl) {
        const r = inputEl.getBoundingClientRect();
        triggerSeasonalBurst({
          x: r.left + r.width * 0.25,
          y: r.top + r.height * 0.5,
          count: 1,
          spread: 0.25,
        });
        triggerSeasonalBurst({
          x: r.left + r.width * 0.75,
          y: r.top + r.height * 0.5,
          count: 1,
          spread: 0.25,
        });
      }
      if (inputRef.current) inputRef.current.value = "";
      setHasValue(false);
      setTimeout(() => {
        setShowSuccess(false);
        setActivatedTier(null);
      }, 5000);
    }
  };

  if (!user) {
    return (
      <Shell>
        <div className="text-center py-4">
          <div className="h-12 w-12 mx-auto mb-3 rounded-2xl bg-muted ring-1 ring-inset ring-border/50 flex items-center justify-center">
            <Ticket className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-sm text-foreground/75 font-medium">
            Promokod ishlatish uchun tizimga kiring
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <Shell>
        <div className="flex items-center gap-3 mb-5">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-primary/15 to-sky-500/5 ring-1 ring-inset ring-primary/20 flex items-center justify-center">
            <Ticket className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-base font-semibold tracking-tight">Promokodingiz bormi?</h3>
            <p className="text-xs text-muted-foreground">Chegirma yoki bepul tier oching</p>
          </div>
        </div>

        <div className="relative">
          <form
            onSubmit={handleSubmit}
            className={cn(
              "flex flex-col sm:flex-row gap-2.5 transition-opacity",
              showSuccess && "opacity-0 pointer-events-none"
            )}
            aria-hidden={showSuccess}
          >
            <div className="relative flex-1">
              <Input
                ref={inputRef}
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Promokodni kiriting"
                defaultValue=""
                onChange={(e) => {
                  const next = e.target.value.trim().length > 0;
                  setHasValue((prev) => (prev === next ? prev : next));
                }}
                className="h-12 rounded-2xl text-base bg-muted/40 border-border/60 placeholder:text-foreground/30 focus-visible:ring-primary/30"
                maxLength={32}
                disabled={activatePromocode.isPending}
              />
            </div>
            <Button
              type="submit"
              disabled={!hasValue || activatePromocode.isPending}
              className={cn(
                "h-12 rounded-2xl px-5 text-sm font-medium gap-2",
                "bg-foreground text-background hover:bg-foreground/90"
              )}
            >
              {activatePromocode.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Faollashtirish
                </>
              )}
            </Button>
          </form>

          <AnimatePresence>
            {showSuccess && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 ring-1 ring-inset ring-emerald-500/25 p-6 text-center flex flex-col items-center justify-center"
              >
                <div className="h-12 w-12 mb-3 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_0_24px_-4px_hsl(160_84%_45%/0.5)]">
                  <Check className="h-6 w-6 text-white" strokeWidth={3} />
                </div>
                <p className="text-base font-semibold mb-1">
                  {activatedTier} faollashtirildi!
                </p>
                <p className="text-xs text-muted-foreground">
                  Promokod muvaffaqiyatli qo'llanildi
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Shell>
    </motion.div>
  );
}
