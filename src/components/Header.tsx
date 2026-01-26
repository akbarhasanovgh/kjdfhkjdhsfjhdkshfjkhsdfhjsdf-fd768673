import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { usePrefetch } from "@/hooks/usePrefetch";
import { motion } from "framer-motion";
import { GraduationCap, LogOut, User, CreditCard, School, Brain, BookOpen, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function Header() {
  const { user, signOut } = useAuth();
  const { prefetchOnHover } = usePrefetch();

  // Mobile quick nav items - always visible on mobile for logged-in users
  const mobileQuickNav = [
    { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/explore/universities", icon: School, label: "Universities" },
    { to: "/advisor", icon: Brain, label: "AI Advisor" },
    { to: "/learning/courses", icon: BookOpen, label: "Courses" },
  ];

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
          <span className="font-bold text-base sm:text-lg tracking-tight hidden xs:inline">EduPath</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              {/* Mobile Quick Navigation - Icon buttons */}
              <TooltipProvider delayDuration={0}>
                <div className="flex items-center gap-0.5 md:hidden">
                  {mobileQuickNav.map((item) => (
                    <Tooltip key={item.to}>
                      <TooltipTrigger asChild>
                        <Link to={item.to} {...prefetchOnHover(item.to)}>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 touch-manipulation"
                          >
                            <item.icon className="w-5 h-5" />
                          </Button>
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-xs">
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              </TooltipProvider>

              {/* Desktop Navigation - Text buttons */}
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
              <Link to="/pricing" {...prefetchOnHover("/pricing")}>
                <Button variant="ghost" size="sm" className="hidden md:inline-flex min-h-[40px]">
                  <CreditCard className="w-4 h-4 mr-1.5" />
                  Pricing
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
              {/* Mobile Quick Access for non-logged in users */}
              <TooltipProvider delayDuration={0}>
                <div className="flex items-center gap-0.5 sm:hidden">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Link to="/explore/universities">
                        <Button variant="ghost" size="icon" className="h-10 w-10 touch-manipulation">
                          <School className="w-5 h-5" />
                        </Button>
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">
                      Universities
                    </TooltipContent>
                  </Tooltip>
                </div>
              </TooltipProvider>

              <Link to="/pricing" {...prefetchOnHover("/pricing")}>
                <Button variant="ghost" size="sm" className="min-h-[40px] px-2 sm:px-4 text-sm">
                  Pricing
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="ghost" size="sm" className="min-h-[40px] px-2 sm:px-4 text-sm hidden xs:inline-flex">
                  Sign In
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button size="sm" className="shadow-md shadow-accent/20 min-h-[40px] px-3 sm:px-4 text-sm">
                  <span className="hidden xs:inline">Get Started</span>
                  <span className="xs:hidden">Start</span>
                </Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </motion.header>
  );
}
