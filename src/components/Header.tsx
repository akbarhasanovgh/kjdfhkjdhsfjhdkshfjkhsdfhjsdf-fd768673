import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { motion } from "framer-motion";
import { GraduationCap, LogOut, User, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function HeaderThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const initialTheme = savedTheme || "light";
    setTheme(initialTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    
    document.documentElement.classList.add("theme-transition");
    
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    
    setTimeout(() => {
      document.documentElement.classList.remove("theme-transition");
    }, 300);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className={cn(
        "h-9 w-9 rounded-lg transition-all duration-200",
        "hover:bg-accent/10"
      )}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      {theme === "light" ? (
        <Moon className="h-4 w-4" />
      ) : (
        <Sun className="h-4 w-4 text-amber-500" />
      )}
    </Button>
  );
}

export function Header() {
  const { user, signOut } = useAuth();

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/50"
    >
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className={cn(
            "w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent/80",
            "flex items-center justify-center",
            "shadow-md shadow-accent/20",
            "transition-all duration-300",
            "group-hover:shadow-lg group-hover:shadow-accent/30",
            "group-hover:scale-105"
          )}>
            <GraduationCap className="w-5 h-5 text-accent-foreground" />
          </div>
          <span className="font-bold text-lg tracking-tight">UniPath</span>
        </Link>

        <nav className="flex items-center gap-2">
          <HeaderThemeToggle />
          
          {user ? (
            <>
              <Link to="/dashboard">
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                  Dashboard
                </Button>
              </Link>
              <Link to="/explore/universities">
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                  Universities
                </Button>
              </Link>
              <Link to="/advisor">
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                  AI Advisor
                </Button>
              </Link>
              <Link to="/profile">
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <User className="w-4 h-4" />
                </Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={signOut} className="h-9 w-9">
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button size="sm" className="shadow-md shadow-accent/20">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </motion.header>
  );
}
