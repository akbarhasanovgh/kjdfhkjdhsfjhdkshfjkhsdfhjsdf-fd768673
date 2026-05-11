import { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion } from "framer-motion";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import edupathLogo from "@/assets/edupath-logo.png";

// Post-auth interactive widgets — defer to keep the header chunk tiny for
// unauthenticated visitors and shave initial JS for everyone.
const AnnouncementsBell = lazy(() =>
  import("@/components/AnnouncementsBell").then((m) => ({ default: m.AnnouncementsBell }))
);
const ProfileMenu = lazy(() =>
  import("@/components/ProfileMenu").then((m) => ({ default: m.ProfileMenu }))
);
const DeferredHeaderSlot = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<span className="inline-block w-9 h-9" aria-hidden />}>{children}</Suspense>
);


export function Header() {
  const { user } = useAuth();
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
        <Link to="/home" className="flex items-center gap-2.5 group">
          <img
            src={edupathLogo}
            alt="EduPath"
            className="w-8 h-8 sm:w-9 sm:h-9 object-contain dark:invert transition-transform group-hover:scale-105"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1.5">
          {user ? (
            <>
              {[
                { to: "/explore", label: pt("explore", "Kashf etish") },
                { to: "/home", label: "Uy" },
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
              <DeferredHeaderSlot><AnnouncementsBell /></DeferredHeaderSlot>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80 hover:text-foreground"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
              <DeferredHeaderSlot><ProfileMenu /></DeferredHeaderSlot>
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
          {user && <DeferredHeaderSlot><AnnouncementsBell /></DeferredHeaderSlot>}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-9 w-9 rounded-full bg-card/60 backdrop-blur-xl border border-border/60 text-foreground/80"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>

          {user ? (
            <DeferredHeaderSlot><ProfileMenu /></DeferredHeaderSlot>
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
