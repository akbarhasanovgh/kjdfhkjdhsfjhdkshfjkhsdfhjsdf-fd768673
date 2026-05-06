import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * SpaceBackdrop — quiet, Grok-inspired starfield ambient layer.
 *
 * Two layers, back → front:
 *   1. Deep gradient wash (theme-aware: stays subtle on light, deeper on dark)
 *   2. Canvas starfield with twinkling micro-stars + a few drifting brighter
 *      stars. Density scales with viewport. `pointer-events-none` and
 *      `aria-hidden` so it never distracts.
 *
 * Honors `prefers-reduced-motion` by rendering a static frame.
 */
export interface SpaceBackdropProps {
  className?: string;
  intensity?: "lively" | "subtle";
}

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;        // base alpha
  twinkleSpeed: number;
  twinklePhase: number;
  vx: number;       // very slow drift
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

    const seed = () => {
      // ~1 star per 2,500 px², capped — quiet, never noisy
      const target = Math.min(220, Math.floor((width * height) / 2500));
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
      for (const s of stars) {
        // gentle drift; wrap edges
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < -2) s.x = width + 2;
        if (s.x > width + 2) s.x = -2;
        if (s.y < -2) s.y = height + 2;
        if (s.y > height + 2) s.y = -2;

        const twinkle = 0.6 + 0.4 * Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        ctx.globalAlpha = s.a * twinkle;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        // tiny halo on the brightest stars
        if (s.r > 1.1) {
          ctx.globalAlpha = s.a * twinkle * 0.18;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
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

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      aria-hidden
      data-ambient="space"
      className={cn(
        "pointer-events-none !fixed inset-0 -z-0 overflow-hidden",
        intensity === "lively" ? "opacity-100" : "opacity-80",
        className,
      )}
    >
      {/* Layer 1 — quiet deep-space wash. Adapts to theme via mix-blend. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 60% at 50% 20%, hsl(230 60% 18% / 0.18), hsl(250 50% 10% / 0.10) 45%, transparent 75%)",
        }}
      />
      {/* Subtle nebula glow, only visible on dark surfaces */}
      <div
        className="absolute inset-0 dark:opacity-100 opacity-40"
        style={{
          background:
            "radial-gradient(circle at 18% 80%, hsl(265 80% 60% / 0.10), transparent 40%), radial-gradient(circle at 82% 18%, hsl(210 90% 60% / 0.10), transparent 42%)",
        }}
      />
      {/* Layer 2 — canvas starfield */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

function makeStar(w: number, h: number): Star {
  const r = Math.random();
  // mostly tiny, a few brighter
  const radius = r > 0.94 ? 1.3 + Math.random() * 0.9 : 0.4 + Math.random() * 0.7;
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    r: radius,
    a: 0.5 + Math.random() * 0.5,
    twinkleSpeed: 0.5 + Math.random() * 1.6,
    twinklePhase: Math.random() * Math.PI * 2,
    vx: (Math.random() - 0.5) * 0.04,
    vy: (Math.random() - 0.5) * 0.04,
  };
}
