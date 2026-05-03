// Lightweight profanity filter for user-entered names.
// Checks English, Russian and Uzbek common slurs/explicit terms.
// Normalises input (lowercase, strip diacritics, collapse leetspeak) before
// matching, so trivial obfuscations like "f.u.c.k" or "fµck" are still caught.

const BANNED: string[] = [
  // English
  "fuck", "fck", "fuk", "shit", "sht", "bitch", "btch", "asshole", "ahole",
  "dick", "cock", "pussy", "cunt", "bastard", "slut", "whore", "hoe",
  "nigger", "nigga", "faggot", "fag", "retard", "rape", "rapist",
  "porn", "sex", "sexy", "nude", "boobs", "tits", "penis", "vagina",
  "anal", "milf", "horny", "orgy", "orgasm", "cum", "jizz", "wank",
  "motherfucker", "fucker", "douche", "twat", "bollocks",
  // Russian (translit + cyrillic)
  "blyad", "blyat", "blya", "suka", "pizda", "pizdec", "huy", "hui", "hyi",
  "huesos", "ebal", "ebat", "ebanyy", "mudak", "gandon", "pidor", "pidoras",
  "ebnut", "ebanutyy", "zalupa",
  "блядь", "сука", "пизда", "хуй", "ебал", "ебать", "пидор", "пидорас",
  "мудак", "гондон", "залупа",
  // Uzbek / regional
  "kot", "kotak", "qotak", "dalbayob", "dalboyob", "amyok", "amaki bla",
  "jalab", "jalap", "kotaq", "qotaq", "amavlod", "amizg", "amzg",
  "manyak", "manyog", "jovob", "jalla",
];

// Map common leetspeak/obfuscation chars to letters
const LEET: Record<string, string> = {
  "0": "o", "1": "i", "!": "i", "|": "i",
  "3": "e", "4": "a", "@": "a", "5": "s", "$": "s",
  "7": "t", "+": "t", "8": "b", "9": "g",
};

function normalize(input: string): string {
  let s = input.toLowerCase();
  // Strip diacritics
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  // Map leet chars
  s = s.replace(/[014!|3@5$7+89]/g, (c) => LEET[c] ?? c);
  // Remove any non alpha (cyrillic kept) — collapses "f.u.c.k", "f-u-c-k", spaces.
  s = s.replace(/[^a-zа-яё]+/gi, "");
  return s;
}

export function isExplicitName(input: string): boolean {
  const norm = normalize(input);
  if (!norm) return false;
  for (const word of BANNED) {
    const w = normalize(word);
    if (!w) continue;
    if (norm.includes(w)) return true;
  }
  return false;
}

// Returns true if the name looks like a plausible human name:
// at least one letter, mostly letters/spaces/hyphens/apostrophes.
export function isReasonableName(input: string): boolean {
  const trimmed = input.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return false;
  // At least 2 letters total
  const letters = trimmed.match(/\p{L}/gu);
  if (!letters || letters.length < 2) return false;
  // Disallow strings that are mostly digits/symbols
  const allowed = trimmed.match(/[\p{L}\s'’\-.]/gu) || [];
  if (allowed.length / trimmed.length < 0.8) return false;
  return true;
}
