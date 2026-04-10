import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import icon3dCompass from "@/assets/icons/3d-compass.png";
import icon3dSparkles from "@/assets/icons/3d-sparkles.png";
import icon3dPlay from "@/assets/icons/3d-play.png";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { usePT } from "@/hooks/usePlatformTexts";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";

interface NavItem {
  icon3d?: string;
  labelKey: string;
  defaultLabel: string;
  path: string;
  color: string;
  isProfile?: boolean;
}

const navItemsConfig: NavItem[] = [
  { icon3d: icon3dCompass, labelKey: "explore", defaultLabel: "Kashf etish", path: "/explore", color: "bg-coral" },
  { icon3d: icon3dSparkles, labelKey: "advisor", defaultLabel: "AI Ustoz", path: "/advisor", color: "bg-pink-brand" },
  { icon3d: icon3dPlay, labelKey: "learn", defaultLabel: "O'rganish", path: "/learning", color: "bg-accent" },
  { labelKey: "profile", defaultLabel: "Profil", path: "/profile", color: "bg-yellow-brand", isProfile: true },
];

function MobileBottomNavComponent() {
  const location = useLocation();
  const { user } = useAuth();
  const { profile } = useProfile();
  const pt = usePT("nav");

  if (!user) return null;

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  const profileName = profile?.full_name || user?.email?.split("@")[0] || "U";
  const profileInitial = profileName.charAt(0).toUpperCase();

  return (
    <nav 
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50",
        "md:hidden",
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
              
              {item.isProfile ? (
                <motion.div
                  whileTap={{ scale: 0.85, rotate: -8 }}
                  transition={{ type: "spring", stiffness: 500, damping: 15 }}
                >
                  <Avatar className={cn(
                    "h-10 w-10 transition-all duration-200",
                    active 
                      ? "border-2 border-foreground ring-2 ring-coral/40" 
                      : "border border-foreground/20"
                  )}>
                    {profile?.avatar_url ? (
                      <AvatarImage src={profile.avatar_url} alt={profileName} />
                    ) : null}
                    <AvatarFallback className="bg-coral text-background font-black text-xs">
                      {profileInitial}
                    </AvatarFallback>
                  </Avatar>
                </motion.div>
              ) : (
                <motion.div 
                  className={cn(
                    "w-10 h-10 flex items-center justify-center",
                    "transition-all duration-200",
                  )}
                  whileTap={{ scale: 0.85 }}
                >
                  {item.icon3d && (
                    <img 
                      src={item.icon3d} 
                      alt="" 
                      className={cn(
                        "w-7 h-7 object-contain transition-all duration-200",
                        active ? "drop-shadow-md scale-110" : "opacity-60 grayscale-[30%]"
                      )}
                      width={28}
                      height={28}
                    />
                  )}
                </motion.div>
              )}
              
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
