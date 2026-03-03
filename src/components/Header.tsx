import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion } from "framer-motion";
import { LogOut, User, Compass, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import edupathLogo from "@/assets/edupath-logo.png";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();
  const pt = usePT("nav");

  return (
    <motion.header
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-2xl border-b border-border/50 safe-area-inset"
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <img src={edupathLogo} alt="EduPath" className="w-8 h-8 object-contain dark:invert" />
          <span className="font-bold text-lg tracking-tight hidden sm:inline text-foreground">
            EduPath
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {user ? (
            <>
              {[
                { to: "/explore", label: pt("explore", "Tadqiqot") },
                { to: "/learning/mock-tests", label: "Testlar" },
                { to: "/advisor", label: "AI Ustoz" },
              ].map((item) => (
                <Link key={item.to} to={item.to} {...prefetchOnHover(item.to)}>
                  <Button
                    variant="ghost"
                    className="h-9 px-3.5 rounded-full text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all"
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}

              <div className="w-px h-5 bg-border mx-1" />

              <Link to="/search" {...prefetchOnHover("/search")}>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60">
                  <Search className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60">
                  <User className="w-4 h-4" />
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={signOut}
                className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost" className="h-9 px-4 rounded-full text-[13px] font-semibold text-muted-foreground hover:text-foreground">
                  {pt("sign_in", "Kirish")}
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button className="h-9 px-5 rounded-full text-[13px] font-semibold bg-foreground text-background hover:bg-foreground/90">
                  {pt("get_started", "Boshlash")}
                </Button>
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Nav */}
        <div className="flex md:hidden items-center gap-0.5">
          {user ? (
            <>
              <Link to="/search" {...prefetchOnHover("/search")}>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground">
                  <Search className="w-4.5 h-4.5" />
                </Button>
              </Link>
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground">
                  <User className="w-4.5 h-4.5" />
                </Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={signOut} className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive">
                <LogOut className="w-4.5 h-4.5" />
              </Button>
            </>
          ) : (
            <Link to="/auth?mode=signup">
              <Button className="h-9 px-4 rounded-full text-xs font-semibold bg-foreground text-background hover:bg-foreground/90">
                {pt("get_started", "Boshlash")}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </motion.header>
  );
}
