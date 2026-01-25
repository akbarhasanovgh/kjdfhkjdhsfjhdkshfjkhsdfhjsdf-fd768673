import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/hooks/useTheme";
import { usePrefetch } from "@/hooks/usePrefetch";
import { motion } from "framer-motion";
import { GraduationCap, LogOut, User, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

function HeaderThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className={cn(
        "h-10 w-10 sm:h-9 sm:w-9 rounded-lg transition-all duration-200",
        "hover:bg-accent/10 active:scale-95"
      )}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      {theme === "light" ? (
        <Moon className="h-5 w-5 sm:h-4 sm:w-4" />
      ) : (
        <Sun className="h-5 w-5 sm:h-4 sm:w-4 text-amber-500" />
      )}
    </Button>
  );
}

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/50 safe-area-inset"
    >
      <div className="container mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className={cn(
            "w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-accent to-accent/80",
            "flex items-center justify-center",
            "shadow-md shadow-accent/20",
            "transition-all duration-300",
            "group-hover:shadow-lg group-hover:shadow-accent/30",
            "group-hover:scale-105"
          )}>
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-accent-foreground" />
          </div>
          <span className="font-bold text-base sm:text-lg tracking-tight">EduPath</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <HeaderThemeToggle />
          
          {user ? (
            <>
              <Link to="/dashboard" {...prefetchOnHover("/dashboard")}>
                <Button variant="ghost" size="sm" className="hidden md:inline-flex min-h-[40px]">
                  Dashboard
                </Button>
              </Link>
              <Link to="/explore/universities" {...prefetchOnHover("/explore/universities")}>
                <Button variant="ghost" size="sm" className="hidden lg:inline-flex min-h-[40px]">
                  Universities
                </Button>
              </Link>
              <Link to="/advisor" {...prefetchOnHover("/advisor")}>
                <Button variant="ghost" size="sm" className="hidden lg:inline-flex min-h-[40px]">
                  AI Advisor
                </Button>
              </Link>
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-9 sm:w-9">
                  <User className="w-5 h-5 sm:w-4 sm:h-4" />
                </Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={signOut} className="h-10 w-10 sm:h-9 sm:w-9">
                <LogOut className="w-5 h-5 sm:w-4 sm:h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost" size="sm" className="min-h-[40px] px-3 sm:px-4 text-sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button size="sm" className="shadow-md shadow-accent/20 min-h-[40px] px-3 sm:px-4 text-sm">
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
