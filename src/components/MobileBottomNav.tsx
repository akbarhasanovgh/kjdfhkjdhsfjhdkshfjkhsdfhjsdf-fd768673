import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Building2, Bot, BookOpen, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { usePT } from "@/hooks/usePlatformTexts";

interface NavItem {
  icon: React.ElementType;
  labelKey: string;
  defaultLabel: string;
  path: string;
  accent: string;
}

const navItemsConfig: NavItem[] = [
  { icon: Building2, labelKey: "explore", defaultLabel: "Tadqiqot", path: "/explore", accent: "hsl(215, 100%, 50%)" },
  { icon: Bot, labelKey: "advisor", defaultLabel: "AI Ustoz", path: "/advisor", accent: "hsl(280, 70%, 55%)" },
  { icon: BookOpen, labelKey: "learn", defaultLabel: "O'rganish", path: "/learning", accent: "hsl(var(--success))" },
  { icon: User, labelKey: "profile", defaultLabel: "Profil", path: "/profile", accent: "hsl(var(--accent))" },
];

function MobileBottomNavComponent() {
  const location = useLocation();
  const { user } = useAuth();
  const pt = usePT("nav");

  if (!user) return null;

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background/80 backdrop-blur-2xl border-t border-border/50 safe-area-bottom">
      <div className="flex items-stretch justify-around h-14 max-w-md mx-auto">
        {navItemsConfig.map((item) => {
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-0.5 relative py-1.5",
                "transition-all duration-200 active:scale-95",
                active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {active && (
                <motion.div
                  layoutId="bottomNavDot"
                  className="absolute top-1 w-1 h-1 rounded-full"
                  style={{ backgroundColor: item.accent }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200",
                active ? "bg-foreground text-background" : "text-muted-foreground"
              )}>
                <item.icon className="w-[18px] h-[18px]" />
              </div>
              <span className={cn(
                "text-[10px] font-medium transition-all",
                active ? "text-foreground font-semibold" : "text-muted-foreground"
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
