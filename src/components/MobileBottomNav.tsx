import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, 
  Building2, 
  Bot, 
  BookOpen, 
  User 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { usePT } from "@/hooks/usePlatformTexts";

interface NavItem {
  icon: React.ElementType;
  labelKey: string;
  defaultLabel: string;
  path: string;
  color: string;
}

const navItemsConfig: NavItem[] = [
  { icon: LayoutDashboard, labelKey: "dashboard", defaultLabel: "Bosh", path: "/dashboard", color: "bg-blue-brand" },
  { icon: Building2, labelKey: "universities", defaultLabel: "Uni", path: "/explore/universities", color: "bg-coral" },
  { icon: Bot, labelKey: "advisor", defaultLabel: "AI Ustoz", path: "/advisor", color: "bg-pink-brand" },
  { icon: BookOpen, labelKey: "learn", defaultLabel: "O'rganish", path: "/learning", color: "bg-green-brand" },
  { icon: User, labelKey: "profile", defaultLabel: "Profil", path: "/profile", color: "bg-yellow-brand" },
];

function MobileBottomNavComponent() {
  const location = useLocation();
  const { user } = useAuth();
  const pt = usePT("nav");

  // Don't show if not logged in
  if (!user) return null;

  // Check if current path matches
  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  return (
    <nav 
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50",
        "md:hidden", // Only show on mobile
        "bg-background/95 backdrop-blur-xl",
        "border-t-2 border-foreground",
        "safe-area-bottom"
      )}
    >
      <div className="flex items-stretch justify-around h-16">
        {navItemsConfig.map((item) => {
          const active = isActive(item.path);
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-0.5",
                "relative py-2 px-1",
                "transition-all duration-200",
                "active:scale-95",
                active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {/* Active indicator - geometric block */}
              {active && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className={cn(
                    "absolute top-0 left-1/2 -translate-x-1/2",
                    "w-8 h-1",
                    item.color
                  )}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              
              {/* Icon container */}
              <div className={cn(
                "w-10 h-10 flex items-center justify-center",
                "transition-all duration-200",
                active && cn("border-2 border-foreground", item.color)
              )}>
                <item.icon className={cn(
                  "w-5 h-5",
                  active && "text-white"
                )} />
              </div>
              
              {/* Label */}
              <span className={cn(
                "text-[10px] font-bold uppercase tracking-wide",
                "transition-all duration-200",
                active && "text-foreground"
              )}>
                {pt(item.labelKey, item.defaultLabel)}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export const MobileBottomNav = memo(MobileBottomNavComponent);
