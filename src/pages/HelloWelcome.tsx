import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";

/**
 * Apple-style "Hello" splash shown once to newly registered users.
 * - Inter typography (project default)
 * - Course-completion confetti (academic palette)
 * - Netflix-style "ta-dum" intro via WebAudio
 * - Fully responsive via clamp()
 */

// Synthesize Netflix-ish "ta-dum": short percussive low pulse, then a
// deeper sustained boom. Two sine oscillators with quick attack + decay.
function playTaDum(ctx: AudioContext) {
  const master = ctx.createGain();
  master.gain.value = 0.6;
  master.connect(ctx.destination);

  const note = (freq: number, start: number, dur: number, peak: number) => {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator(); // sub-octave for body
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;

    osc.type = "sine";
    sub.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.5, start);
    osc.frequency.exponentialRampToValueAtTime(freq, start + 0.06);
    sub.frequency.setValueAtTime(freq / 2, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    osc.start(start);
    sub.start(start);
    osc.stop(start + dur + 0.05);
    sub.stop(start + dur + 0.05);
  };

  const t0 = ctx.currentTime + 0.05;
  // "ta" — short, brighter
  note(98, t0, 0.22, 0.7);
  // "dum" — deeper, sustained
  note(61.7, t0 + 0.28, 1.4, 0.9);
}

export default function HelloWelcome() {
  const navigate = useNavigate();
  const audioRef = useRef<AudioContext | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => navigate("/onboarding", { replace: true }), 4800);
    return () => clearTimeout(t);
  }, [navigate]);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;

    // Course-completion academic palette
    const colors = ["#2D6BFF", "#F59E0B", "#10B981", "#EF4444", "#8B5CF6"];
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const duration = isMobile ? 1600 : 2400;
    const end = Date.now() + duration;

    // Audio — Netflix "ta-dum"
    try {
      const AC =
        (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
      audioRef.current = new AC();
      const ctx = audioRef.current;
      if (ctx.state === "suspended") ctx.resume();
      playTaDum(ctx);
    } catch {
      /* audio is best-effort — autoplay may be blocked until interaction */
    }

    const tick = () => {
      const timeLeft = end - Date.now();
      if (timeLeft <= 0) return;
      const particleCount = isMobile ? 2 : 6;
      const spread = isMobile ? 55 : 78;
      const startVelocity = isMobile ? 42 : 60;
      const scalar = isMobile ? 0.75 : 0.95;
      confetti({
        particleCount,
        angle: 60,
        spread,
        startVelocity,
        origin: { x: 0, y: 0.72 },
        colors,
        scalar,
        ticks: 200,
      });
      confetti({
        particleCount,
        angle: 120,
        spread,
        startVelocity,
        origin: { x: 1, y: 0.72 },
        colors,
        scalar,
        ticks: 200,
      });
      // Throttle on mobile to ~30fps via setTimeout instead of rAF
      if (isMobile) {
        setTimeout(tick, 120);
      } else {
        requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      try { audioRef.current?.close(); } catch { /* noop */ }
    };
  }, []);

  return (
    <main
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background"
      aria-label="Xush kelibsiz"
    >
      {/* ambient wash */}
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

      <div className="relative flex flex-col items-center px-6 text-center max-w-[92vw]">
        <motion.h1
          initial={{ opacity: 0, y: 10, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="font-sans font-semibold text-foreground tracking-[-0.05em]"
          style={{
            fontSize: "clamp(2.75rem, 11vw, 8rem)",
            lineHeight: 1.02,
          }}
        >
          Xush kelibsiz
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.6, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 sm:mt-6 text-xs sm:text-sm text-muted-foreground tracking-wide"
        >
          EduPath’ga xush kelibsiz
        </motion.p>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.4, duration: 0.6 }}
          onClick={() => navigate("/onboarding", { replace: true })}
          className="mt-8 sm:mt-10 text-[11px] sm:text-xs text-muted-foreground hover:text-foreground transition-colors tracking-[0.2em] uppercase"
        >
          Boshlash
        </motion.button>
      </div>
    </main>
  );
}
