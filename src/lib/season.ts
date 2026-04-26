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
      from: "rgba(186, 230, 253, 0.18)", // ice sky
      via: "rgba(165, 180, 252, 0.10)", // frost violet
      to: "rgba(241, 245, 249, 0.0)",
    },
    orbs: {
      left: "rgba(186, 230, 253, 0.35)",
      right: "rgba(199, 210, 254, 0.30)",
    },
    particles: {
      kind: "snow",
      density: 70,
      color: "rgba(255, 255, 255, 0.85)",
      speed: 0.35,
    },
  },
  spring: {
    id: "spring",
    label: "Bahor",
    latin: "Spring",
    whisper: "Yangi boshlanishlar.",
    wash: {
      from: "rgba(252, 207, 232, 0.22)", // cherry blossom
      via: "rgba(187, 247, 208, 0.12)", // fresh green
      to: "rgba(254, 249, 195, 0.0)",
    },
    orbs: {
      left: "rgba(251, 207, 232, 0.40)",
      right: "rgba(187, 247, 208, 0.32)",
    },
    particles: {
      kind: "petal",
      density: 40,
      color: "rgba(251, 182, 206, 0.85)",
      speed: 0.45,
    },
  },
  summer: {
    id: "summer",
    label: "Yoz",
    latin: "Summer",
    whisper: "To'liq nur.",
    wash: {
      from: "rgba(254, 215, 170, 0.22)", // warm peach
      via: "rgba(254, 240, 138, 0.14)", // sunlight
      to: "rgba(186, 230, 253, 0.0)",
    },
    orbs: {
      left: "rgba(254, 215, 170, 0.45)",
      right: "rgba(253, 224, 71, 0.30)",
    },
    particles: {
      kind: "sunray",
      density: 26,
      color: "rgba(253, 224, 71, 0.55)",
      speed: 0.18,
    },
  },
  autumn: {
    id: "autumn",
    label: "Kuz",
    latin: "Autumn",
    whisper: "Iliq va o'ychan.",
    wash: {
      from: "rgba(253, 186, 116, 0.22)", // amber
      via: "rgba(251, 146, 60, 0.12)", // burnt orange
      to: "rgba(120, 53, 15, 0.0)",
    },
    orbs: {
      left: "rgba(251, 146, 60, 0.40)",
      right: "rgba(217, 119, 6, 0.32)",
    },
    particles: {
      kind: "leaf",
      density: 36,
      color: "rgba(234, 88, 12, 0.85)",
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
