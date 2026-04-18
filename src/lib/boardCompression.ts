/**
 * Board payload compression utilities.
 *
 * Strategy: try to gzip the payload using the browser's CompressionStream API.
 * - Supported: Chrome 80+, Edge 80+, Safari 16.4+, Firefox 113+ (covers ~96% of users).
 * - Unsupported (older browsers): silently fall back to raw JSON.
 *
 * The compressed format is stored as base64 string with a "gz:" prefix so the
 * reader can detect it. Anything without the prefix is treated as raw JSON
 * (full backward compatibility — existing cloud rows continue to work).
 */

const GZ_PREFIX = "gz:";

function hasCompressionStream(): boolean {
  return typeof globalThis !== "undefined"
    && typeof (globalThis as any).CompressionStream === "function"
    && typeof (globalThis as any).DecompressionStream === "function";
}

async function gzipString(input: string): Promise<string | null> {
  if (!hasCompressionStream()) return null;
  try {
    const stream = new Blob([input]).stream().pipeThrough(new (globalThis as any).CompressionStream("gzip"));
    const buf = await new Response(stream).arrayBuffer();
    // base64 encode
    let binary = "";
    const bytes = new Uint8Array(buf);
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
    }
    return GZ_PREFIX + btoa(binary);
  } catch {
    return null;
  }
}

async function gunzipString(input: string): Promise<string | null> {
  if (!input.startsWith(GZ_PREFIX) || !hasCompressionStream()) return null;
  try {
    const b64 = input.slice(GZ_PREFIX.length);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new (globalThis as any).DecompressionStream("gzip"));
    return await new Response(stream).text();
  } catch {
    return null;
  }
}

/**
 * Encode a payload for cloud storage.
 * Tries gzip; falls back to raw object if unsupported or if compression doesn't help.
 * Always returns a value safe to store in a JSONB column.
 */
export async function encodeBoardPayload(payload: unknown): Promise<unknown> {
  const json = JSON.stringify(payload);
  // Tiny payloads — don't bother compressing
  if (json.length < 2048) return payload;

  const gz = await gzipString(json);
  if (!gz) return payload; // Fallback: raw JSON

  // Only use compressed form if it actually saves space
  if (gz.length < json.length * 0.85) {
    return { __gz: 1, blob: gz };
  }
  return payload;
}

/**
 * Decode a payload from cloud storage. Handles three formats:
 * 1. Plain object (legacy / fallback) — return as-is
 * 2. { __gz: 1, blob: "gz:..." } — gunzip
 * 3. Anything else — return as-is
 */
export async function decodeBoardPayload<T = unknown>(stored: unknown): Promise<T | null> {
  if (!stored) return null;
  if (typeof stored === "object" && stored !== null && (stored as any).__gz === 1) {
    const blob = (stored as any).blob as string;
    const json = await gunzipString(blob);
    if (!json) return null;
    try {
      return JSON.parse(json) as T;
    } catch {
      return null;
    }
  }
  return stored as T;
}

/**
 * Cheap stable hash for change detection. djb2 over JSON.stringify result.
 * Good enough to skip identical syncs (collision risk is negligible for our use).
 */
export function quickHash(payload: unknown): string {
  const str = JSON.stringify(payload);
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return `${str.length}_${h.toString(36)}`;
}
