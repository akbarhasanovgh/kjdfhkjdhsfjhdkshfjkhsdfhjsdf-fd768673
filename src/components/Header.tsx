import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { motion } from "framer-motion";
import { GraduationCap, LogOut, User, CreditCard, School, Brain, BookOpen, LayoutDashboard, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50",
        "glass border-b border-border/30",
        "safe-area-inset"
      )}
    >
      <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "w-10 h-10 rounded-2xl",
              "bg-gradient-to-br from-foreground to-foreground/80",
              "flex items-center justify-center",
              "shadow-lg shadow-foreground/10",
              "transition-shadow duration-300",
              "group-hover:shadow-xl group-hover:shadow-foreground/15"
            )}
          >
            <GraduationCap className="w-5 h-5 text-background" />
          </motion.div>
          <span className="font-semibold text-lg tracking-tight hidden sm:inline">
            EduPath
          </span>
        </Link>

        {/* Navigation */}
        <nav className="flex items-center gap-1">
          {user ? (
            <>
              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center gap-1">
                <Link to="/dashboard" {...prefetchOnHover("/dashboard")}>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Dashboard
                  </Button>
                </Link>
                <Link to="/explore/universities" {...prefetchOnHover("/explore/universities")}>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Universities
                  </Button>
                </Link>
                <Link to="/advisor" {...prefetchOnHover("/advisor")}>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    AI Coach
                  </Button>
                </Link>
                <Link to="/pricing" {...prefetchOnHover("/pricing")}>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Pricing
                  </Button>
                </Link>
              </div>

              {/* Mobile Quick Nav */}
              <div className="flex md:hidden items-center gap-0.5">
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
                      className="h-10 w-10 text-muted-foreground hover:text-foreground"
                    >
                      <item.icon className="w-5 h-5" />
                    </Button>
                  </Link>
                ))}
              </div>

              {/* Divider */}
              <div className="hidden md:block w-px h-5 bg-border mx-2" />

              {/* User Actions */}
              <Link to="/profile" {...prefetchOnHover("/profile")}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 text-muted-foreground hover:text-foreground"
                >
                  <User className="w-5 h-5" />
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={signOut} 
                className="h-10 w-10 text-muted-foreground hover:text-destructive"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <>
              {/* Guest Navigation */}
              <Link to="/explore/universities" className="hidden sm:block">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Universities
                </Button>
              </Link>
              <Link to="/pricing" {...prefetchOnHover("/pricing")}>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Pricing
                </Button>
              </Link>
              <Link to="/auth" className="hidden xs:block">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="h-9 px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Sign In
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button 
                    size="sm" 
                    className={cn(
                      "h-9 px-5 text-sm font-medium",
                      "bg-foreground text-background",
                      "hover:bg-foreground/90",
                      "shadow-lg shadow-foreground/10",
                      "transition-all duration-200"
                    )}
                  >
                    Get Started
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </motion.div>
              </Link>
            </>
          )}
        </nav>
      </div>
    </motion.header>
  );
}