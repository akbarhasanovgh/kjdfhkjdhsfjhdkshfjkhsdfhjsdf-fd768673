import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X } from "lucide-react";
import confetti from "canvas-confetti";
import { toPng } from "html-to-image";

interface Props {
  open: boolean;
  courseName: string;
  userName: string;
  onClose: () => void;
}

/** Deterministic certificate ID derived from name + course + date */
function makeCertId(userName: string, courseName: string, dateIso: string) {
  const s = `${userName}|${courseName}|${dateIso}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const hex = h.toString(16).toUpperCase().padStart(8, "0");
  return `EDU-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

/** WebAudio "pop"/"poof" burst — synthesized so no asset needed. */
function playConfettiPop(ctx: AudioContext, when: number, side: "L" | "R") {
  const dur = 0.55;
  // 1) sharp "pop" — short sine blip with quick pitch drop
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(720, when);
  osc.frequency.exponentialRampToValueAtTime(120, when + 0.09);
  oscGain.gain.setValueAtTime(0.0001, when);
  oscGain.gain.exponentialRampToValueAtTime(0.55, when + 0.01);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);

  // 2) "poof" tail — short noise burst, low-passed, panned
  const bufferSize = Math.floor(ctx.sampleRate * dur);
  const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.setValueAtTime(1800, when);
  noiseFilter.frequency.exponentialRampToValueAtTime(420, when + dur);
  noiseFilter.Q.value = 0.7;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, when);
  noiseGain.gain.exponentialRampToValueAtTime(0.35, when + 0.02);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, when + dur);

  // Pan slightly L/R for stereo feel
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (panner) panner.pan.value = side === "L" ? -0.6 : 0.6;

  const out = ctx.createGain();
  out.gain.value = 0.8;

  oscGain.connect(panner ?? out);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(panner ?? out);
  if (panner) panner.connect(out);
  out.connect(ctx.destination);

  osc.connect(oscGain);
  osc.start(when);
  osc.stop(when + 0.2);
  noise.start(when);
  noise.stop(when + dur + 0.02);
}

/**
 * Apple/EduPath-inspired modernist certificate.
 * Clean, restrained, ink-on-white with a single accent stripe.
 * Confetti uses mixed academic palette + synthesized "pop" sounds.
 */
export function CompletionCertificate({ open, courseName, userName, onClose }: Props) {
  const firedRef = useRef(false);
  const certRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const [downloading, setDownloading] = useState(false);

  const today = useMemo(
    () =>
      new Date().toLocaleDateString("uz-UZ", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    []
  );
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const certId = useMemo(
    () => makeCertId(userName, courseName, todayIso),
    [userName, courseName, todayIso]
  );

  useEffect(() => {
    if (!open) {
      firedRef.current = false;
      return;
    }
    if (firedRef.current) return;
    firedRef.current = true;

    // Mixed academic palette
    const colors = [
      "#2D6BFF", // academic blue
      "#F59E0B", // orange
      "#10B981", // green
      "#EF4444", // red
      "#8B5CF6", // purple
    ];

    const duration = 2800;
    const end = Date.now() + duration;

    // Audio
    try {
      if (!audioRef.current) {
        const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
        audioRef.current = new AC();
      }
      const ctx = audioRef.current!;
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime;
      // Schedule 5 alternating pops (left/right) across the celebration
      [0, 0.18, 0.5, 0.95, 1.6].forEach((t, i) => {
        playConfettiPop(ctx, now + t, i % 2 === 0 ? "L" : "R");
      });
    } catch {
      // Audio is best-effort
    }

    const tick = () => {
      const timeLeft = end - Date.now();
      if (timeLeft <= 0) return;
      const particleCount = 6;
      confetti({
        particleCount,
        angle: 60,
        spread: 78,
        startVelocity: 60,
        origin: { x: 0, y: 0.72 },
        colors,
        scalar: 0.95,
        ticks: 240,
      });
      confetti({
        particleCount,
        angle: 120,
        spread: 78,
        startVelocity: 60,
        origin: { x: 1, y: 0.72 },
        colors,
        scalar: 0.95,
        ticks: 240,
      });
      requestAnimationFrame(tick);
    };
    tick();
  }, [open]);

  const handleDownload = async () => {
    if (!certRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(certRef.current, {
        pixelRatio: 2.5,
        cacheBust: true,
        backgroundColor: "#ffffff",
      });
      const link = document.createElement("a");
      const safeCourse = courseName
        .replace(/[^\p{L}\p{N}\s-]/gu, "")
        .trim()
        .replace(/\s+/g, "_")
        .slice(0, 40);
      link.download = `EduPath_Sertifikat_${safeCourse || "kurs"}_${certId}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error("[certificate] download failed", e);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 bg-foreground/55 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl my-auto"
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

            {/* CERTIFICATE — captured by html-to-image */}
            <div
              ref={certRef}
              className="relative overflow-hidden rounded-[1.75rem]"
              style={{
                background: "#FFFFFF",
                color: "#0A0A0A",
                fontFamily:
                  "'Inter', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif",
                boxShadow:
                  "0 1px 0 rgba(10,10,10,0.04), 0 40px 120px -40px rgba(10,10,10,0.35)",
                border: "1px solid rgba(10,10,10,0.08)",
              }}
            >
              {/* Single accent stripe — Apple-like restraint */}
              <div
                aria-hidden
                style={{
                  height: 4,
                  background:
                    "linear-gradient(90deg,#2D6BFF 0%,#8B5CF6 25%,#EF4444 50%,#F59E0B 75%,#10B981 100%)",
                }}
              />

              <div className="px-8 sm:px-16 pt-12 pb-12 sm:pt-14 sm:pb-14 text-center">
                {/* Wordmark */}
                <div
                  className="text-[11px] sm:text-[12px] font-semibold"
                  style={{ letterSpacing: "0.38em", color: "#0A0A0A" }}
                >
                  EDUPATH
                </div>
                <div
                  className="mt-1 text-[10px] sm:text-[11px]"
                  style={{ letterSpacing: "0.32em", color: "#6B7280" }}
                >
                  CERTIFICATE OF COMPLETION
                </div>

                {/* Headline */}
                <motion.h2
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25, duration: 0.5 }}
                  className="mt-10 text-[2rem] sm:text-[2.75rem]"
                  style={{
                    fontWeight: 600,
                    letterSpacing: "-0.045em",
                    lineHeight: 1.05,
                    color: "#0A0A0A",
                  }}
                >
                  Tabriklaymiz.
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45, duration: 0.4 }}
                  className="mt-5 text-sm sm:text-[15px]"
                  style={{ color: "#6B7280", lineHeight: 1.6 }}
                >
                  Mazkur sertifikat
                </motion.p>

                {/* Recipient */}
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                  className="mt-2 text-[1.75rem] sm:text-[2.25rem]"
                  style={{
                    fontWeight: 600,
                    letterSpacing: "-0.035em",
                    color: "#0A0A0A",
                    lineHeight: 1.1,
                  }}
                >
                  {userName || "O'quvchi"}
                </motion.p>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.75, duration: 0.4 }}
                  className="mt-5 text-sm sm:text-[15px] max-w-md mx-auto"
                  style={{ color: "#6B7280", lineHeight: 1.6 }}
                >
                  nomli o'quvchi quyidagi kursni to'liq tugatganligini tasdiqlaymiz
                </motion.p>

                {/* Course */}
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9, duration: 0.5 }}
                  className="mt-6 text-base sm:text-xl"
                  style={{
                    fontWeight: 500,
                    color: "#2D6BFF",
                    letterSpacing: "-0.015em",
                  }}
                >
                  {courseName}
                </motion.p>

                {/* Meta row — date + ID, ultra clean */}
                <div
                  className="mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] sm:text-[11px]"
                  style={{
                    borderTop: "1px solid rgba(10,10,10,0.08)",
                    color: "#6B7280",
                    letterSpacing: "0.2em",
                  }}
                >
                  <span style={{ textTransform: "uppercase" }}>{today}</span>
                  <span
                    style={{
                      fontFamily:
                        "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
                      letterSpacing: "0.18em",
                    }}
                  >
                    {certId}
                  </span>
                </div>
              </div>
            </div>

            {/* Action buttons (outside captured area) */}
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="inline-flex h-10 px-5 items-center gap-2 rounded-full bg-primary text-primary-foreground text-sm font-medium tracking-tight hover:scale-[1.03] active:scale-[0.98] transition-transform disabled:opacity-60 disabled:cursor-wait"
              >
                <Download className="h-4 w-4" strokeWidth={2.4} />
                {downloading ? "Yuklanmoqda…" : "PNG yuklab olish"}
              </button>
              <button
                onClick={onClose}
                className="inline-flex h-10 px-5 items-center gap-1.5 rounded-full bg-background/90 border border-border/60 text-foreground text-sm font-medium tracking-tight hover:bg-secondary transition-colors"
              >
                Yopish
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
