import { useEffect, useState } from "react";

const STORAGE_KEY = "seasonal-animations-enabled";
const EVENT = "seasonal-animations-changed";

function read(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * User preference for ambient seasonal background animations.
 * Disabled by default — keeps interfaces calm and Apple-restraint.
 * Users can opt-in from Sozlamalar.
 */
export function useSeasonalAnimations() {
  const [enabled, setEnabledState] = useState<boolean>(() => read());

  useEffect(() => {
    const onChange = () => setEnabledState(read());
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const setEnabled = (next: boolean) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
    } catch {
      /* ignore */
    }
    setEnabledState(next);
    window.dispatchEvent(new Event(EVENT));
  };

  return { enabled, setEnabled };
}
