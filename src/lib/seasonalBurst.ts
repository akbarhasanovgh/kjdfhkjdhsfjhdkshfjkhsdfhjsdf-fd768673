/**
 * Imperative seasonal burst — fires a one-shot particle animation at a
 * screen position (or DOM element). Uses the current season's particle kind
 * via `getCurrentSeasonOverride()` so spring petals, autumn leaves, winter
 * snow, summer sunrays all share the same delight moment.
 *
 * Usage:
 *   triggerSeasonalBurst({ x, y, count: 6 });
 *   triggerSeasonalBurst({ from: btnRef.current, count: 4 });
 *   triggerSeasonalBurst({ from: ref, to: targetRef, count: 1, arc: true });
 *
 * Implementation details:
 *  - One full-screen <canvas> portal mounted lazily on first call.
 *  - All particles share one rAF loop. When the queue empties the loop stops.
 *  - Honors `prefers-reduced-motion` — silently no-ops.
 *  - `pointer-events: none` so it never blocks the UI.
 */

import {
  getSeasonThemeBySeason,
  type ParticleKind,
  type Season,
  type SeasonTheme,
} from "@/lib/season";

/* ────────────────────────────────────────────────────────────────
 * Reading the active season — duplicates the small bit of logic
 * from `useSeasonOverride` so this module stays framework-free
 * (callable from event handlers, mutations, anywhere).
 * ──────────────────────────────────────────────────────────────── */

const STORAGE_KEY = "edupath:season-override";
const VALID: Season[] = ["winter", "spring", "summer", "autumn"];

function detectSeasonFromDate(d: Date = new Date()): Season {
  const m = d.getMonth();
  if (m === 11 || m <= 1) return "winter";
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  return "autumn";
}

function getActiveSeason(): Season {
  if (typeof window === "undefined") return detectSeasonFromDate();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { season?: string };
      if (parsed?.season && VALID.includes(parsed.season as Season)) {
        return parsed.season as Season;
      }
    }
  } catch {
    /* ignore */
  }
  return detectSeasonFromDate();
}

/* ────────────────────────────────────────────────────────────────
 * Particle definitions — mirror SeasonalAtmosphere drawing.
 * ──────────────────────────────────────────────────────────────── */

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
  life: number; // 0 → 1, then dies
  ttl: number; // total ms
  born: number; // performance.now()
  kind: ParticleKind;
  color: string;
  // Optional arc target — if set, particle steers toward it instead of falling.
  arc?: { tx: number; ty: number };
}

function sizeFor(kind: ParticleKind): number {
  switch (kind) {
    case "snow":
      return 2 + Math.random() * 2.5;
    case "petal":
      return 6 + Math.random() * 5;
    case "leaf":
      return 8 + Math.random() * 6;
    case "sunray":
      return 30 + Math.random() * 50;
  }
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
  const lifeAlpha = 1 - Math.pow(p.life, 2.2); // soft fade-out
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = p.alpha * lifeAlpha;

  switch (p.kind) {
    case "snow": {
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "petal": {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = p.alpha * lifeAlpha * 0.45;
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath();
      ctx.ellipse(
        -p.size * 0.15,
        -p.size * 0.3,
        p.size * 0.18,
        p.size * 0.4,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      break;
    }
    case "leaf": {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.quadraticCurveTo(p.size * 0.7, -p.size * 0.2, p.size * 0.5, p.size * 0.7);
      ctx.quadraticCurveTo(0, p.size, -p.size * 0.5, p.size * 0.7);
      ctx.quadraticCurveTo(-p.size * 0.7, -p.size * 0.2, 0, -p.size);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = p.alpha * lifeAlpha * 0.55;
      ctx.strokeStyle = "rgba(120,53,15,0.7)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(0, p.size * 0.7);
      ctx.stroke();
      break;
    }
    case "sunray": {
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
      grad.addColorStop(0, p.color);
      grad.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

/* ────────────────────────────────────────────────────────────────
 * The shared canvas stage.
 * ──────────────────────────────────────────────────────────────── */

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let particles: Particle[] = [];
let raf = 0;
let lastT = 0;

function ensureCanvas() {
  if (typeof document === "undefined") return null;
  if (canvas) return canvas;

  canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999"; // above modals/popovers
  canvas.style.contain = "strict";
  document.body.appendChild(canvas);

  const sizeIt = () => {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    const c = canvas.getContext("2d");
    if (c) c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  sizeIt();
  window.addEventListener("resize", sizeIt);

  ctx = canvas.getContext("2d");
  return canvas;
}

function tick(now: number) {
  if (!canvas || !ctx) return;
  const dt = Math.min(48, now - (lastT || now));
  lastT = now;

  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life = (now - p.born) / p.ttl;
    if (p.life >= 1) {
      particles.splice(i, 1);
      continue;
    }

    // Motion
    p.phase += dt * 0.005;
    p.rotation += p.spin * dt;

    if (p.arc) {
      // Steer toward arc target with a slight curve, then fade as it lands.
      const dx = p.arc.tx - p.x;
      const dy = p.arc.ty - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Easing — accelerate then ease in.
      const speed = 0.0035 * dt * (1 + (1 - p.life) * 1.5);
      p.vx += (dx / dist) * speed;
      p.vy += (dy / dist) * speed;
      // Damping so it doesn't overshoot wildly.
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.x += p.vx * dt + Math.sin(p.phase * 1.4) * 0.4;
      p.y += p.vy * dt;
    } else {
      // Free burst — gravity + sway, gentler upward float for sunrays.
      const gravity = p.kind === "sunray" ? -0.012 : 0.018;
      p.vy += gravity * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt + Math.sin(p.phase) * p.drift * 0.5;
      p.y += p.vy * dt;
    }

    drawParticle(ctx, p);
  }

  if (particles.length > 0) {
    raf = requestAnimationFrame(tick);
  } else {
    raf = 0;
    lastT = 0;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

function startLoop() {
  if (raf) return;
  raf = requestAnimationFrame(tick);
}

/* ────────────────────────────────────────────────────────────────
 * Public API
 * ──────────────────────────────────────────────────────────────── */

export interface SeasonalBurstOptions {
  /** Source point (viewport coords). Provide either {x,y} or `from`. */
  x?: number;
  y?: number;
  /** Element to burst from — uses its center. */
  from?: Element | null;
  /** Optional arc target — particle(s) steer toward this point. */
  to?: Element | null;
  /** Number of particles (default 5). */
  count?: number;
  /** Override season (e.g. force "spring" petals). Default = current season. */
  season?: Season;
  /** Burst spread radius in initial velocity (default 0.4). */
  spread?: number;
  /** Particle TTL in ms (default 900). */
  ttl?: number;
}

/**
 * Fire a seasonal burst. Returns immediately; animation runs on a shared
 * canvas. Safe to call repeatedly.
 */
export function triggerSeasonalBurst(opts: SeasonalBurstOptions): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!ensureCanvas()) return;

  // Resolve origin
  let ox = opts.x ?? 0;
  let oy = opts.y ?? 0;
  if (opts.from) {
    const r = opts.from.getBoundingClientRect();
    ox = r.left + r.width / 2;
    oy = r.top + r.height / 2;
  }

  // Resolve arc target
  let arc: Particle["arc"] | undefined;
  if (opts.to) {
    const r = opts.to.getBoundingClientRect();
    arc = { tx: r.left + r.width / 2, ty: r.top + r.height / 2 };
  }

  const season = opts.season ?? getActiveSeason();
  const theme: SeasonTheme = getSeasonThemeBySeason(season);
  const kind = theme.particles.kind;
  const color = theme.particles.color;
  const count = Math.max(1, Math.min(40, opts.count ?? 5));
  const spread = opts.spread ?? 0.4;
  const ttl = opts.ttl ?? (arc ? 1100 : 900);
  const now = performance.now();

  for (let i = 0; i < count; i++) {
    const angle =
      arc != null
        ? // For arc'd particles, give a small initial fan toward the target
          Math.atan2(arc.ty - oy, arc.tx - ox) + (Math.random() - 0.5) * 0.4
        : // Free burst — radial-ish, biased upward
          -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * spread * 2;

    const v = arc ? 0.15 + Math.random() * 0.1 : 0.25 + Math.random() * 0.25;

    particles.push({
      x: ox + (Math.random() - 0.5) * 8,
      y: oy + (Math.random() - 0.5) * 8,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      size: sizeFor(kind),
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.005,
      drift: 0.3 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.85 + Math.random() * 0.15,
      life: 0,
      ttl,
      born: now,
      kind,
      color,
      arc,
    });
  }

  startLoop();
}

/**
 * Convenience: bounce a DOM element once with a soft spring scale pulse.
 * Used to "receive" arcing particles (e.g. sidebar Vocabulary icon).
 * Safe across React re-renders — uses Web Animations API directly.
 */
export function bounceElement(el: Element | null | undefined, delay = 0): void {
  if (!el) return;
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    (el as HTMLElement).animate(
      [
        { transform: "scale(1)", offset: 0 },
        { transform: "scale(1.18)", offset: 0.4 },
        { transform: "scale(0.96)", offset: 0.7 },
        { transform: "scale(1)", offset: 1 },
      ],
      {
        duration: 520,
        delay,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "none",
      },
    );
  } catch {
    /* ignore */
  }
}
