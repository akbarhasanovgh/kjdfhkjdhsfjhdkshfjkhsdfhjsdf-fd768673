import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

/**
 * Apple-style "Hello" splash shown ONCE to newly registered users.
 * After a brief, calm intro it forwards to /onboarding.
 */
export default function HelloWelcome() {
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => navigate("/onboarding", { replace: true }), 4200);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <main
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background"
      aria-label="Xush kelibsiz"
    >
      {/* soft ambient wash */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
        style={{
          background:
            "radial-gradient(60% 50% at 50% 45%, hsl(var(--primary) / 0.10), transparent 70%)",
        }}
      />

      <div className="relative flex flex-col items-center px-6 text-center">
        {/* Cursive "Xush kelibsiz" — drawn-on look */}
        <motion.h1
          initial={{ opacity: 0, y: 8, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="font-[ui-serif,Georgia,serif] italic text-foreground tracking-[-0.04em]"
          style={{
            fontSize: "clamp(3.5rem, 12vw, 9rem)",
            lineHeight: 1,
            fontWeight: 400,
          }}
        >
          Xush kelibsiz
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.8, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 text-sm text-muted-foreground tracking-wide"
        >
          EduPath’ga xush kelibsiz
        </motion.p>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.6, duration: 0.6 }}
          onClick={() => navigate("/onboarding", { replace: true })}
          className="mt-10 text-xs text-muted-foreground hover:text-foreground transition-colors tracking-widest uppercase"
        >
          Boshlash
        </motion.button>
      </div>
    </main>
  );
}
