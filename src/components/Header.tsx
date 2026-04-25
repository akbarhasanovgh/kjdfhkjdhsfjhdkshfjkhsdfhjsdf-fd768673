import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion } from "framer-motion";
import { LogOut, Sun, Moon } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import edupathLogo from "@/assets/edupath-logo.png";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();
  const pt = usePT("nav");
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50",
        "backdrop-blur-2xl bg-background/70 border-b border-border/60",
        "safe-area-inset"
      )}
    >
      <div className="container mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
        {/* Logo */}
        <Link to={user ? "/explore" : "/"} className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 flex items-center justify-center transition-transform group-hover:scale-105">
            <img src={edupathLogo} alt="EduPath" className="w-5 h-5 sm:w-6 sm:h-6 object-contain dark:invert" />
          </div>
          <span className="font-extrabold tracking-tight text-base sm:text-lg hidden xs:inline">EduPath</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1.5">
          {user ? (
            <>
              {[
                { to: "/explore", label: pt("explore", "Kashf etish") },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  {...prefetchOnHover(item.to)}
                >
                  <Button
                    variant="ghost"
                    className="h-9 px-4 rounded-full text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-card/60"
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80 hover:text-foreground"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={signOut}
                className="h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80 hover:text-destructive"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80 hover:text-foreground"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
              <Link to="/auth">
                <Button
                  variant="ghost"
                  className="h-9 px-4 rounded-full text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-card/60"
                >
                  {pt("sign_in", "Kirish")}
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button className="h-9 px-5 rounded-full text-sm font-semibold shadow-lg shadow-primary/20">
                  {pt("get_started", "Boshlash")}
                </Button>
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Navigation */}
        <div className="flex md:hidden items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>

          {user ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              className="h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80 hover:text-destructive"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          ) : (
            <Link to="/auth?mode=signup">
              <Button className="h-9 px-4 rounded-full text-xs font-semibold shadow-lg shadow-primary/20">
                {pt("get_started", "Boshlash")}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </motion.header>
  );
}
