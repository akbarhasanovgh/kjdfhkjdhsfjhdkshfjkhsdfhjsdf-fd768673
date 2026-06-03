import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * BlackHoleBackdrop — cinematic ambient layer with 2-3 slowly rotating
 * black holes (event horizon + warm accretion disc + faint star field).
 *
 * Designed to look great without distracting: very slow rotation, low
 * contrast in light mode, deep blacks in dark mode. Honors
 * `prefers-reduced-motion` by drawing a single static frame.
 */
export interface BlackHoleBackdropProps {
  className?: string;
  intensity?: "lively" | "subtle";
}

interface Hole {
  cx: number;        // 0..1 of width
  cy: number;        // 0..1 of height
  radius: number;    // event horizon px
  discScale: number; // accretion disc radius multiplier
  tilt: number;      // disc tilt radians
  spin: number;      // rad/sec
  phase: number;
  hue: number;       // disc hue (orange/blue/violet)
}

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  twinkle: number;
  phase: number;
}

export function BlackHoleBackdrop({ className, intensity = "lively" }: BlackHoleBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const isDark = () => document.documentElement.classList.contains("dark");

    let width = 0;
    let height = 0;
    let holes: Hole[] = [];
    let stars: Star[] = [];
    let raf = 0;

    const seed = () => {
      const minDim = Math.min(width, height);
      // 2 large holes on bigger screens, 1 on small.
      const count = width < 720 ? 1 : 2;
      const presets: Hole[] = [
        {
          cx: 0.22, cy: 0.28,
          radius: minDim * 0.11,
          discScale: 2.6,
          tilt: -0.5,
          spin: 0.05,
          phase: 0,
          hue: 28, // warm orange
        },
        {
          cx: 0.82, cy: 0.74,
          radius: minDim * 0.14,
          discScale: 2.3,
          tilt: 0.7,
          spin: -0.035,
          phase: 1.5,
          hue: 220, // deep blue
        },
      ];
      holes = presets.slice(0, count);

      const starCount = Math.min(140, Math.floor((width * height) / 9000) * (intensity === "subtle" ? 0.6 : 1));
      stars = Array.from({ length: Math.floor(starCount) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() < 0.92 ? 0.4 + Math.random() * 0.5 : 1 + Math.random() * 0.6,
        a: 0.25 + Math.random() * 0.5,
        twinkle: 0.3 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      }));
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

    const drawDisc = (h: Hole, t: number, dark: boolean) => {
      const x = h.cx * width;
      const y = h.cy * height;
      const angle = h.phase + t * h.spin;
      const outer = h.radius * h.discScale;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(1, Math.cos(h.tilt)); // tilt = squash vertical

      // Outer soft glow halo
      const halo = ctx.createRadialGradient(0, 0, h.radius * 0.9, 0, 0, outer * 1.15);
      const haloAlpha = dark ? 0.55 : 0.22;
      halo.addColorStop(0, `hsla(${h.hue},85%,55%,${haloAlpha})`);
      halo.addColorStop(0.5, `hsla(${h.hue + 20},80%,45%,${haloAlpha * 0.4})`);
      halo.addColorStop(1, `hsla(${h.hue},80%,30%,0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, outer * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Bright accretion ring
      const ring = ctx.createRadialGradient(0, 0, h.radius * 0.96, 0, 0, outer);
      const ringAlpha = dark ? 0.9 : 0.4;
      ring.addColorStop(0, `hsla(${h.hue},100%,75%,${ringAlpha})`);
      ring.addColorStop(0.15, `hsla(${h.hue + 10},95%,60%,${ringAlpha * 0.85})`);
      ring.addColorStop(0.55, `hsla(${h.hue - 10},80%,40%,${ringAlpha * 0.35})`);
      ring.addColorStop(1, `hsla(${h.hue},70%,25%,0)`);
      ctx.fillStyle = ring;
      ctx.beginPath();
      ctx.arc(0, 0, outer, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Photon ring — thin bright circle around horizon (not squashed)
      ctx.save();
      ctx.translate(x, y);
      const photon = ctx.createRadialGradient(0, 0, h.radius * 0.98, 0, 0, h.radius * 1.12);
      photon.addColorStop(0, `hsla(${h.hue + 15},100%,80%,${dark ? 0.9 : 0.5})`);
      photon.addColorStop(1, `hsla(${h.hue},100%,60%,0)`);
      ctx.fillStyle = photon;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius * 1.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Event horizon — pure black disk on top, with subtle gravitational
      // lensing rim. In light mode use very dark slate so it reads on white.
      ctx.save();
      ctx.translate(x, y);
      const horizon = ctx.createRadialGradient(0, 0, 0, 0, 0, h.radius);
      const coreColor = dark ? "0,0,0" : "8,10,18";
      horizon.addColorStop(0, `rgba(${coreColor},1)`);
      horizon.addColorStop(0.85, `rgba(${coreColor},0.98)`);
      horizon.addColorStop(1, `rgba(${coreColor},0.0)`);
      ctx.fillStyle = horizon;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawFrame = (t: number) => {
      const dark = isDark();
      // Soft cosmic wash background (very subtle so it doesn't dominate)
      ctx.clearRect(0, 0, width, height);
      if (dark) {
        const bg = ctx.createRadialGradient(
          width * 0.5, height * 0.5, 0,
          width * 0.5, height * 0.5, Math.max(width, height) * 0.8,
        );
        bg.addColorStop(0, "rgba(18,12,28,0.6)");
        bg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);
      }

      // Stars
      const starColor = dark ? "255,255,255" : "30,30,40";
      const starScale = dark ? 1 : 0.5;
      for (const s of stars) {
        const tw = reduceMotion
          ? 1
          : 1 - s.twinkle * (0.5 - 0.5 * Math.sin(t * 1.2 + s.phase));
        ctx.fillStyle = `rgba(${starColor},${(s.a * tw * starScale).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Holes
      for (const h of holes) drawDisc(h, t, dark);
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

    const themeObserver = new MutationObserver(() => {
      if (reduceMotion) drawFrame(0);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObserver.disconnect();
    };
  }, [intensity]);

  return (
    <div
      aria-hidden
      data-ambient="blackhole"
      className={cn(
        "pointer-events-none !fixed inset-0 -z-0 overflow-hidden",
        className,
      )}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
