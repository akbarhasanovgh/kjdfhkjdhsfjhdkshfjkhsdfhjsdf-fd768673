import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ThemeToggle({ collapsed = false }: { collapsed?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    // Default to light mode, only use dark if explicitly saved
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const initialTheme = savedTheme || "light";
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    
    // Add transition class for smooth theme change
    document.documentElement.classList.add("theme-transition");
    
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    
    // Properly set/remove dark class
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    
    // Remove transition class after animation completes
    setTimeout(() => {
      document.documentElement.classList.remove("theme-transition");
    }, 300);
  };

  if (collapsed) {
    return (
      <button
        onClick={toggleTheme}
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg transition-all duration-200",
          "hover:bg-accent/10",
          theme === "dark" 
            ? "bg-accent/5 text-accent" 
            : "bg-muted text-muted-foreground"
        )}
        aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      >
        {theme === "light" ? (
          <Moon className="h-4 w-4" />
        ) : (
          <Sun className="h-4 w-4" />
        )}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 px-2 py-1.5">
      <span className="text-sm text-muted-foreground flex-1">
        {theme === "light" ? "Light" : "Dark"}
      </span>
      <button
        onClick={toggleTheme}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200",
          theme === "dark" 
            ? "bg-accent" 
            : "bg-muted-foreground/20"
        )}
        role="switch"
        aria-checked={theme === "dark"}
        aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      >
        <span
          className={cn(
            "pointer-events-none flex h-5 w-5 items-center justify-center rounded-full bg-background shadow-md ring-0 transition-transform duration-200",
            theme === "dark" ? "translate-x-5" : "translate-x-0.5"
          )}
        >
          {theme === "light" ? (
            <Sun className="h-3 w-3 text-amber-500" />
          ) : (
            <Moon className="h-3 w-3 text-accent" />
          )}
        </span>
      </button>
    </div>
  );
}
