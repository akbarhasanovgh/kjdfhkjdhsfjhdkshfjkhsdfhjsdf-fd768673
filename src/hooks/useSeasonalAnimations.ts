import { useEffect, useState } from "react";

/**
 * User preference for ambient background animations.
 *
 *   "off"      → no ambient layer (default — Apple-restraint)
 *   "seasonal" → device-season particles (snow / petal / leaf / sunray)
 *   "space"    → quiet starfield, Grok-inspired
 *
 * Persisted in localStorage. Legacy values:
 *   "true"  → "seasonal"
 *   "false" → "off"
 */

const MODE_KEY = "ambient-background-mode";
const LEGACY_KEY = "seasonal-animations-enabled";
const EVENT = "seasonal-animations-changed";

export type AmbientMode =
  | "off"
  | "seasonal"
  | "space"
  | "blackhole"
  | "aurora"
  | "nebula"
  | "sunset"
  | "mesh"
  | "ocean";

const VALID: AmbientMode[] = [
  "off", "seasonal", "space", "blackhole",
  "aurora", "nebula", "sunset", "mesh", "ocean",
];

function read(): AmbientMode {
  if (typeof window === "undefined") return "off";
  try {
    const v = window.localStorage.getItem(MODE_KEY) as AmbientMode | null;
    if (v && VALID.includes(v)) return v;
    // migrate legacy boolean flag
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy === "true") return "seasonal";
    return "off";
  } catch {
    return "off";
  }
}

export function useSeasonalAnimations() {
  const [mode, setModeState] = useState<AmbientMode>(() => read());

  // Sync the active mode onto <html data-ambient="..."> so global CSS can
  // make opaque wrappers transparent when an ambient backdrop is active.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.ambient = mode;
  }, [mode]);

  useEffect(() => {
    const onChange = () => setModeState(read());
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const setMode = (next: AmbientMode) => {
    try {
      window.localStorage.setItem(MODE_KEY, next);
      // keep legacy flag roughly in sync for older code paths
      window.localStorage.setItem(LEGACY_KEY, next === "seasonal" ? "true" : "false");
    } catch {
      /* ignore */
    }
    setModeState(next);
    window.dispatchEvent(new Event(EVENT));
  };

  // Backwards-compat shim — older callers only check `enabled`.
  const enabled = mode !== "off";
  const setEnabled = (next: boolean) => setMode(next ? "seasonal" : "off");

  return { mode, setMode, enabled, setEnabled };
}
