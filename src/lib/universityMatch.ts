import { University } from "@/hooks/useUniversities";
import { Profile } from "@/hooks/useProfile";

export type MatchCategory = "safety" | "target" | "reach";

export interface UniversityMatch {
  university: University;
  category: MatchCategory;
  matchScore: number; // 0-100
  acceptanceProbability: number; // 0-100
  details: {
    satMatch: "above" | "meets" | "below" | "no_data";
    ieltsMatch: "above" | "meets" | "below" | "no_data";
    countryMatch: boolean;
  };
}

/**
 * Calculates match score and category for a university based on student profile.
 * 
 * Algorithm:
 * - SAT score comparison (40% weight)
 * - IELTS/TOEFL score comparison (30% weight)
 * - Acceptance rate factor (20% weight)
 * - Country preference bonus (10% weight)
 */
export function matchUniversity(uni: University, profile: Profile): UniversityMatch {
  let score = 50; // baseline
  let satMatch: UniversityMatch["details"]["satMatch"] = "no_data";
  let ieltsMatch: UniversityMatch["details"]["ieltsMatch"] = "no_data";
  const countryMatch = profile.target_countries?.some(
    (c) => c.toLowerCase() === uni.country.toLowerCase()
  ) ?? false;

  // SAT scoring (40% weight)
  if (profile.sat_score && uni.sat_min) {
    const satDiff = profile.sat_score - uni.sat_min;
    if (satDiff >= 100) {
      satMatch = "above";
      score += 20; // well above minimum
    } else if (satDiff >= 0) {
      satMatch = "meets";
      score += 10; // meets minimum
    } else if (satDiff >= -100) {
      satMatch = "below";
      score -= 10; // slightly below
    } else {
      satMatch = "below";
      score -= 25; // significantly below
    }

    // Bonus for being above sat_max (top range)
    if (uni.sat_max && profile.sat_score >= uni.sat_max) {
      score += 5;
    }
  }

  // IELTS scoring (30% weight)
  if (profile.ielts_score && uni.ielts_min) {
    const ieltsDiff = profile.ielts_score - uni.ielts_min;
    if (ieltsDiff >= 1) {
      ieltsMatch = "above";
      score += 15;
    } else if (ieltsDiff >= 0) {
      ieltsMatch = "meets";
      score += 8;
    } else if (ieltsDiff >= -0.5) {
      ieltsMatch = "below";
      score -= 8;
    } else {
      ieltsMatch = "below";
      score -= 20;
    }
  }

  // TOEFL as fallback for IELTS
  if (!profile.ielts_score && profile.toefl_score && uni.toefl_min) {
    const toeflDiff = profile.toefl_score - uni.toefl_min;
    if (toeflDiff >= 10) {
      ieltsMatch = "above";
      score += 15;
    } else if (toeflDiff >= 0) {
      ieltsMatch = "meets";
      score += 8;
    } else {
      ieltsMatch = "below";
      score -= 15;
    }
  }

  // Acceptance rate factor (20% weight)
  if (uni.acceptance_rate) {
    if (uni.acceptance_rate >= 50) {
      score += 10;
    } else if (uni.acceptance_rate >= 20) {
      score += 3;
    } else if (uni.acceptance_rate >= 10) {
      score -= 5;
    } else {
      score -= 12; // Very selective < 10%
    }
  }

  // Country preference bonus (10% weight)
  if (countryMatch) {
    score += 5;
  }

  // Clamp score
  score = Math.max(5, Math.min(95, score));

  // Calculate acceptance probability based on score + acceptance rate
  let acceptanceProbability = score;
  if (uni.acceptance_rate) {
    // Blend our score with actual acceptance rate
    acceptanceProbability = Math.round(score * 0.6 + uni.acceptance_rate * 0.4);
  }
  acceptanceProbability = Math.max(3, Math.min(95, acceptanceProbability));

  // Categorize
  let category: MatchCategory;
  if (score >= 65) {
    category = "safety";
  } else if (score >= 40) {
    category = "target";
  } else {
    category = "reach";
  }

  return {
    university: uni,
    category,
    matchScore: Math.round(score),
    acceptanceProbability,
    details: { satMatch, ieltsMatch, countryMatch },
  };
}

export function matchAllUniversities(
  universities: University[],
  profile: Profile
): { safety: UniversityMatch[]; target: UniversityMatch[]; reach: UniversityMatch[] } {
  const matches = universities.map((uni) => matchUniversity(uni, profile));

  // Sort each category by matchScore descending
  const safety = matches.filter((m) => m.category === "safety").sort((a, b) => b.matchScore - a.matchScore);
  const target = matches.filter((m) => m.category === "target").sort((a, b) => b.matchScore - a.matchScore);
  const reach = matches.filter((m) => m.category === "reach").sort((a, b) => b.matchScore - a.matchScore);

  return { safety, target, reach };
}
