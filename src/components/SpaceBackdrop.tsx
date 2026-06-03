import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * SpaceBackdrop — minimalist starfield.
 *
 * No gradients, no nebulas, no washes. Just quiet stars on the page's own
 * background. A handful of sizes, slow twinkle, the rare gentle drift —
 * the way a person would draw it, not a generator.
 *
 * Honors `prefers-reduced-motion` by drawing a single static frame.
 */
export interface SpaceBackdropProps {
  className?: string;
  intensity?: "lively" | "subtle";
}

interface Star {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  twinkleAmp: number;     // 0 = steady, ~0.5 = noticeable breathing
  twinkleSpeed: number;
  twinklePhase: number;
  vx: number;
  vy: number;
}

export function SpaceBackdrop({ className, intensity = "lively" }: SpaceBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let raf = 0;

    // Detect current theme by checking <html class="dark">.
    const isDark = () => document.documentElement.classList.contains("dark");

    const seed = () => {
      // Hand-tuned: roughly 1 star per 6,000 px². Sparse, never busy.
      // Subtle mode trims further.
      const base = (width * height) / 6000;
      const target = Math.min(180, Math.floor(intensity === "subtle" ? base * 0.6 : base));
      stars = Array.from({ length: target }, () => makeStar(width, height));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };
    resize();

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDark();
      // On light theme stars become near-black so they read against white.
      const color = dark ? "255,255,255" : "20,24,32";
      const alphaScale = dark ? 1 : 0.55;

      for (const s of stars) {
        if (!reduceMotion) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < -2) s.x = width + 2;
          if (s.x > width + 2) s.x = -2;
          if (s.y < -2) s.y = height + 2;
          if (s.y > height + 2) s.y = -2;
        }

        const twinkle = reduceMotion
          ? 1
          : 1 - s.twinkleAmp * (0.5 - 0.5 * Math.sin(t * s.twinkleSpeed + s.twinklePhase));
        const a = s.baseAlpha * twinkle * alphaScale;

        ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        // Faint glow only on the brightest few. Keeps the field clean.
        if (s.r > 1.4 && dark) {
          ctx.fillStyle = `rgba(${color},${(a * 0.18).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (reduceMotion) {
      drawFrame(0);
    } else {
      const tick = (now: number) => {
        drawFrame(now / 1000);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    // Re-render on theme toggle so stars switch color cleanly.
    const themeObserver = new MutationObserver(() => {
      if (reduceMotion) drawFrame(0);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObserver.disconnect();
    };
  }, [intensity]);

  return (
    <div
      aria-hidden
      data-ambient="space"
      className={cn(
        "pointer-events-none !fixed inset-0 -z-0 overflow-hidden",
        className,
      )}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

function makeStar(w: number, h: number): Star {
  // Distribution: lots of dim micro-stars, a handful of mid, a rare bright.
  const roll = Math.random();
  let r: number;
  let baseAlpha: number;
  let twinkleAmp: number;
  if (roll > 0.97) {
    // rare bright "anchor"
    r = 1.5 + Math.random() * 0.6;
    baseAlpha = 0.85;
    twinkleAmp = 0.25;
  } else if (roll > 0.82) {
    r = 1.0 + Math.random() * 0.4;
    baseAlpha = 0.65;
    twinkleAmp = 0.4;
  } else {
    r = 0.4 + Math.random() * 0.5;
    baseAlpha = 0.35 + Math.random() * 0.25;
    twinkleAmp = 0.55;
  }
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    r,
    baseAlpha,
    twinkleAmp,
    twinkleSpeed: 0.4 + Math.random() * 1.2,
    twinklePhase: Math.random() * Math.PI * 2,
    // very slow drift — a couple px per second at most
    vx: (Math.random() - 0.5) * 0.025,
    vy: (Math.random() - 0.5) * 0.025,
  };
}
