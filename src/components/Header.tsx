import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion } from "framer-motion";
import { GraduationCap, LogOut, User, Compass } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();
  const pt = usePT("nav");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50",
        "transition-all duration-500 ease-out",
        "safe-area-inset",
        scrolled
          ? "glass border-b border-border/50 shadow-sm"
          : "bg-transparent"
      )}
    >
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-blue-brand flex items-center justify-center"
          >
            <GraduationCap className="w-5 h-5 text-white" />
          </motion.div>
          <span className="font-bold text-lg tracking-tight hidden sm:inline">
            EduPath
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {user ? (
            <>
              {[
                { to: "/explore", label: pt("explore", "Tadqiqot") },
              ].map((item) => (
                <Link key={item.to} to={item.to} {...prefetchOnHover(item.to)}>
                  <Button 
                    variant="ghost" 
                    className="h-9 px-4 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary"
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}
              <div className="w-px h-5 bg-border mx-1" />
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary"
                >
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
                <Button 
                  variant="ghost" 
                  className="h-9 px-4 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {pt("sign_in", "Kirish")}
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button 
                  className="h-9 px-5 rounded-full text-sm font-medium bg-foreground text-background hover:bg-foreground/90"
                >
                  {pt("get_started", "Boshlash")}
                </Button>
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Navigation */}
        <div className="flex md:hidden items-center gap-1">
          {user && (
            <div className="flex items-center gap-0.5">
              {[
                { to: "/explore", icon: Compass },
              ].map((item) => (
                <Link key={item.to} to={item.to} {...prefetchOnHover(item.to)}>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <item.icon className="w-4.5 h-4.5" />
                  </Button>
                </Link>
              ))}
            </div>
          )}
          
          {user ? (
            <>
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
                >
                  <User className="w-4.5 h-4.5" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-9 w-9 rounded-full text-muted-foreground hover:text-destructive"
              >
                <LogOut className="w-4.5 h-4.5" />
              </Button>
            </>
          ) : (
            <Link to="/auth?mode=signup">
              <Button 
                className="h-9 px-4 rounded-full text-sm font-medium bg-foreground text-background hover:bg-foreground/90"
              >
                {pt("get_started", "Boshlash")}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </motion.header>
  );
}
