import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, Download, X } from "lucide-react";
import confetti from "canvas-confetti";
import { toPng } from "html-to-image";

interface Props {
  open: boolean;
  courseName: string;
  userName: string;
  onClose: () => void;
}

/** Deterministic-ish certificate ID derived from name + course + date */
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

/**
 * Elaborate completion certificate — ornamental border, serif display
 * typography, wax-seal monogram, signature lines, verification ID,
 * confetti, and PNG download.
 */
export function CompletionCertificate({ open, courseName, userName, onClose }: Props) {
  const firedRef = useRef(false);
  const certRef = useRef<HTMLDivElement | null>(null);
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
  const monogram = (userName || "E").trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!open) {
      firedRef.current = false;
      return;
    }
    if (firedRef.current) return;
    firedRef.current = true;

    const duration = 2800;
    const end = Date.now() + duration;
    const colors = ["#2D6BFF", "#0A0A0A", "#C9A84C", "#10B981", "#F5C242"];

    const tick = () => {
      const timeLeft = end - Date.now();
      if (timeLeft <= 0) return;
      const particleCount = 5;
      confetti({
        particleCount,
        angle: 60,
        spread: 75,
        startVelocity: 58,
        origin: { x: 0, y: 0.7 },
        colors,
        scalar: 0.95,
        ticks: 240,
      });
      confetti({
        particleCount,
        angle: 120,
        spread: 75,
        startVelocity: 58,
        origin: { x: 1, y: 0.7 },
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
      const safeCourse = courseName.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "_").slice(0, 40);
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
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 bg-foreground/60 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-3xl my-auto"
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
              className="relative overflow-hidden rounded-[2rem] shadow-[0_40px_120px_-40px_hsl(var(--foreground)/0.45)]"
              style={{
                background:
                  "radial-gradient(ellipse at top, #FBF8F1 0%, #F5F0E3 55%, #ECE3CC 100%)",
                color: "#0A0A0A",
                fontFamily:
                  "'Cormorant Garamond', 'Playfair Display', Georgia, 'Times New Roman', serif",
              }}
            >
              {/* Ornamental double border */}
              <div
                className="absolute inset-3 sm:inset-5 rounded-[1.6rem] pointer-events-none"
                style={{ border: "1px solid rgba(10,10,10,0.55)" }}
              />
              <div
                className="absolute inset-5 sm:inset-7 rounded-[1.4rem] pointer-events-none"
                style={{ border: "1px solid rgba(201,168,76,0.7)" }}
              />

              {/* Corner flourishes */}
              {(
                [
                  "top-7 left-7",
                  "top-7 right-7 rotate-90",
                  "bottom-7 right-7 rotate-180",
                  "bottom-7 left-7 -rotate-90",
                ] as const
              ).map((pos, i) => (
                <svg
                  key={i}
                  className={`absolute ${pos} pointer-events-none`}
                  width="44"
                  height="44"
                  viewBox="0 0 44 44"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M2 14 Q2 2 14 2"
                    stroke="#C9A84C"
                    strokeWidth="1.2"
                    fill="none"
                  />
                  <path
                    d="M2 22 Q2 8 14 8 M8 2 Q22 2 22 14"
                    stroke="rgba(10,10,10,0.45)"
                    strokeWidth="0.8"
                    fill="none"
                  />
                  <circle cx="6" cy="6" r="1.6" fill="#C9A84C" />
                </svg>
              ))}

              {/* Watermark monogram */}
              <div
                aria-hidden
                className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
                style={{
                  fontSize: "22rem",
                  fontWeight: 700,
                  color: "rgba(10,10,10,0.03)",
                  letterSpacing: "-0.05em",
                  lineHeight: 1,
                }}
              >
                E
              </div>

              <div className="relative px-8 sm:px-16 py-12 sm:py-16 text-center">
                {/* Header — wordmark */}
                <div className="flex items-center justify-center gap-3">
                  <div
                    className="h-px w-12 sm:w-20"
                    style={{ background: "rgba(10,10,10,0.4)" }}
                  />
                  <div className="inline-flex items-center gap-2">
                    <Award
                      className="h-4 w-4"
                      strokeWidth={1.6}
                      style={{ color: "#C9A84C" }}
                    />
                    <span
                      className="text-[10px] sm:text-[11px] font-semibold uppercase"
                      style={{
                        letterSpacing: "0.42em",
                        fontFamily: "Inter, sans-serif",
                        color: "#0A0A0A",
                      }}
                    >
                      EduPath
                    </span>
                  </div>
                  <div
                    className="h-px w-12 sm:w-20"
                    style={{ background: "rgba(10,10,10,0.4)" }}
                  />
                </div>

                <motion.h2
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25, duration: 0.5 }}
                  className="mt-7 text-[2.25rem] sm:text-[3rem] leading-none"
                  style={{ fontStyle: "italic", fontWeight: 500, letterSpacing: "-0.02em" }}
                >
                  Sertifikat
                </motion.h2>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.35, duration: 0.4 }}
                  className="mt-2 text-[10px] sm:text-[11px] uppercase"
                  style={{
                    letterSpacing: "0.32em",
                    fontFamily: "Inter, sans-serif",
                    color: "rgba(10,10,10,0.6)",
                  }}
                >
                  Muvaffaqiyatli tugatganligi haqida
                </motion.p>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5, duration: 0.4 }}
                  className="mt-9 text-sm sm:text-base"
                  style={{ color: "rgba(10,10,10,0.7)" }}
                >
                  Mazkur sertifikat
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                  className="mt-3 text-3xl sm:text-5xl"
                  style={{
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                    color: "#0A0A0A",
                  }}
                >
                  {userName || "O'quvchi"}
                </motion.p>

                {/* Decorative divider with diamond */}
                <div className="flex items-center justify-center gap-3 mt-5">
                  <div className="h-px w-16 sm:w-24" style={{ background: "rgba(10,10,10,0.3)" }} />
                  <div
                    className="w-2 h-2 rotate-45"
                    style={{ background: "#C9A84C" }}
                  />
                  <div className="h-px w-16 sm:w-24" style={{ background: "rgba(10,10,10,0.3)" }} />
                </div>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8, duration: 0.4 }}
                  className="mt-5 text-sm sm:text-base max-w-lg mx-auto leading-relaxed"
                  style={{ color: "rgba(10,10,10,0.75)" }}
                >
                  nomli o'quvchi quyidagi kursni to'liq o'qib chiqqanligini va barcha darslarni muvaffaqiyatli tugatganligini tasdiqlaymiz:
                </motion.p>

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.95, duration: 0.5 }}
                  className="mt-5 text-lg sm:text-2xl px-6"
                  style={{
                    fontStyle: "italic",
                    fontWeight: 500,
                    color: "#2D6BFF",
                    letterSpacing: "-0.01em",
                  }}
                >
                  «{courseName}»
                </motion.p>

                {/* Footer — signature + seal + date */}
                <div className="mt-12 grid grid-cols-3 items-end gap-4 sm:gap-8">
                  {/* Date */}
                  <div className="text-center">
                    <div
                      className="h-px mx-auto w-full max-w-[140px]"
                      style={{ background: "rgba(10,10,10,0.4)" }}
                    />
                    <p
                      className="mt-2 text-[10px] sm:text-[11px] uppercase"
                      style={{
                        letterSpacing: "0.22em",
                        fontFamily: "Inter, sans-serif",
                        color: "rgba(10,10,10,0.6)",
                      }}
                    >
                      Sana
                    </p>
                    <p
                      className="mt-1 text-xs sm:text-sm"
                      style={{ fontFamily: "Inter, sans-serif", color: "#0A0A0A" }}
                    >
                      {today}
                    </p>
                  </div>

                  {/* Seal */}
                  <div className="flex items-center justify-center">
                    <div
                      className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center"
                      style={{
                        background:
                          "radial-gradient(circle at 30% 30%, #E8C46A, #C9A84C 55%, #8A6F2C 100%)",
                        boxShadow:
                          "inset 0 2px 6px rgba(255,255,255,0.4), 0 6px 18px -6px rgba(138,111,44,0.55)",
                      }}
                    >
                      <div
                        className="absolute inset-1 rounded-full"
                        style={{ border: "1px dashed rgba(255,255,255,0.55)" }}
                      />
                      <span
                        className="relative text-2xl sm:text-3xl"
                        style={{
                          fontWeight: 700,
                          color: "#2A1F08",
                          fontStyle: "italic",
                        }}
                      >
                        {monogram}
                      </span>
                    </div>
                  </div>

                  {/* Signature */}
                  <div className="text-center">
                    <p
                      className="text-base sm:text-lg pb-1"
                      style={{ fontStyle: "italic", color: "#0A0A0A" }}
                    >
                      EduPath
                    </p>
                    <div
                      className="h-px mx-auto w-full max-w-[140px]"
                      style={{ background: "rgba(10,10,10,0.4)" }}
                    />
                    <p
                      className="mt-2 text-[10px] sm:text-[11px] uppercase"
                      style={{
                        letterSpacing: "0.22em",
                        fontFamily: "Inter, sans-serif",
                        color: "rgba(10,10,10,0.6)",
                      }}
                    >
                      Direktor
                    </p>
                  </div>
                </div>

                {/* Certificate ID */}
                <p
                  className="mt-8 text-[9px] sm:text-[10px] uppercase"
                  style={{
                    letterSpacing: "0.32em",
                    fontFamily: "'JetBrains Mono', ui-monospace, monospace",
                    color: "rgba(10,10,10,0.55)",
                  }}
                >
                  Sertifikat ID · {certId}
                </p>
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
