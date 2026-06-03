import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * AmbientScenes — additional cinematic, non-distracting ambient backdrops.
 *
 * All scenes share the same contract as SpaceBackdrop / BlackHoleBackdrop:
 *  - pointer-events-none, fixed, -z-0
 *  - honors prefers-reduced-motion
 *  - responds to light/dark theme via <html class="dark">
 *  - capped DPR to keep paint cost low
 *
 * Scenes:
 *   <AuroraBackdrop />   — Northern lights ribbons drifting across the top
 *   <NebulaBackdrop />   — Soft breathing color clouds (cyan + magenta)
 *   <SunsetBackdrop />   — Warm horizon wash, gentle vertical pulse
 *   <MeshBackdrop />     — Animated blurred gradient blobs (no canvas)
 *   <OceanBackdrop />    — Slow horizontal wave bands, deep teal
 */

interface SceneProps {
  className?: string;
  intensity?: "lively" | "subtle";
}

function useCanvas(
  draw: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, dark: boolean) => void,
  init?: (w: number, h: number) => void,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0;
    const isDark = () => document.documentElement.classList.contains("dark");
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      w = parent.clientWidth;
      h = parent.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      init?.(w, h);
    };
    resize();
    const frame = (t: number) => {
      draw(ctx, t / 1000, w, h, isDark());
      raf = requestAnimationFrame(frame);
    };
    if (reduceMotion) draw(ctx, 0, w, h, isDark());
    else raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    const tm = new MutationObserver(() => {
      if (reduceMotion) draw(ctx, 0, w, h, isDark());
    });
    tm.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      tm.disconnect();
    };
  }, [draw, init]);
  return canvasRef;
}

function Wrapper({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden
      data-ambient={name}
      className={cn(
        "pointer-events-none !fixed inset-0 -z-0 overflow-hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}

/* ───────────────────────── AURORA ───────────────────────── */
export function AuroraBackdrop({ className, intensity = "lively" }: SceneProps) {
  const ref = useCanvas((ctx, t, w, h, dark) => {
    ctx.clearRect(0, 0, w, h);
    const alphaBase = dark ? (intensity === "subtle" ? 0.5 : 0.75) : (intensity === "subtle" ? 0.18 : 0.28);
    const ribbons = [
      { hue: 155, y: h * 0.25, amp: h * 0.08, freq: 0.0018, speed: 0.18, thick: h * 0.18 },
      { hue: 195, y: h * 0.32, amp: h * 0.1, freq: 0.0014, speed: 0.12, thick: h * 0.22 },
      { hue: 280, y: h * 0.4, amp: h * 0.07, freq: 0.0022, speed: 0.22, thick: h * 0.16 },
    ];
    for (const r of ribbons) {
      const grad = ctx.createLinearGradient(0, r.y - r.thick, 0, r.y + r.thick);
      grad.addColorStop(0, `hsla(${r.hue},90%,60%,0)`);
      grad.addColorStop(0.5, `hsla(${r.hue},85%,60%,${alphaBase})`);
      grad.addColorStop(1, `hsla(${r.hue + 30},90%,55%,0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const step = 12;
      for (let x = 0; x <= w; x += step) {
        const y = r.y + Math.sin(x * r.freq + t * r.speed) * r.amp +
          Math.sin(x * r.freq * 2.3 + t * r.speed * 1.6) * r.amp * 0.4;
        ctx.lineTo(x, y);
      }
      for (let x = w; x >= 0; x -= step) {
        const y = r.y + r.thick + Math.sin(x * r.freq + t * r.speed + 1.2) * r.amp * 0.6;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
  });
  return (
    <Wrapper name="aurora" className={className}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </Wrapper>
  );
}

/* ───────────────────────── NEBULA ───────────────────────── */
export function NebulaBackdrop({ className, intensity = "lively" }: SceneProps) {
  const blobs = useRef<{ x: number; y: number; r: number; hue: number; phase: number; speed: number }[]>([]);
  const ref = useCanvas(
    (ctx, t, w, h, dark) => {
      ctx.clearRect(0, 0, w, h);
      const aBase = dark ? (intensity === "subtle" ? 0.35 : 0.55) : (intensity === "subtle" ? 0.12 : 0.2);
      for (const b of blobs.current) {
        const breath = 0.85 + 0.15 * Math.sin(t * b.speed + b.phase);
        const r = b.r * breath;
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
        g.addColorStop(0, `hsla(${b.hue},90%,65%,${aBase})`);
        g.addColorStop(0.6, `hsla(${b.hue + 20},80%,50%,${aBase * 0.35})`);
        g.addColorStop(1, `hsla(${b.hue},80%,40%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Star dust
      ctx.fillStyle = dark ? "rgba(255,255,255,0.5)" : "rgba(30,30,50,0.25)";
      for (let i = 0; i < 80; i++) {
        const x = (i * 173) % w;
        const y = (i * 271 + Math.sin(t * 0.5 + i) * 4) % h;
        ctx.fillRect(x, y, 1, 1);
      }
    },
    (w, h) => {
      const palette = [285, 200, 320, 230, 180];
      blobs.current = Array.from({ length: 6 }, (_, i) => ({
        x: w * (0.15 + 0.7 * Math.random()),
        y: h * (0.15 + 0.7 * Math.random()),
        r: Math.min(w, h) * (0.25 + Math.random() * 0.25),
        hue: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2,
        speed: 0.15 + Math.random() * 0.2,
      }));
    },
  );
  return (
    <Wrapper name="nebula" className={className}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </Wrapper>
  );
}

/* ───────────────────────── SUNSET ───────────────────────── */
export function SunsetBackdrop({ className, intensity = "lively" }: SceneProps) {
  const ref = useCanvas((ctx, t, w, h, dark) => {
    ctx.clearRect(0, 0, w, h);
    const aBase = dark ? (intensity === "subtle" ? 0.55 : 0.8) : (intensity === "subtle" ? 0.18 : 0.32);
    const horizon = h * (0.55 + 0.02 * Math.sin(t * 0.2));
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, `hsla(245,55%,${dark ? 18 : 75}%,${aBase * 0.5})`);
    sky.addColorStop(0.5, `hsla(20,80%,${dark ? 35 : 78}%,${aBase * 0.7})`);
    sky.addColorStop(1, `hsla(15,95%,${dark ? 55 : 70}%,${aBase})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);
    // Sun disc
    const sx = w * (0.5 + 0.12 * Math.sin(t * 0.07));
    const sy = horizon - h * 0.08;
    const sunR = Math.min(w, h) * 0.14;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sunR * 2.2);
    sg.addColorStop(0, `hsla(40,100%,75%,${aBase * 1.1})`);
    sg.addColorStop(0.35, `hsla(20,100%,60%,${aBase * 0.7})`);
    sg.addColorStop(1, `hsla(10,90%,40%,0)`);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sunR * 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Ground wash
    const ground = ctx.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, `hsla(10,60%,${dark ? 20 : 55}%,${aBase * 0.7})`);
    ground.addColorStop(1, `hsla(260,40%,${dark ? 8 : 50}%,${aBase})`);
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizon, w, h - horizon);
  });
  return (
    <Wrapper name="sunset" className={className}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </Wrapper>
  );
}

/* ───────────────────────── MESH (pure CSS, GPU-cheap) ───────────────────────── */
export function MeshBackdrop({ className }: SceneProps) {
  return (
    <Wrapper name="mesh" className={className}>
      <div className="absolute inset-0 opacity-70 dark:opacity-90">
        <div className="absolute -top-1/4 -left-1/4 h-[70vmax] w-[70vmax] rounded-full blur-3xl animate-mesh-a"
          style={{ background: "radial-gradient(circle, hsl(222 90% 60% / 0.35), transparent 60%)" }} />
        <div className="absolute -bottom-1/4 -right-1/4 h-[70vmax] w-[70vmax] rounded-full blur-3xl animate-mesh-b"
          style={{ background: "radial-gradient(circle, hsl(330 85% 60% / 0.3), transparent 60%)" }} />
        <div className="absolute top-1/4 right-1/4 h-[50vmax] w-[50vmax] rounded-full blur-3xl animate-mesh-c"
          style={{ background: "radial-gradient(circle, hsl(160 80% 55% / 0.25), transparent 60%)" }} />
      </div>
    </Wrapper>
  );
}

/* ───────────────────────── OCEAN ───────────────────────── */
export function OceanBackdrop({ className, intensity = "lively" }: SceneProps) {
  const ref = useCanvas((ctx, t, w, h, dark) => {
    ctx.clearRect(0, 0, w, h);
    const aBase = dark ? (intensity === "subtle" ? 0.5 : 0.75) : (intensity === "subtle" ? 0.15 : 0.25);
    // Deep water wash
    const wash = ctx.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, `hsla(200,70%,${dark ? 8 : 92}%,${aBase * 0.7})`);
    wash.addColorStop(1, `hsla(220,80%,${dark ? 18 : 78}%,${aBase})`);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    // Wave bands
    const bands = 7;
    for (let i = 0; i < bands; i++) {
      const y = h * (0.2 + (i / bands) * 0.75);
      const amp = 10 + i * 4;
      const speed = 0.25 + i * 0.05;
      const hue = 195 + i * 4;
      ctx.strokeStyle = `hsla(${hue},80%,${dark ? 65 : 35}%,${aBase * (1 - i / bands) * 0.9})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const yy = y + Math.sin(x * 0.012 + t * speed + i) * amp +
          Math.sin(x * 0.04 + t * speed * 1.5) * amp * 0.25;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  });
  return (
    <Wrapper name="ocean" className={className}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </Wrapper>
  );
}
