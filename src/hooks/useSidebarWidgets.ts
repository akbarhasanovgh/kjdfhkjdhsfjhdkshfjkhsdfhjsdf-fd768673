import { useCallback, useEffect, useState } from "react";

export type SidebarWidgetId = "games" | "scroll" | "books" | "board" | "stories" | "tarmoq";

const STORAGE_KEY = "edupath:sidebar-widgets:v1";
const DEFAULT_INSTALLED: SidebarWidgetId[] = ["stories", "scroll", "board", "books"]; // shown by default

function read(): SidebarWidgetId[] {
  if (typeof window === "undefined") return DEFAULT_INSTALLED;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_INSTALLED;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_INSTALLED;
    return parsed.filter((x): x is SidebarWidgetId =>
      x === "games" || x === "scroll" || x === "books" || x === "board" || x === "stories" || x === "tarmoq"
    );
  } catch {
    return DEFAULT_INSTALLED;
  }
}

const EVENT = "edupath:sidebar-widgets:change";

export function useSidebarWidgets() {
  const [installed, setInstalled] = useState<SidebarWidgetId[]>(read);

  useEffect(() => {
    const onChange = () => setInstalled(read());
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const persist = (next: SidebarWidgetId[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  };

  const toggle = useCallback((id: SidebarWidgetId) => {
    const current = read();
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    persist(next);
  }, []);

  const isInstalled = useCallback(
    (id: SidebarWidgetId) => installed.includes(id),
    [installed]
  );

  return { installed, isInstalled, toggle };
}
