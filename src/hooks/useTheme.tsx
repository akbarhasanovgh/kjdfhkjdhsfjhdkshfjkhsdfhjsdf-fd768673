import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_KEY = "edupath-theme";
const EXPLICIT_KEY = "edupath-theme-explicit";

/**
 * Always default to "light" for first-time visitors.
 * Only return "dark" if the user has *explicitly* toggled it before
 * (tracked via a separate flag so OS preference is never used).
 */
function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const explicit = localStorage.getItem(EXPLICIT_KEY) === "1";
    if (!explicit) return "light";
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [hasToggled, setHasToggled] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(EXPLICIT_KEY) === "1";
    } catch {
      return false;
    }
  });

  // Apply class to <html>. Only persist the chosen theme once the user has
  // explicitly toggled — otherwise first-time visitors keep getting "light".
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    if (hasToggled) {
      try {
        localStorage.setItem(THEME_KEY, theme);
        localStorage.setItem(EXPLICIT_KEY, "1");
      } catch {
        // ignore storage failures (private mode, quota, etc.)
      }
    }
  }, [theme, hasToggled]);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;

    const apply = () => {
      setHasToggled(true);
      setTheme(prev => (prev === "dark" ? "light" : "dark"));
    };

    // Add transition class for smooth color crossfade fallback
    root.classList.add("theme-transitioning");
    window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, 380);

    // Use View Transitions API where supported for a flicker-free crossfade
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (doc.startViewTransition && !reduced) {
      doc.startViewTransition(() => {
        apply();
      });
    } else {
      apply();
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
