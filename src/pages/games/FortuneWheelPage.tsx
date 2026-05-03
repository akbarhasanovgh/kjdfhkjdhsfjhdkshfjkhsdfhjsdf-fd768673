import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shuffle, ArrowDownUp, RotateCcw, Trash2, Trophy, X, Volume2, VolumeX } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useSEO } from "@/hooks/useSEO";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Vivid palette tuned for both light & dark — kept as raw hex on canvas only.
const PALETTE = [
  "#ef4444", "#3b82f6", "#10b981", "#f59e0b",
  "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16",
  "#f97316", "#6366f1", "#14b8a6", "#eab308",
];

const STORAGE_KEY = "fortune-wheel-entries-v1";
const DEFAULT_ENTRIES = ["Ali", "Bobur", "Charos", "Diyora", "Eldor", "Feruza", "Gulnoza", "Hasan"];

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export default function FortuneWheelPage() {
  useSEO({
    title: "Omad G'ildiragi — EduPath",
    description: "Tasodifiy tanlov uchun omad g'ildiragi. Ismlar yoki variantlarni kiriting va aylantiring.",
  });

  const [raw, setRaw] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return saved;
    } catch {}
    return DEFAULT_ENTRIES.join("\n");
  });
  const [rotation, setRotation] = useState(0); // degrees, accumulating
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [muted, setMuted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastTickIndexRef = useRef<number>(-1);

  const entries = useMemo(
    () => raw.split("\n").map((s) => s.trim()).filter(Boolean),
    [raw]
  );

  // Persist
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, raw); } catch {}
  }, [raw]);

  // ===== Drawing =====
  const draw = useCallback((rot: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssSize = canvas.clientWidth;
    if (canvas.width !== cssSize * dpr) {
      canvas.width = cssSize * dpr;
      canvas.height = cssSize * dpr;
    }
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 8 * dpr;

    ctx.clearRect(0, 0, size, size);

    if (entries.length === 0) {
      ctx.fillStyle = "#e5e7eb";
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6b7280";
      ctx.font = `${18 * dpr}px Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Variantlar kiriting", cx, cy);
      return;
    }

    const n = entries.length;
    const sliceAngle = (Math.PI * 2) / n;
    const rotRad = (rot * Math.PI) / 180;

    for (let i = 0; i < n; i++) {
      const start = rotRad + i * sliceAngle - Math.PI / 2;
      const end = start + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fill();

      // Slice separator
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.5 * dpr;
      ctx.stroke();

      // Label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + sliceAngle / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0f172a";
      const fontSize = Math.max(11, Math.min(22, 220 / Math.max(n, 6))) * dpr;
      ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
      const label = entries[i].length > 18 ? entries[i].slice(0, 17) + "…" : entries[i];
      ctx.fillText(label, radius - 14 * dpr, 0);
      ctx.restore();
    }

    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(15,23,42,0.15)";
    ctx.lineWidth = 4 * dpr;
    ctx.stroke();

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "rgba(15,23,42,0.18)";
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();
  }, [entries]);

  useEffect(() => {
    draw(rotation);
  }, [draw, rotation, entries]);

  useEffect(() => {
    const handle = () => draw(rotation);
    window.addEventListener("resize", handle);
    return () => window.removeEventListener("resize", handle);
  }, [draw, rotation]);

  // ===== Sound (tick + win) =====
  const ensureAudio = () => {
    if (muted) return null;
    if (!audioCtxRef.current) {
      try {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch { return null; }
    }
    return audioCtxRef.current;
  };

  const tick = () => {
    const ctx = ensureAudio();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 1100;
    o.type = "square";
    g.gain.setValueAtTime(0.05, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.05);
  };

  const fanfare = () => {
    const ctx = ensureAudio();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      o.type = "triangle";
      const start = ctx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(start);
      o.stop(start + 0.4);
    });
  };

  // ===== Spin =====
  const spin = useCallback(() => {
    if (spinning) return;
    if (entries.length < 2) {
      toast.error("Kamida 2 ta variant kerak");
      return;
    }
    setWinner(null);

    const n = entries.length;
    const sliceAngle = 360 / n;
    // Random target index, then translate to a clean rotation that lands its center under the pointer (right side, 0deg from canvas top, but pointer is at right = +90deg from top in CSS).
    // We draw slice i starting at (rot - 90) + i*slice. Pointer is fixed at the right of the wheel = angle 0 (right). So slice center under pointer when:
    //   (rot - 90) + (i + 0.5) * slice ≡ 0  (mod 360)
    //   rot ≡ 90 - (i + 0.5) * slice  (mod 360)
    const targetIndex = Math.floor(Math.random() * n);
    const targetRot = 90 - (targetIndex + 0.5) * sliceAngle;

    const currentMod = ((rotation % 360) + 360) % 360;
    const targetMod = ((targetRot % 360) + 360) % 360;
    let delta = targetMod - currentMod;
    if (delta < 0) delta += 360;
    const fullSpins = 6 + Math.floor(Math.random() * 3); // 6–8 full rotations
    const totalDelta = fullSpins * 360 + delta;

    const startRot = rotation;
    const endRot = rotation + totalDelta;
    const duration = 5200 + Math.random() * 800;
    const startTime = performance.now();
    lastTickIndexRef.current = -1;
    setSpinning(true);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = easeOutCubic(t);
      const current = startRot + (endRot - startRot) * eased;
      setRotation(current);

      // Tick sound when crossing a slice boundary under pointer
      const currentMod2 = ((current % 360) + 360) % 360;
      // Which slice is currently under the pointer?
      // pointer angle is 0 (right). slice i center angle in canvas coords = (current - 90) + (i+0.5)*slice. Reduce: we want i s.t. ((90 - current)/slice - 0.5) mod n is i.
      const idxFloat = ((90 - currentMod2) / sliceAngle - 0.5);
      const idx = ((Math.round(idxFloat) % n) + n) % n;
      if (idx !== lastTickIndexRef.current) {
        lastTickIndexRef.current = idx;
        tick();
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setSpinning(false);
        const win = entries[targetIndex];
        setWinner(win);
        setHistory((h) => [win, ...h].slice(0, 50));
        fanfare();
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [entries, rotation, spinning, muted]);

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  // Click on wheel to spin
  const handleWheelClick = () => spin();

  // Keyboard: Ctrl+Enter or Space
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        spin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spin]);

  const shuffle = () => {
    const arr = [...entries];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setRaw(arr.join("\n"));
  };

  const sort = () => {
    setRaw([...entries].sort((a, b) => a.localeCompare(b, "uz")).join("\n"));
  };

  const reset = () => {
    setRaw(DEFAULT_ENTRIES.join("\n"));
    setRotation(0);
    setWinner(null);
    setHistory([]);
  };

  const removeWinnerFromList = () => {
    if (!winner) return;
    setRaw(entries.filter((e) => e !== winner).join("\n"));
    setWinner(null);
  };

  return (
    <SidebarLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8"
        >
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] text-foreground">
            Omad{" "}
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              g'ildiragi
            </span>
          </h1>
          <p className="mt-2 text-[14.5px] text-muted-foreground">
            Variantlarni kiriting, g'ildirakka bosing yoki <kbd className="px-1.5 py-0.5 rounded bg-muted text-xs">Ctrl + Enter</kbd> bosing.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 lg:gap-8 items-start">
          {/* Wheel */}
          <div className="relative">
            <div className="relative w-full max-w-[560px] mx-auto aspect-square">
              {/* Pointer (right side) */}
              <div className="absolute top-1/2 -translate-y-1/2 right-[-6px] z-20 pointer-events-none">
                <div
                  className="w-0 h-0"
                  style={{
                    borderTop: "14px solid transparent",
                    borderBottom: "14px solid transparent",
                    borderRight: "22px solid hsl(var(--primary))",
                    filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.25))",
                  }}
                />
              </div>

              {/* Soft glow ring */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/10 via-transparent to-violet-500/10 blur-2xl pointer-events-none" />

              <button
                type="button"
                onClick={handleWheelClick}
                disabled={spinning}
                className={cn(
                  "relative w-full h-full rounded-full overflow-hidden",
                  "transition-transform duration-200",
                  !spinning && "hover:scale-[1.01] active:scale-[0.99] cursor-pointer",
                  spinning && "cursor-wait"
                )}
                aria-label="G'ildirakni aylantirish"
              >
                <canvas ref={canvasRef} className="w-full h-full block" />

                {/* Center label overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-[14%] h-[14%] rounded-full bg-background border border-border/60 shadow-[0_4px_18px_-4px_rgba(0,0,0,0.25)] flex items-center justify-center">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {spinning ? "..." : "Bos"}
                    </span>
                  </div>
                </div>
              </button>
            </div>

            {/* Action row */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Button onClick={spin} disabled={spinning || entries.length < 2} className="rounded-full px-6">
                {spinning ? "Aylanmoqda…" : "Aylantirish"}
              </Button>
              <Button variant="outline" onClick={shuffle} className="rounded-full">
                <Shuffle className="h-4 w-4 mr-1.5" /> Aralash
              </Button>
              <Button variant="outline" onClick={sort} className="rounded-full">
                <ArrowDownUp className="h-4 w-4 mr-1.5" /> Tartibla
              </Button>
              <Button variant="outline" onClick={() => setMuted((m) => !m)} className="rounded-full" title={muted ? "Ovozni yoqish" : "Ovozni o'chirish"}>
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" onClick={reset} className="rounded-full text-muted-foreground">
                <RotateCcw className="h-4 w-4 mr-1.5" /> Tiklash
              </Button>
            </div>
          </div>

          {/* Sidebar: entries + history */}
          <div className="space-y-4">
            <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-foreground">
                  Variantlar <span className="text-muted-foreground font-normal">({entries.length})</span>
                </h2>
              </div>
              <Textarea
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                placeholder="Har bir variantni yangi qatorda yozing"
                className="min-h-[260px] resize-none font-mono text-[13.5px] leading-relaxed rounded-2xl"
                spellCheck={false}
              />
              <p className="mt-2 text-[11.5px] text-muted-foreground">
                Har bir qator — alohida variant. Avtomatik saqlanadi.
              </p>
            </div>

            {history.length > 0 && (
              <div className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-4 sm:p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 text-primary" /> Natijalar
                  </h2>
                  <button
                    onClick={() => setHistory([])}
                    className="text-[11.5px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Tozalash
                  </button>
                </div>
                <ul className="space-y-1.5 max-h-[240px] overflow-y-auto">
                  {history.map((h, i) => (
                    <li
                      key={`${h}-${i}`}
                      className={cn(
                        "text-[13px] px-3 py-1.5 rounded-xl border border-border/50",
                        i === 0 ? "bg-primary/10 text-foreground font-medium" : "bg-background/60 text-muted-foreground"
                      )}
                    >
                      {i === 0 && <span className="mr-1.5">🏆</span>}
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Winner modal */}
      <AnimatePresence>
        {winner && !spinning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setWinner(null)}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="relative bg-card border border-border rounded-3xl p-8 sm:p-10 max-w-md w-full text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setWinner(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="text-5xl mb-3">🎉</div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">G'olib</p>
              <h3 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-foreground mb-6 break-words">
                {winner}
              </h3>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button onClick={() => setWinner(null)} className="rounded-full">
                  Yopish
                </Button>
                <Button onClick={removeWinnerFromList} variant="outline" className="rounded-full">
                  Ro'yxatdan olib tashlash
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </SidebarLayout>
  );
}
