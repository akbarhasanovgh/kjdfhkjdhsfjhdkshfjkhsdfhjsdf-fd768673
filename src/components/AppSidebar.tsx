import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { NavLink } from "@/components/NavLink";
import edupathLogo from "@/assets/edupath-logo.png";
import icon3dCompass from "@/assets/icons/3d-compass.png";
import icon3dSparkles from "@/assets/icons/3d-sparkles.png";
import icon3dPlay from "@/assets/icons/3d-play.png";
import icon3dTarget from "@/assets/icons/3d-target.png";
import icon3dWrite from "@/assets/icons/3d-write.png";
import icon3dBoard from "@/assets/icons/3d-board.png";
import icon3dFlame from "@/assets/icons/3d-flame.png";
import icon3dSearch from "@/assets/icons/3d-search.png";
import {
  Compass,
  Sparkles,
  Gamepad2,
  ArrowUpRight,
  Search,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";

interface NavItem {
  title: string;
  url: string;
  icon3d: string;
  iconFallback: React.ElementType;
}

export function AppSidebar() {
  const { t } = useTranslation();
  const pt = usePT("nav");
  const { state } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const collapsed = state === "collapsed";

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const exploreItems: NavItem[] = [
    { title: pt("explore", "Kashf etish"), url: "/explore", icon3d: icon3dCompass, iconFallback: Compass },
  ];

  const toolsItems: NavItem[] = [
    { title: pt("advisor", t("nav.aiCoach")), url: "/advisor", icon3d: icon3dSparkles, iconFallback: Sparkles },
  ];

  const learningItems: NavItem[] = [
    { title: pt("courses", "Kurslar"), url: "/learning/courses", icon3d: icon3dPlay, iconFallback: Compass },
    { title: pt("tests", t("nav.tests")), url: "/learning/mock-tests", icon3d: icon3dTarget, iconFallback: Compass },
    { title: pt("notebook", "Insho"), url: "/learning/notebook", icon3d: icon3dWrite, iconFallback: Compass },
    { title: "Doska", url: "/learning/board", icon3d: icon3dBoard, iconFallback: Compass },
  ];

  const prepareItems: NavItem[] = [
    { title: "Tayyorgarlik", url: "/prepare", icon3d: icon3dFlame, iconFallback: Compass },
  ];

  const profileName = profile?.full_name || user?.email?.split("@")[0] || "Foydalanuvchi";
  const profileInitial = profileName.charAt(0).toUpperCase();

  const renderMenuItems = (items: NavItem[]) =>
    items.map((item) => {
      const active = isActive(item.url);
      return (
        <SidebarMenuItem key={item.url}>
          <SidebarMenuButton 
            asChild 
            isActive={active}
            tooltip={collapsed ? item.title : undefined}
          >
            <NavLink 
              to={item.url} 
              className={cn(
                "group/item flex items-center gap-3 px-3 py-2.5 relative overflow-hidden",
                "transition-all duration-200 ease-out",
                active 
                  ? "bg-foreground text-background font-black" 
                  : "text-foreground/70 hover:text-foreground hover:bg-secondary"
              )}
            >
              {/* Accent indicator */}
              {active && (
                <motion.div 
                  layoutId="activeIndicator"
                  className="absolute left-0 top-0 bottom-0 w-1 bg-accent"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              
              {/* 3D Icon */}
              <motion.div 
                className={cn(
                  "w-8 h-8 flex items-center justify-center shrink-0",
                  "transition-all duration-200"
                )}
                whileHover={{ scale: 1.15, rotate: -5 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
              >
                <img 
                  src={item.icon3d} 
                  alt="" 
                  className={cn(
                    "w-7 h-7 object-contain drop-shadow-sm",
                    active && "drop-shadow-md"
                  )}
                  loading="lazy"
                  width={28}
                  height={28}
                />
              </motion.div>
              
              {!collapsed && (
                <span className="text-sm uppercase tracking-wide font-bold">{item.title}</span>
              )}
              
              {/* Hover accent */}
              {!active && (
                <div className={cn(
                  "absolute right-0 top-0 w-0 h-full transition-all duration-200",
                  "group-hover/item:w-1",
                  "bg-accent"
                )} />
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  const renderSection = (label: string, items: NavItem[]) => (
    <SidebarGroup className="mb-1">
      <SidebarGroupLabel className={cn(
        "flex items-center gap-2 px-3 mb-2",
        "text-[10px] uppercase tracking-[0.2em] font-black text-muted-foreground"
      )}>
        {label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="space-y-0.5">
          {renderMenuItems(items)}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar 
      collapsible="offcanvas" 
      className={cn(
        "border-r-2 border-foreground",
        "bg-background",
        "transition-all duration-300 ease-out"
      )}
    >
      {/* Logo Header */}
      <SidebarHeader className="p-0 border-b-2 border-foreground">
        <Link 
          to={user ? "/explore" : "/"} 
          className="flex items-center justify-center group"
        >
          <div className={cn("p-4", collapsed && "p-3")}>
            <motion.div 
              whileHover={{ rotate: -5 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <img 
                src={edupathLogo} 
                alt="EduPath" 
                className={cn(
                  "object-contain dark:invert transition-all duration-200",
                  collapsed ? "w-8 h-8" : "w-12 h-12"
                )} 
              />
            </motion.div>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4 overflow-y-auto scrollbar-thin">
        {/* Search Button */}
        {!collapsed && (
          <div className="mb-4 px-2">
            <Link to="/search">
              <Button 
                variant="outline" 
                className={cn(
                  "w-full justify-start gap-3 h-11",
                  "border-2 border-foreground/20 hover:border-foreground",
                  "bg-secondary/50 hover:bg-secondary",
                  "transition-all duration-200",
                  "group"
                )}
              >
                <div className="w-7 h-7 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <img src={icon3dSearch} alt="" className="w-6 h-6 object-contain" width={24} height={24} />
                </div>
                <span className="text-sm font-bold">{t("common.search")}...</span>
                <kbd className={cn(
                  "ml-auto inline-flex h-5 select-none items-center gap-1 px-1.5",
                  "bg-foreground text-background",
                  "font-mono text-[10px] font-black"
                )}>
                  ⌘K
                </kbd>
              </Button>
            </Link>
          </div>
        )}

        {/* Navigation Sections */}
        {renderSection(t("nav.explore"), exploreItems)}
        {renderSection(t("nav.tools"), toolsItems)}
        {renderSection(t("nav.learning"), learningItems)}
        {renderSection("Tayyorgarlik", prepareItems)}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-0 border-t-2 border-foreground mt-auto">
        {user ? (
          <button
            onClick={() => navigate("/profile")}
            className={cn(
              "w-full flex items-center gap-3 p-4 text-left",
              "hover:bg-secondary transition-colors duration-200",
              "group cursor-pointer",
              collapsed && "justify-center p-3"
            )}
          >
            <Avatar className="h-10 w-10 border-2 border-foreground shrink-0">
              {profile?.avatar_url ? (
                <AvatarImage src={profile.avatar_url} alt={profileName} />
              ) : null}
              <AvatarFallback className="bg-accent text-accent-foreground font-black text-sm">
                {profileInitial}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-black truncate">{profileName}</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider truncate">
                  Profil
                </span>
              </div>
            )}
          </button>
        ) : (
          <div className="p-4">
            {!collapsed ? (
              <Link to="/auth" className="w-full">
                <Button className={cn(
                  "w-full font-black uppercase tracking-wide",
                  "bg-foreground text-background",
                  "border-2 border-foreground",
                  "hover:bg-accent hover:border-accent",
                  "transition-all duration-200",
                  "group relative overflow-hidden"
                )}>
                  <div className="absolute inset-0 bg-accent translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
                  <span className="relative z-10 flex items-center">
                    {t("nav.login")}
                    <ArrowUpRight className="w-4 h-4 ml-2" />
                  </span>
                </Button>
              </Link>
            ) : (
              <div className="flex justify-center">
                <div className="w-8 h-8 bg-accent rounded-sm" />
              </div>
            )}
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
