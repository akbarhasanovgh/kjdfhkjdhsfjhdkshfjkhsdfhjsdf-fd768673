import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { NavLink } from "@/components/NavLink";
import edupathLogo from "@/assets/edupath-logo.png";
import {
  Building2,
  Award,
  Lightbulb,
  Notebook,
  Bot,
  User,
  LayoutDashboard,
  Search,
  ClipboardCheck,
  Gamepad2,
  ArrowUpRight,
  BookOpen,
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

// Color accent for each section - Bauhaus palette
const sectionColors = {
  explore: "bg-blue-brand",
  tools: "bg-pink-brand",
  learning: "bg-green-brand",
  interactive: "bg-coral",
  upgrade: "bg-yellow-brand",
  account: "bg-accent",
};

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

  const exploreItems = [
    { title: pt("explore", "Tadqiqot"), url: "/explore", icon: Building2 },
  ];

  const toolsItems = [
    { title: pt("advisor", t("nav.aiCoach")), url: "/advisor", icon: Bot },
  ];

  const learningItems = [
    { title: pt("tests", t("nav.tests")), url: "/learning/mock-tests", icon: ClipboardCheck },
    { title: pt("notebook", t("nav.notebook")), url: "/learning/notebook", icon: Notebook },
  ];

  const interactiveItems = [
    { title: "Interaktiv", url: "/interactive", icon: Gamepad2 },
  ];

  const profileName = profile?.full_name || user?.email?.split("@")[0] || "Foydalanuvchi";
  const profileInitial = profileName.charAt(0).toUpperCase();

  const renderMenuItems = (items: typeof exploreItems, accentColor: string) =>
    items.map((item, index) => {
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
              {/* Geometric accent indicator */}
              {active && (
                <motion.div 
                  layoutId="activeIndicator"
                  className={cn("absolute left-0 top-0 bottom-0 w-1", accentColor)}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              
              {/* Icon container */}
              <div className={cn(
                "w-8 h-8 flex items-center justify-center shrink-0 transition-all duration-200",
                active ? "bg-background/20" : "bg-secondary group-hover/item:bg-foreground/5",
                "border border-foreground/10"
              )}>
                <item.icon className="h-4 w-4 shrink-0" />
              </div>
              
              {!collapsed && (
                <span className="text-sm uppercase tracking-wide font-bold">{item.title}</span>
              )}
              
              {/* Hover geometric accent */}
              {!active && (
                <div className={cn(
                  "absolute right-0 top-0 w-0 h-full transition-all duration-200",
                  "group-hover/item:w-1",
                  accentColor
                )} />
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  const renderSection = (
    label: string, 
    items: typeof exploreItems, 
    colorKey: keyof typeof sectionColors
  ) => (
    <SidebarGroup className="mb-1">
      <SidebarGroupLabel className={cn(
        "flex items-center gap-2 px-3 mb-2",
        "text-[10px] uppercase tracking-[0.2em] font-black text-muted-foreground"
      )}>
        {/* Geometric label accent */}
        <div className={cn("w-2 h-2", sectionColors[colorKey])} />
        {label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="space-y-0.5">
          {renderMenuItems(items, sectionColors[colorKey])}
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
          to="/" 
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
                <div className="w-6 h-6 bg-yellow-brand/20 flex items-center justify-center group-hover:bg-yellow-brand transition-colors">
                  <Search className="h-3.5 w-3.5" />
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
        {renderSection(t("nav.explore"), exploreItems, "explore")}
        {renderSection(t("nav.tools"), toolsItems, "tools")}
        {renderSection(t("nav.learning"), learningItems, "learning")}
        {renderSection("INTERAKTIV", interactiveItems, "interactive")}
        
      </SidebarContent>

      {/* Bauhaus Footer */}
      <SidebarFooter className="p-0 border-t-2 border-foreground mt-auto">
        {user ? (
          <button
            onClick={() => navigate("/profile")}
            className={cn(
              "w-full flex items-center gap-3 p-3 text-left",
              "hover:bg-secondary transition-colors duration-200",
              "group cursor-pointer",
              collapsed && "justify-center"
            )}
          >
            <Avatar className="h-9 w-9 border-2 border-foreground shrink-0">
              {profile?.avatar_url ? (
                <AvatarImage src={profile.avatar_url} alt={profileName} />
              ) : null}
              <AvatarFallback className="bg-coral text-background font-black text-sm">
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
                  "hover:bg-coral hover:border-coral",
                  "transition-all duration-200",
                  "group relative overflow-hidden"
                )}>
                  <div className="absolute inset-0 bg-coral translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
                  <span className="relative z-10 flex items-center">
                    {t("nav.login")}
                    <ArrowUpRight className="w-4 h-4 ml-2" />
                  </span>
                </Button>
              </Link>
            ) : (
              <div className="flex justify-center">
                <div className="grid grid-cols-2 gap-0.5 w-6 h-6">
                  <div className="bg-coral" />
                  <div className="bg-blue-brand" />
                  <div className="bg-yellow-brand" />
                  <div className="bg-foreground" />
                </div>
              </div>
            )}
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
