import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Languages, Target, BookText } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { usePT } from "@/hooks/usePlatformTexts";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";
import { CustomIcon } from "@/components/CustomIcon";
import type { IconKey } from "@/hooks/useCustomIcons";

interface NavItem {
  icon?: React.ElementType;
  iconKey?: IconKey;
  labelKey: string;
  defaultLabel: string;
  path: string;
  isProfile?: boolean;
}

const navItemsConfig: NavItem[] = [
  { icon: Languages, iconKey: "nav.vocabulary", labelKey: "vocabulary", defaultLabel: "Lug'at", path: "/learning/vocabulary" },
  { icon: Target, iconKey: "nav.tests", labelKey: "tests", defaultLabel: "Testlar", path: "/learning/mock-tests" },
  { icon: BookText, iconKey: "nav.stories", labelKey: "stories", defaultLabel: "Hikoyalar", path: "/learning/stories" },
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
                <span
                  className={cn(
                    "relative z-10 inline-flex items-center justify-center h-8 w-12 rounded-full transition-colors duration-200",
                    active && "bg-foreground/[0.08]"
                  )}
                >
                  {item.icon && item.iconKey && (
                    <CustomIcon
                      iconKey={item.iconKey}
                      fallback={item.icon as any}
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
