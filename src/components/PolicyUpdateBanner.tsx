import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One-time banner announcing the v5.0 legal update
 * (2026-11-15 — Uzbekistan compliance: O'RQ-547 27¹-modda data localization,
 * O'RQ-792 E-Commerce Law, Consumer Rights Law).
 *
 * Dismissal is stored in localStorage; bump the KEY when the next policy revision ships.
 */
const KEY = "edupath_policy_v5_ack";

export function PolicyUpdateBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      /* private mode — silently skip */
    }
  }, []);

  if (!show) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, new Date().toISOString());
    } catch { /* noop */ }
    setShow(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed inset-x-3 bottom-3 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-md z-[60]",
        "rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl",
        "p-4 flex gap-3 items-start"
      )}
    >
      <div className="w-9 h-9 shrink-0 rounded-xl bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center">
        <ShieldCheck className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">
          Yangilangan Maxfiylik va Ommaviy oferta (v5.0)
        </p>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          O'zbekiston qonunchiligiga to'liq moslashtirildi: shaxsga doir ma'lumotlarni
          mahalliylashtirish (O'RQ-547 27<sup>1</sup>-modda), elektron tijorat (O'RQ-792) va
          iste'molchi huquqlari qoidalari qo'shildi.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <Link
            to="/privacy-policy"
            onClick={dismiss}
            className="inline-flex items-center rounded-full bg-foreground text-background text-xs font-medium px-3 py-1.5 hover:opacity-90 transition"
          >
            Maxfiylik siyosati
          </Link>
          <Link
            to="/terms-of-service"
            onClick={dismiss}
            className="inline-flex items-center rounded-full bg-muted text-foreground text-xs font-medium px-3 py-1.5 hover:bg-muted/70 transition"
          >
            Ommaviy oferta
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex items-center rounded-full text-xs font-medium px-3 py-1.5 text-muted-foreground hover:text-foreground transition"
          >
            Tushundim
          </button>
        </div>
      </div>
      <button
        type="button"
        aria-label="Yopish"
        onClick={dismiss}
        className="shrink-0 -mr-1 -mt-1 w-7 h-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/5 flex items-center justify-center transition"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
