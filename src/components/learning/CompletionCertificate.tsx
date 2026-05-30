import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, X } from "lucide-react";
import confetti from "canvas-confetti";

interface Props {
  open: boolean;
  courseName: string;
  userName: string;
  onClose: () => void;
}

/**
 * Steve-Jobs-flavoured completion certificate. Opens as a modal,
 * fires confetti from both sides, and renders a hairline-elegant
 * certificate card bearing the user's name + course title.
 */
export function CompletionCertificate({ open, courseName, userName, onClose }: Props) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      firedRef.current = false;
      return;
    }
    if (firedRef.current) return;
    firedRef.current = true;

    // Two-sided confetti bursts → quiet, repeated for a few seconds.
    const duration = 2400;
    const end = Date.now() + duration;
    const colors = ["#2D6BFF", "#0A0A0A", "#F5C242", "#10B981"];

    const tick = () => {
      const timeLeft = end - Date.now();
      if (timeLeft <= 0) return;
      const particleCount = 4;
      confetti({
        particleCount,
        angle: 60,
        spread: 70,
        startVelocity: 55,
        origin: { x: 0, y: 0.7 },
        colors,
        scalar: 0.9,
        ticks: 220,
      });
      confetti({
        particleCount,
        angle: 120,
        spread: 70,
        startVelocity: 55,
        origin: { x: 1, y: 0.7 },
        colors,
        scalar: 0.9,
        ticks: 220,
      });
      requestAnimationFrame(tick);
    };
    tick();
  }, [open]);

  const today = new Date().toLocaleDateString("uz-UZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 bg-foreground/55 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close */}
            <button
              onClick={onClose}
              aria-label="Yopish"
              className="absolute -top-3 -right-3 z-10 h-9 w-9 rounded-full bg-background border border-border/60 flex items-center justify-center shadow-[0_8px_24px_-8px_hsl(var(--foreground)/0.3)] hover:scale-105 transition-transform"
            >
              <X className="h-4 w-4" strokeWidth={2.4} />
            </button>

            {/* Certificate */}
            <div className="relative overflow-hidden rounded-[2rem] bg-background border border-border/60 shadow-[0_40px_120px_-40px_hsl(var(--foreground)/0.45)]">
              {/* Inner hairline frame */}
              <div className="absolute inset-4 sm:inset-6 border border-border/60 rounded-[1.5rem] pointer-events-none" />
              {/* Corner ticks */}
              {[
                "top-6 left-6",
                "top-6 right-6 rotate-90",
                "bottom-6 left-6 -rotate-90",
                "bottom-6 right-6 rotate-180",
              ].map((pos, i) => (
                <div
                  key={i}
                  className={`absolute ${pos} pointer-events-none w-4 h-4`}
                  aria-hidden
                >
                  <div className="absolute top-0 left-0 w-full h-px bg-foreground/70" />
                  <div className="absolute top-0 left-0 h-full w-px bg-foreground/70" />
                </div>
              ))}

              <div className="relative px-8 sm:px-14 py-12 sm:py-16 text-center">
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 text-primary"
                >
                  <Award className="h-7 w-7" strokeWidth={1.8} />
                </motion.div>

                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="mt-5 text-[10px] sm:text-[11px] font-semibold tracking-[0.28em] text-muted-foreground uppercase"
                >
                  Sertifikat · EduPath
                </motion.p>

                <motion.h2
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.04em] text-foreground"
                >
                  Tabriklaymiz!
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.55, duration: 0.5 }}
                  className="mt-6 text-xs sm:text-sm text-muted-foreground"
                >
                  Ushbu sertifikat
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7, duration: 0.5 }}
                  className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-foreground"
                >
                  {userName || "O'quvchi"}
                </motion.p>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.85, duration: 0.5 }}
                  className="mt-3 text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed"
                >
                  tomonidan quyidagi kurs muvaffaqiyatli tugatilganini tasdiqlaydi:
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.0, duration: 0.5 }}
                  className="mt-3 text-base sm:text-lg font-medium tracking-tight text-primary px-4"
                >
                  «{courseName}»
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 64 }}
                  transition={{ delay: 1.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="mx-auto mt-8 h-px bg-foreground/30"
                />

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.3, duration: 0.4 }}
                  className="mt-3 text-[10px] sm:text-[11px] font-medium tracking-[0.18em] text-muted-foreground uppercase"
                >
                  {today}
                </motion.p>

                <motion.button
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.45, duration: 0.4 }}
                  onClick={onClose}
                  className="mt-10 inline-flex h-10 px-6 items-center gap-1.5 rounded-full bg-foreground text-background text-sm font-medium tracking-tight hover:scale-[1.03] active:scale-[0.98] transition-transform"
                >
                  Rahmat
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
