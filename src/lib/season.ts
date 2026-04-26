/**
 * Seasonal design system (Northern Hemisphere, meteorological calendar).
 * Detected purely from the device clock — no geo, no user input.
 *
 *   Dec / Jan / Feb → winter
 *   Mar / Apr / May → spring
 *   Jun / Jul / Aug → summer
 *   Sep / Oct / Nov → autumn
 */

export type Season = "winter" | "spring" | "summer" | "autumn";

export type ParticleKind = "snow" | "petal" | "sunray" | "leaf";

export interface SeasonTheme {
  id: Season;
  /** Short Uzbek label for the eyebrow chip */
  label: string;
  /** Latin name shown next to it */
  latin: string;
  /** A short poetic line used in the chip */
  whisper: string;
  /** Three HSL-ish CSS color stops used to paint the ambient wash */
  wash: { from: string; via: string; to: string };
  /** Color of the two oversized blurred orbs in the hero */
  orbs: { left: string; right: string };
  /** A quiet horizon layer that gives each season its own room tone */
  horizon: string;
  /** Fine-grain atmospheric texture for the season template */
  texture: string;
  /** Particle layer config */
  particles: {
    kind: ParticleKind;
    density: number; // count tuned for ~1440px viewport, scales down on mobile
    color: string;
    speed: number; // base falling/drift speed
  };
}

export const SEASON_THEMES: Record<Season, SeasonTheme> = {
  winter: {
    id: "winter",
    label: "Qish",
    latin: "Winter",
    whisper: "Tinch va aniq.",
    wash: {
      from: "hsl(199 95% 86% / 0.20)", // polar air
      via: "hsl(226 83% 82% / 0.11)", // glass-blue frost
      to: "hsl(210 40% 96% / 0)",
    },
    orbs: {
      left: "hsl(198 93% 80% / 0.34)",
      right: "hsl(230 91% 84% / 0.28)",
    },
    horizon: "linear-gradient(180deg, hsl(210 40% 98% / 0) 0%, hsl(199 95% 86% / 0.10) 58%, hsl(222 47% 11% / 0.02) 100%)",
    texture: "linear-gradient(115deg, hsl(210 40% 98% / 0.09) 0 1px, transparent 1px 34px)",
    particles: {
      kind: "snow",
      density: 82,
      color: "hsl(0 0% 100% / 0.86)",
      speed: 0.35,
    },
  },
  spring: {
    id: "spring",
    label: "Bahor",
    latin: "Spring",
    whisper: "Yangi boshlanishlar.",
    wash: {
      from: "hsl(329 86% 86% / 0.20)", // blossom
      via: "hsl(141 79% 85% / 0.12)", // new leaf
      to: "hsl(55 97% 88% / 0)",
    },
    orbs: {
      left: "hsl(327 87% 85% / 0.36)",
      right: "hsl(142 76% 80% / 0.30)",
    },
    horizon: "linear-gradient(180deg, hsl(55 97% 88% / 0) 0%, hsl(142 76% 80% / 0.08) 62%, hsl(327 87% 85% / 0.04) 100%)",
    texture: "radial-gradient(circle at 25% 35%, hsl(327 87% 85% / 0.16) 0 1.5px, transparent 2px 42px)",
    particles: {
      kind: "petal",
      density: 46,
      color: "hsl(335 85% 78% / 0.84)",
      speed: 0.45,
    },
  },
  summer: {
    id: "summer",
    label: "Yoz",
    latin: "Summer",
    whisper: "To'liq nur.",
    wash: {
      from: "hsl(35 98% 78% / 0.20)", // golden peach
      via: "hsl(52 98% 72% / 0.14)", // clean sun
      to: "hsl(199 95% 86% / 0)",
    },
    orbs: {
      left: "hsl(31 97% 72% / 0.38)",
      right: "hsl(50 98% 64% / 0.30)",
    },
    horizon: "linear-gradient(180deg, hsl(199 95% 86% / 0.02) 0%, hsl(50 98% 64% / 0.09) 50%, hsl(31 97% 72% / 0.05) 100%)",
    texture: "linear-gradient(100deg, transparent 0 46%, hsl(50 98% 64% / 0.12) 48% 49%, transparent 51% 100%)",
    particles: {
      kind: "sunray",
      density: 30,
      color: "hsl(50 98% 64% / 0.52)",
      speed: 0.18,
    },
  },
  autumn: {
    id: "autumn",
    label: "Kuz",
    latin: "Autumn",
    whisper: "Iliq va o'ychan.",
    wash: {
      from: "hsl(31 97% 72% / 0.22)", // amber window light
      via: "hsl(24 95% 58% / 0.12)", // burnt orange
      to: "hsl(28 73% 26% / 0)",
    },
    orbs: {
      left: "hsl(24 95% 58% / 0.36)",
      right: "hsl(35 92% 45% / 0.30)",
    },
    horizon: "linear-gradient(180deg, hsl(28 73% 26% / 0) 0%, hsl(35 92% 45% / 0.08) 54%, hsl(18 81% 30% / 0.06) 100%)",
    texture: "radial-gradient(ellipse at 50% 100%, hsl(35 92% 45% / 0.13) 0 2px, transparent 3px 46px)",
    particles: {
      kind: "leaf",
      density: 44,
      color: "hsl(20 91% 48% / 0.84)",
      speed: 0.5,
    },
  },
};

export function detectSeason(date: Date = new Date()): Season {
  const m = date.getMonth(); // 0–11
  if (m === 11 || m <= 1) return "winter";
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  return "autumn";
}

export function getSeasonTheme(date: Date = new Date()): SeasonTheme {
  return SEASON_THEMES[detectSeason(date)];
}

export function getSeasonThemeBySeason(season: Season): SeasonTheme {
  return SEASON_THEMES[season];
}
