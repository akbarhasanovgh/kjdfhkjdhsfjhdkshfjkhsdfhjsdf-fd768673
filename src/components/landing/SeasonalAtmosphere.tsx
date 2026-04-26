import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { type SeasonTheme } from "@/lib/season";
import { useSeasonOverride } from "@/hooks/useSeasonOverride";
import { cn } from "@/lib/utils";

/**
 * Full-bleed cinematic background for the landing hero.
 * Three quiet layers, in z-order back → front:
 *   1. Soft seasonal gradient wash (CSS)
 *   2. Two oversized blurred orbs that breathe (Framer Motion)
 *   3. Canvas particle field tuned per season (snow / petals / sun rays / leaves)
 *
 * The whole thing is `pointer-events-none` and `aria-hidden` —
 * it never gets in the way of content or assistive tech.
 */
export interface SeasonalAtmosphereProps {
  className?: string;
  /**
   * `subtle` — quiet ambient layer for in-app surfaces (e.g. /home).
   *   ~40% particle density, dimmer orbs, gentler wash.
   * `cinematic` — full landing-page treatment.
   */
  intensity?: "subtle" | "cinematic";
}

export function SeasonalAtmosphere({
  className,
  intensity = "cinematic",
}: SeasonalAtmosphereProps) {
  const { theme } = useSeasonOverride();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const subtle = intensity === "subtle";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return; // honor accessibility — leave canvas blank

    let raf = 0;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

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
    };
    resize();

    // Scale particle count to viewport so phones aren't melted.
    // Subtle mode runs at ~40% density so it never pulls focus.
    const densityScale = Math.min(1, width / 1440) * (subtle ? 0.4 : 1);
    const count = Math.max(6, Math.floor(theme.particles.density * densityScale));

    const particles = Array.from({ length: count }, () => spawn(theme, width, height, true));

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        step(p, theme);
        if (p.y - p.size > height || p.x < -40 || p.x > width + 40) {
          Object.assign(p, spawn(theme, width, height, false));
        }
        draw(ctx, p, theme, subtle);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [theme, subtle]);

  return (
    <div
      aria-hidden
      data-season-atmosphere={theme.id}
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{ opacity: subtle ? 0.55 : 1 }}
    >
      {/* Layer 1 — gradient wash */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 80% 60% at 50% 30%, ${theme.wash.from}, ${theme.wash.via} 45%, ${theme.wash.to} 75%), ${theme.horizon}`,
        }}
      />

      <div
        className="absolute inset-0 mix-blend-screen"
        style={{ backgroundImage: theme.texture, opacity: subtle ? 0.22 : 0.34 }}
      />

      {/* Layer 2 — breathing orbs (skipped in subtle mode for less distraction) */}
      {!subtle && (
        <>
          <motion.div
            initial={{ opacity: 0.6, scale: 0.95 }}
            animate={{ opacity: [0.55, 0.8, 0.55], scale: [0.95, 1.05, 0.95] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-24 -left-24 h-[520px] w-[520px] rounded-full blur-3xl"
            style={{ background: theme.orbs.left }}
          />
          <motion.div
            initial={{ opacity: 0.5, scale: 1 }}
            animate={{ opacity: [0.5, 0.75, 0.5], scale: [1, 1.08, 1] }}
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute -top-16 -right-32 h-[460px] w-[460px] rounded-full blur-3xl"
            style={{ background: theme.orbs.right }}
          />
        </>
      )}

      {/* Layer 3 — particle field */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Particle system — tuned, restrained, never noisy.
   ───────────────────────────────────────────────────────────── */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  drift: number;
  phase: number;
  alpha: number;
}

function spawn(theme: SeasonTheme, w: number, h: number, initial: boolean): Particle {
  const speed = theme.particles.speed;
  return {
    x: Math.random() * w,
    y: initial ? Math.random() * h : -20 - Math.random() * 60,
    vx: (Math.random() - 0.5) * 0.3,
    vy: speed * (0.6 + Math.random() * 0.9),
    size: sizeFor(theme.particles.kind),
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.02,
    drift: 0.3 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.5 + Math.random() * 0.5,
  };
}

function sizeFor(kind: SeasonTheme["particles"]["kind"]): number {
  switch (kind) {
    case "snow":
      return 1.2 + Math.random() * 2.2;
    case "petal":
      return 5 + Math.random() * 5;
    case "leaf":
      return 7 + Math.random() * 7;
    case "sunray":
      return 60 + Math.random() * 120;
  }
}

function step(p: Particle, theme: SeasonTheme) {
  p.phase += 0.01;
  p.rotation += p.spin;
  // Lateral sway gives the falling motion soul
  p.x += p.vx + Math.sin(p.phase) * p.drift * 0.4;
  p.y += p.vy;
  // Sun rays drift upward and very slowly
  if (theme.particles.kind === "sunray") {
    p.y -= p.vy * 1.6; // override: float up
  }
}

function draw(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  theme: SeasonTheme,
  subtle = false,
) {
  const color = theme.particles.color;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = p.alpha * (subtle ? 0.65 : 1);

  switch (theme.particles.kind) {
    case "snow": {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "petal": {
      // Soft elliptical cherry-blossom petal
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
      // tiny inner highlight
      ctx.globalAlpha = p.alpha * 0.4;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.ellipse(-p.size * 0.15, -p.size * 0.25, p.size * 0.18, p.size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "leaf": {
      // Simple maple-ish silhouette: rounded diamond with vein
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.quadraticCurveTo(p.size * 0.7, -p.size * 0.2, p.size * 0.5, p.size * 0.7);
      ctx.quadraticCurveTo(0, p.size, -p.size * 0.5, p.size * 0.7);
      ctx.quadraticCurveTo(-p.size * 0.7, -p.size * 0.2, 0, -p.size);
      ctx.closePath();
      ctx.fill();
      // Vein
      ctx.globalAlpha = p.alpha * 0.6;
      ctx.strokeStyle = "rgba(120,53,15,0.7)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(0, p.size * 0.7);
      ctx.stroke();
      break;
    }
    case "sunray": {
      // Long, soft, low-opacity beam
      const grad = ctx.createLinearGradient(0, -p.size / 2, 0, p.size / 2);
      grad.addColorStop(0, "rgba(253,224,71,0)");
      grad.addColorStop(0.5, color);
      grad.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(-1, -p.size / 2, 2, p.size);
      break;
    }
  }
  ctx.restore();
}
