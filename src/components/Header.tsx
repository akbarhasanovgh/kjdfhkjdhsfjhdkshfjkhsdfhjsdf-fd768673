import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { motion } from "framer-motion";
import { GraduationCap, LogOut, User, School, Brain, BookOpen, LayoutDashboard, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <motion.div 
            whileHover={{ rotate: -5 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "w-10 h-10",
              "bg-foreground",
              "flex items-center justify-center",
              "transition-all duration-200"
            )}
          >
            <GraduationCap className="w-6 h-6 text-background" />
          </motion.div>
          <span className="font-black text-xl tracking-tight uppercase hidden sm:inline">
            EduPath
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-0">
          {user ? (
            <>
              {[
                { to: "/dashboard", label: "Dashboard" },
                { to: "/explore/universities", label: "Universities" },
                { to: "/advisor", label: "AI Coach" },
                { to: "/learning", label: "Courses" },
                { to: "/pricing", label: "Pricing" },
              ].map((item, i) => (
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
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 rounded-none text-foreground/70 hover:text-foreground hover:bg-transparent"
                >
                  <User className="w-5 h-5" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-10 w-10 rounded-none text-foreground/70 hover:text-destructive hover:bg-transparent"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/explore/universities">
                <Button 
                  variant="ghost" 
                  className="h-10 px-4 rounded-none text-sm font-bold uppercase tracking-wide text-foreground/70 hover:text-foreground hover:bg-transparent"
                >
                  Universities
                </Button>
              </Link>
              <Link to="/pricing">
                <Button 
                  variant="ghost" 
                  className="h-10 px-4 rounded-none text-sm font-bold uppercase tracking-wide text-foreground/70 hover:text-foreground hover:bg-transparent"
                >
                  Pricing
                </Button>
              </Link>
              <Link to="/auth">
                <Button 
                  variant="ghost" 
                  className="h-10 px-4 rounded-none text-sm font-bold uppercase tracking-wide text-foreground/70 hover:text-foreground hover:bg-transparent"
                >
                  Sign In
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
                    Get Started
                  </Button>
                </motion.div>
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Navigation */}
        <div className="flex md:hidden items-center gap-2">
          {user && (
            <div className="flex items-center gap-0.5">
              {[
                { to: "/dashboard", icon: LayoutDashboard },
                { to: "/explore/universities", icon: School },
                { to: "/advisor", icon: Brain },
                { to: "/learning", icon: BookOpen },
              ].map((item) => (
                <Link key={item.to} to={item.to} {...prefetchOnHover(item.to)}>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-10 w-10 rounded-none text-foreground/70 hover:text-foreground hover:bg-transparent"
                  >
                    <item.icon className="w-5 h-5" />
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
                  className="h-10 w-10 rounded-none text-foreground/70 hover:text-foreground hover:bg-transparent"
                >
                  <User className="w-5 h-5" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-10 w-10 rounded-none text-foreground/70 hover:text-destructive hover:bg-transparent"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <Link to="/auth?mode=signup">
              <Button 
                className={cn(
                  "h-10 px-4 rounded-none",
                  "bg-foreground text-background",
                  "font-bold uppercase tracking-wide text-xs",
                  "border-2 border-foreground",
                  "hover:bg-transparent hover:text-foreground"
                )}
              >
                Start
              </Button>
            </Link>
          )}
        </div>
      </div>
    </motion.header>
  );
}
