import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * BlackHoleBackdrop — Interstellar / Gargantua inspired.
 *
 * A single colossal event horizon centered low-right, with a near edge-on
 * accretion disc and the famous Einstein ring crown — bright lensed light
 * curving up and over the top of the sphere. Sparse warm starfield behind.
 *
 * The disc is rendered in two passes (back-half tilted into a halo arc,
 * front-half a flat warm bar) to fake gravitational lensing in 2D canvas.
 * Slow rotation, generous bloom, deep blacks. Honors prefers-reduced-motion.
 */
export interface BlackHoleBackdropProps {
  className?: string;
  intensity?: "lively" | "subtle";
}

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  twinkle: number;
  phase: number;
  hue: number;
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
    let stars: Star[] = [];
    let raf = 0;

    const seed = () => {
      const density = intensity === "subtle" ? 12000 : 8500;
      const count = Math.min(220, Math.floor((width * height) / density));
      stars = Array.from({ length: count }, () => {
        const r = Math.random() < 0.94 ? 0.35 + Math.random() * 0.6 : 1 + Math.random() * 0.8;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r,
          a: 0.2 + Math.random() * 0.55,
          twinkle: 0.3 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          // mostly white, occasional warm/cool tint
          hue:
            Math.random() < 0.85
              ? -1
              : Math.random() < 0.5
                ? 35 + Math.random() * 20
                : 210 + Math.random() * 30,
        };
      });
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

    const drawGargantua = (t: number, dark: boolean) => {
      // Place hole slightly off-center for cinematic framing.
      const minDim = Math.min(width, height);
      const cx = width * 0.62;
      const cy = height * 0.5;
      const R = minDim * 0.18; // event horizon radius
      const discOuter = R * 2.6;
      const discInner = R * 1.05;

      const baseAlpha = dark ? 1 : 0.55;
      const HUE = 32; // warm amber

      // ────────────────────────────────
      // 1. Faint outer bloom around the whole composition
      // ────────────────────────────────
      const bloom = ctx.createRadialGradient(cx, cy, R * 0.5, cx, cy, discOuter * 1.8);
      bloom.addColorStop(0, `hsla(${HUE},90%,55%,${0.18 * baseAlpha})`);
      bloom.addColorStop(0.6, `hsla(${HUE - 5},80%,40%,${0.06 * baseAlpha})`);
      bloom.addColorStop(1, `hsla(${HUE},80%,30%,0)`);
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, width, height);

      // ────────────────────────────────
      // 2. Back-half of disc, lensed UP and OVER the hole as a halo arc.
      //    We rotate slowly so the brightness peaks travel along the arc.
      // ────────────────────────────────
      const spin = reduceMotion ? 0 : t * 0.18;

      // Halo crown (above sphere): semi-ring slightly larger than R
      const haloR = R * 1.18;
      const haloThickness = R * 0.18;
      ctx.save();
      ctx.translate(cx, cy);
      // Top arc
      const gradTop = ctx.createLinearGradient(-haloR, -haloR, haloR, -haloR);
      const hot = `hsla(${HUE + 10},100%,82%,${0.95 * baseAlpha})`;
      const warm = `hsla(${HUE},100%,62%,${0.85 * baseAlpha})`;
      const dim = `hsla(${HUE - 8},85%,40%,${0.35 * baseAlpha})`;
      // animated highlight position
      const hl = (Math.sin(spin) + 1) / 2;
      gradTop.addColorStop(Math.max(0, hl - 0.25), dim);
      gradTop.addColorStop(hl, hot);
      gradTop.addColorStop(Math.min(1, hl + 0.25), warm);
      ctx.strokeStyle = gradTop;
      ctx.lineWidth = haloThickness;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0, haloR, Math.PI + 0.05, Math.PI * 2 - 0.05);
      ctx.stroke();
      // Soft secondary glow on top arc
      ctx.strokeStyle = `hsla(${HUE + 15},100%,75%,${0.25 * baseAlpha})`;
      ctx.lineWidth = haloThickness * 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, Math.PI + 0.05, Math.PI * 2 - 0.05);
      ctx.stroke();

      // Bottom arc (the back of the disc lensed under)
      const gradBot = ctx.createLinearGradient(-haloR, haloR, haloR, haloR);
      const hl2 = (Math.sin(spin + Math.PI) + 1) / 2;
      gradBot.addColorStop(Math.max(0, hl2 - 0.25), dim);
      gradBot.addColorStop(hl2, warm);
      gradBot.addColorStop(Math.min(1, hl2 + 0.25), hot);
      ctx.strokeStyle = gradBot;
      ctx.lineWidth = haloThickness * 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, haloR * 1.02, 0.05, Math.PI - 0.05);
      ctx.stroke();
      ctx.restore();

      // ────────────────────────────────
      // 3. Edge-on accretion disc as flat horizontal band passing through
      //    center (very thin vertical extent — near edge-on viewing angle).
      // ────────────────────────────────
      ctx.save();
      ctx.translate(cx, cy);
      // Slight tilt
      ctx.rotate(-0.08);
      // Disc band (left side)
      const discGradL = ctx.createLinearGradient(-discOuter, 0, -discInner, 0);
      discGradL.addColorStop(0, `hsla(${HUE - 5},80%,30%,0)`);
      discGradL.addColorStop(0.5, `hsla(${HUE},95%,55%,${0.7 * baseAlpha})`);
      discGradL.addColorStop(1, `hsla(${HUE + 12},100%,78%,${0.95 * baseAlpha})`);
      ctx.fillStyle = discGradL;
      ctx.beginPath();
      // Thin ellipse-like band
      ctx.ellipse(-((discOuter + discInner) / 2), 0, (discOuter - discInner) / 2, R * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      // Disc band (right side, brighter — Doppler beaming approximation)
      const discGradR = ctx.createLinearGradient(discInner, 0, discOuter, 0);
      discGradR.addColorStop(0, `hsla(${HUE + 12},100%,85%,${baseAlpha})`);
      discGradR.addColorStop(0.5, `hsla(${HUE},95%,58%,${0.75 * baseAlpha})`);
      discGradR.addColorStop(1, `hsla(${HUE - 5},80%,30%,0)`);
      ctx.fillStyle = discGradR;
      ctx.beginPath();
      ctx.ellipse(((discOuter + discInner) / 2), 0, (discOuter - discInner) / 2, R * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ────────────────────────────────
      // 4. Event horizon — perfectly black sphere occluding the disc center
      // ────────────────────────────────
      ctx.save();
      ctx.translate(cx, cy);
      // Soft dark wash around horizon (gravitational shadow doubles the radius)
      const shadow = ctx.createRadialGradient(0, 0, R, 0, 0, R * 1.55);
      shadow.addColorStop(0, dark ? "rgba(0,0,0,1)" : "rgba(6,8,14,1)");
      shadow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.55, 0, Math.PI * 2);
      ctx.fill();
      // Pure horizon
      ctx.fillStyle = dark ? "#000" : "#06080e";
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fill();

      // Subtle photon ring rim
      ctx.strokeStyle = `hsla(${HUE + 18},100%,80%,${0.5 * baseAlpha})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.005, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawFrame = (t: number) => {
      const dark = isDark();
      ctx.clearRect(0, 0, width, height);

      // Cosmic wash background — only in dark mode for depth
      if (dark) {
        const bg = ctx.createRadialGradient(
          width * 0.62, height * 0.5, 0,
          width * 0.62, height * 0.5, Math.max(width, height),
        );
        bg.addColorStop(0, "rgba(20,14,28,0.7)");
        bg.addColorStop(0.5, "rgba(8,6,16,0.5)");
        bg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);
      }

      // Stars
      const baseStarA = dark ? 1 : 0.4;
      for (const s of stars) {
        const tw = reduceMotion ? 1 : 1 - s.twinkle * (0.5 - 0.5 * Math.sin(t * 1.1 + s.phase));
        if (s.hue < 0) {
          ctx.fillStyle = dark
            ? `rgba(255,255,255,${(s.a * tw * baseStarA).toFixed(3)})`
            : `rgba(30,30,40,${(s.a * tw * baseStarA).toFixed(3)})`;
        } else {
          ctx.fillStyle = `hsla(${s.hue},90%,${dark ? 75 : 35}%,${(s.a * tw * baseStarA).toFixed(3)})`;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      drawGargantua(t, dark);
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
