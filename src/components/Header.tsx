import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { usePT } from "@/hooks/usePlatformTexts";
import { motion } from "framer-motion";
import { GraduationCap, LogOut, User, School, Brain, BookOpen, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();
  const pt = usePT("nav");

  return (
    <motion.header
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50",
        "bg-background/80 backdrop-blur-xl border-b border-border",
        "safe-area-inset"
      )}
    >
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className={cn(
            "w-9 h-9 rounded-xl",
            "bg-teal-brand",
            "flex items-center justify-center",
            "transition-transform duration-200 group-hover:scale-105"
          )}>
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight hidden sm:inline">
            EduPath
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {user ? (
            <>
              {[
                { to: "/dashboard", label: pt("dashboard", "Boshqaruv") },
                { to: "/explore/universities", label: pt("universities", "Universitetlar") },
                { to: "/advisor", label: pt("advisor", "AI Ustoz") },
                { to: "/learning", label: pt("learn", "Kurslar") },
              ].map((item) => (
                <Link 
                  key={item.to} 
                  to={item.to} 
                  {...prefetchOnHover(item.to)}
                >
                  <Button 
                    variant="ghost" 
                    className={cn(
                      "h-9 px-4 text-sm font-medium",
                      "text-muted-foreground hover:text-foreground",
                      "transition-colors duration-200"
                    )}
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}
              <div className="w-px h-5 bg-border mx-2" />
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-9 w-9 text-muted-foreground hover:text-foreground"
                >
                  <User className="w-4 h-4" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-9 w-9 text-muted-foreground hover:text-destructive"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/explore/universities">
                <Button 
                  variant="ghost" 
                  className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {pt("universities", "Universitetlar")}
                </Button>
              </Link>
              <Link to="/auth">
                <Button 
                  variant="ghost" 
                  className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {pt("sign_in", "Kirish")}
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button className="h-9 px-5 text-sm">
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
                { to: "/dashboard", icon: LayoutDashboard },
                { to: "/explore/universities", icon: School },
                { to: "/advisor", icon: Brain },
                { to: "/learning", icon: BookOpen },
              ].map((item) => (
                <Link key={item.to} to={item.to} {...prefetchOnHover(item.to)}>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-9 w-9 text-muted-foreground hover:text-foreground"
                  >
                    <item.icon className="w-4 h-4" />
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
                  className="h-9 w-9 text-muted-foreground hover:text-foreground"
                >
                  <User className="w-4 h-4" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-9 w-9 text-muted-foreground hover:text-destructive"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Link to="/auth?mode=signup">
              <Button className="h-9 px-4 text-xs">
                {pt("get_started", "Boshlash")}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </motion.header>
  );
}
