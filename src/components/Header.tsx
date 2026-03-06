import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion } from "framer-motion";
import { LogOut, User, Compass, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import edupathLogo from "@/assets/edupath-logo.png";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();
  const pt = usePT("nav");
  const location = useLocation();
  const isLanding = location.pathname === "/";

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50",
        "safe-area-inset transition-all duration-300",
        isLanding
          ? "bg-background/70 backdrop-blur-xl border-b border-border/40"
          : "bg-background/90 backdrop-blur-xl border-b border-border/60"
      )}
    >
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-9 h-9 flex items-center justify-center"
          >
            <img src={edupathLogo} alt="EduPath" className="w-9 h-9 object-contain dark:invert" />
          </motion.div>
          <span className="font-black text-lg tracking-tight hidden sm:inline">
            EduPath
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {user ? (
            <>
              <Link to="/explore" {...prefetchOnHover("/explore")}>
                <Button 
                  variant="ghost" 
                  className={cn(
                    "h-9 px-4 rounded-full text-sm font-semibold",
                    "text-foreground/60 hover:text-foreground hover:bg-foreground/5",
                    "transition-all duration-200"
                  )}
                >
                  <Compass className="w-4 h-4 mr-1.5" />
                  {pt("explore", "Tadqiqot")}
                </Button>
              </Link>
              
              <div className="w-px h-5 bg-border/60 mx-1" />
              
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-9 w-9 rounded-full text-foreground/60 hover:text-foreground hover:bg-foreground/5"
                >
                  <User className="w-4 h-4" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-9 w-9 rounded-full text-foreground/60 hover:text-destructive hover:bg-destructive/5"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button 
                  variant="ghost" 
                  className="h-9 px-4 rounded-full text-sm font-semibold text-foreground/60 hover:text-foreground hover:bg-foreground/5"
                >
                  {pt("sign_in", "Kirish")}
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button 
                    className={cn(
                      "h-9 px-5 rounded-full",
                      "bg-foreground text-background",
                      "font-semibold text-sm",
                      "hover:bg-foreground/90",
                      "transition-all duration-200 shadow-sm"
                    )}
                  >
                    {pt("get_started", "Boshlash")}
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </motion.div>
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Navigation */}
        <div className="flex md:hidden items-center gap-1">
          {user && (
            <Link to="/explore" {...prefetchOnHover("/explore")}>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-9 w-9 rounded-full text-foreground/60 hover:text-foreground hover:bg-foreground/5"
              >
                <Compass className="w-4.5 h-4.5" />
              </Button>
            </Link>
          )}
          
          {user ? (
            <>
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-9 w-9 rounded-full text-foreground/60 hover:text-foreground hover:bg-foreground/5"
                >
                  <User className="w-4.5 h-4.5" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-9 w-9 rounded-full text-foreground/60 hover:text-destructive hover:bg-destructive/5"
              >
                <LogOut className="w-4.5 h-4.5" />
              </Button>
            </>
          ) : (
            <Link to="/auth?mode=signup">
              <Button 
                className={cn(
                  "h-9 px-4 rounded-full",
                  "bg-foreground text-background",
                  "font-semibold text-xs",
                  "hover:bg-foreground/90",
                  "shadow-sm"
                )}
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
