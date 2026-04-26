/**
 * Format constraints for standardized test scores.
 * Used by profile edit, portfolio editor, and onboarding to prevent
 * users from entering impossible scores (e.g. SAT 1555, IELTS 11).
 */

export const SAT_MIN = 400;
export const SAT_MAX = 1600;
export const SAT_STEP = 10;

export const IELTS_MIN = 0;
export const IELTS_MAX = 9;
export const IELTS_STEP = 0.5;

export const TOEFL_MIN = 0;
export const TOEFL_MAX = 120;

/**
 * Filters keystrokes for a SAT score input.
 * Allows partial typing (e.g. "1") but blocks anything > SAT_MAX.
 * Returns the cleaned string to put back into the input.
 */
export function sanitizeSatInput(raw: string): string {
  // Strip non-digits
  const digits = raw.replace(/\D+/g, "");
  if (digits === "") return "";
  // Block more than 4 digits or values > SAT_MAX during typing
  const trimmed = digits.slice(0, 4);
  const num = parseInt(trimmed, 10);
  if (Number.isNaN(num)) return "";
  if (num > SAT_MAX) return String(SAT_MAX);
  return trimmed;
}

/**
 * Snap a SAT value to the nearest 10 within [400, 1600] on commit.
 * Returns null if empty/invalid.
 */
export function normalizeSatScore(raw: string): number | null {
  const digits = raw.replace(/\D+/g, "");
  if (digits === "") return null;
  let num = parseInt(digits, 10);
  if (Number.isNaN(num)) return null;
  if (num > SAT_MAX) num = SAT_MAX;
  if (num < SAT_MIN) num = SAT_MIN;
  // snap to multiple of 10
  num = Math.round(num / SAT_STEP) * SAT_STEP;
  return num;
}

/**
 * Allow only digits, a single decimal point, and at most one digit after it.
 * Block anything > IELTS_MAX while typing.
 */
export function sanitizeIeltsInput(raw: string): string {
  // keep digits and at most one dot
  let cleaned = raw.replace(/[^\d.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot !== -1) {
    cleaned = cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
    // at most 1 decimal digit
    cleaned = cleaned.slice(0, firstDot + 2);
  }
  // limit integer part to 2 digits ("9", "9.5")
  if (cleaned === "") return "";
  if (cleaned === ".") return "0.";
  const parts = cleaned.split(".");
  if (parts[0].length > 1) parts[0] = parts[0].slice(0, 1);
  cleaned = parts.length === 2 ? `${parts[0]}.${parts[1]}` : parts[0];
  // numeric upper-bound check
  const num = parseFloat(cleaned);
  if (!Number.isNaN(num) && num > IELTS_MAX) return String(IELTS_MAX);
  return cleaned;
}

/**
 * Snap IELTS to nearest 0.5 within [0, 9] on commit.
 */
export function normalizeIeltsScore(raw: string): number | null {
  if (raw.trim() === "") return null;
  let num = parseFloat(raw);
  if (Number.isNaN(num)) return null;
  if (num > IELTS_MAX) num = IELTS_MAX;
  if (num < IELTS_MIN) num = IELTS_MIN;
  num = Math.round(num / IELTS_STEP) * IELTS_STEP;
  // ensure clean float (avoid 7.000000001)
  return Math.round(num * 10) / 10;
}

/**
 * TOEFL: integer 0–120.
 */
export function sanitizeToeflInput(raw: string): string {
  const digits = raw.replace(/\D+/g, "");
  if (digits === "") return "";
  const trimmed = digits.slice(0, 3);
  const num = parseInt(trimmed, 10);
  if (Number.isNaN(num)) return "";
  if (num > TOEFL_MAX) return String(TOEFL_MAX);
  return trimmed;
}

export function normalizeToeflScore(raw: string): number | null {
  const digits = raw.replace(/\D+/g, "");
  if (digits === "") return null;
  let num = parseInt(digits, 10);
  if (Number.isNaN(num)) return null;
  if (num > TOEFL_MAX) num = TOEFL_MAX;
  if (num < TOEFL_MIN) num = TOEFL_MIN;
  return num;
}
