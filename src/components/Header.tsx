import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion } from "framer-motion";
import { SignOut, Sun, Moon } from "@phosphor-icons/react";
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
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50",
        "bg-background border-b-2 border-foreground",
        "safe-area-inset"
      )}
    >
      <div className="container mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to={user ? "/explore" : "/"} className="flex items-center gap-3 group">
          <motion.div 
            whileHover={{ rotate: -5 }}
            whileTap={{ scale: 0.95 }}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center"
          >
            <img src={edupathLogo} alt="EduPath" className="w-9 h-9 sm:w-10 sm:h-10 object-contain dark:invert" />
          </motion.div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-0">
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
                    className={cn(
                      "h-10 px-4 rounded-none text-sm font-bold uppercase tracking-wide",
                      "text-foreground/70 hover:text-foreground hover:bg-transparent",
                      "border-b-2 border-transparent hover:border-foreground",
                      "transition-all duration-200"
                    )}
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}
              <div className="w-px h-6 bg-foreground/20 mx-2" />
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-10 w-10 rounded-none text-foreground/70 hover:text-foreground hover:bg-transparent"
              >
                {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-10 w-10 rounded-none text-foreground/70 hover:text-destructive hover:bg-transparent"
              >
                <SignOut className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button 
                  variant="ghost" 
                  className="h-10 px-4 rounded-none text-sm font-bold uppercase tracking-wide text-foreground/70 hover:text-foreground hover:bg-transparent"
                >
                  {pt("sign_in", "Kirish")}
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <motion.div whileTap={{ scale: 0.98 }}>
                  <Button 
                    className={cn(
                      "h-10 px-6 rounded-none",
                      "bg-foreground text-background",
                      "font-bold uppercase tracking-wide text-sm",
                      "border-2 border-foreground",
                      "hover:bg-transparent hover:text-foreground",
                      "transition-all duration-200"
                    )}
                  >
                    {pt("get_started", "Boshlash")}
                  </Button>
                </motion.div>
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Navigation - Simplified: only theme toggle + sign out/sign up */}
        <div className="flex md:hidden items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-9 w-9 rounded-none text-foreground/70 hover:text-foreground hover:bg-transparent"
          >
            {theme === "dark" ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </Button>
          
          {user ? (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={signOut} 
              className="h-9 w-9 rounded-none text-foreground/70 hover:text-destructive hover:bg-transparent"
            >
              <SignOut className="w-4.5 h-4.5" />
            </Button>
          ) : (
            <Link to="/auth?mode=signup">
              <Button 
                className={cn(
                  "h-9 px-3 rounded-none",
                  "bg-foreground text-background",
                  "font-bold uppercase tracking-wide text-xs",
                  "border-2 border-foreground",
                  "hover:bg-transparent hover:text-foreground"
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