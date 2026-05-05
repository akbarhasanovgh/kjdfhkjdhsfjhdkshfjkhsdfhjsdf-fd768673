import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Compass, Bot, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { usePT } from "@/hooks/usePlatformTexts";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";

interface NavItem {
  icon?: React.ElementType;
  labelKey: string;
  defaultLabel: string;
  path: string;
  isProfile?: boolean;
}

const navItemsConfig: NavItem[] = [
  { icon: Compass, labelKey: "explore", defaultLabel: "Kashf etish", path: "/explore" },
  { icon: Bot, labelKey: "advisor", defaultLabel: "AI Ustoz", path: "/advisor" },
  { icon: Play, labelKey: "learn", defaultLabel: "O'rganish", path: "/learning" },
  { labelKey: "profile", defaultLabel: "Profil", path: "/profile", isProfile: true },
];

function MobileBottomNavComponent() {
  const location = useLocation();
  const { user } = useAuth();
  const { profile } = useProfile();
  const pt = usePT("nav");

  if (!user) return null;

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  const profileName = profile?.full_name || user?.email?.split("@")[0] || "U";
  const profileInitial = profileName.charAt(0).toUpperCase();

  return (
    <nav
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 md:hidden",
        "bg-background/80 backdrop-blur-2xl",
        "border-t border-border/60",
        "safe-area-bottom"
      )}
      aria-label="Asosiy navigatsiya"
    >
      <div className="flex items-stretch justify-around h-16 max-w-screen-sm mx-auto px-1">
        {navItemsConfig.map((item) => {
          const active = isActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex-1 flex flex-col items-center justify-center gap-0.5",
                "min-w-[44px] min-h-[44px] py-1.5 px-1 rounded-2xl",
                "transition-colors duration-200 active:scale-[0.96]",
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {/* Refined active pill — perfectly centered behind icon */}
              {active && !item.isProfile && (
                <motion.div
                  layoutId="bottomNavPill"
                  className="absolute top-1.5 left-1/2 -translate-x-1/2 h-8 w-12 rounded-full bg-foreground/[0.07]"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}

              {item.isProfile ? (
                <motion.div
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="relative"
                >
                  <Avatar
                    className={cn(
                      "h-7 w-7 transition-all duration-200",
                      active && "ring-2 ring-accent ring-offset-2 ring-offset-background"
                    )}
                  >
                    {profile?.avatar_url ? (
                      <AvatarImage src={profile.avatar_url} alt={profileName} />
                    ) : null}
                    <AvatarFallback className="bg-accent text-accent-foreground font-semibold text-[11px]">
                      {profileInitial}
                    </AvatarFallback>
                  </Avatar>
                </motion.div>
              ) : (
                <span className="relative z-10 flex items-center justify-center">
                  {item.icon && (
                    <item.icon
                      className={cn(
                        "transition-all duration-200",
                        active ? "w-[22px] h-[22px]" : "w-5 h-5"
                      )}
                      strokeWidth={active ? 2.4 : 2}
                    />
                  )}
                </span>
              )}

              <span
                className={cn(
                  "relative z-10 text-[10px] tracking-tight leading-none mt-0.5",
                  "transition-all duration-200",
                  active ? "font-semibold text-foreground" : "font-medium"
                )}
              >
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
