import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { NavLink } from "@/components/NavLink";
import {
  GraduationCap,
  Building2,
  Award,
  Lightbulb,
  Notebook,
  Bot,
  User,
  LayoutDashboard,
  Search,
  ClipboardCheck,
  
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
import { Button } from "./ui/button";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

// Color accent for each section - Bauhaus palette
const sectionColors = {
  explore: "bg-blue-brand",
  tools: "bg-coral",
  learning: "bg-green-brand",
  upgrade: "bg-yellow-brand",
  account: "bg-pink-brand",
};

export function AppSidebar() {
  const { t } = useTranslation();
  const pt = usePT("nav");
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const exploreItems = [
    { title: pt("universities", t("nav.universities")), url: "/explore/universities", icon: Building2 },
    
    { title: pt("extracurriculars", t("nav.extracurriculars")), url: "/explore/extracurriculars", icon: Lightbulb },
    { title: pt("scholarships", t("nav.scholarships")), url: "/explore/scholarships", icon: Award },
  ];

  const toolsItems = [
    { title: pt("advisor", t("nav.aiCoach")), url: "/advisor", icon: Bot },
  ];

  const learningItems = [
    { title: pt("learn", t("nav.learning")), url: "/learning", icon: BookOpen },
    { title: pt("tests", t("nav.tests")), url: "/learning/mock-tests", icon: ClipboardCheck },
    { title: pt("notebook", t("nav.notebook")), url: "/learning/notebook", icon: Notebook },
  ];

  const accountItems = [
    { title: pt("dashboard", t("nav.dashboard")), url: "/dashboard", icon: LayoutDashboard },
    { title: pt("profile", t("nav.profile")), url: "/profile", icon: User },
  ];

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
      {/* Bauhaus Logo Header */}
      <SidebarHeader className="p-0 border-b-2 border-foreground">
        <Link 
          to="/" 
          className="flex items-center group relative overflow-hidden"
        >
          {/* Geometric background pattern */}
          <div className="absolute inset-0 opacity-[0.03]">
            <div className="absolute top-0 left-0 w-1/2 h-full bg-coral" />
            <div className="absolute top-0 right-0 w-1/2 h-full bg-blue-brand" />
          </div>
          
          <div className="flex items-center gap-3 p-5 relative z-10">
            {/* Logo with geometric composition */}
            <div className="relative">
              <motion.div 
                className={cn(
                  "w-11 h-11",
                  "bg-foreground",
                  "flex items-center justify-center shrink-0",
                  "border-2 border-foreground"
                )}
                whileHover={{ rotate: -5 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <GraduationCap className="w-5 h-5 text-background" />
              </motion.div>
              
              {/* Decorative corner accents */}
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-coral" />
              <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-blue-brand" />
            </div>
            
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-black text-xl tracking-tight uppercase leading-none">
                  EduPath
                </span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-[0.25em] mt-0.5 font-bold">
                   Ta'lim platformasi
                </span>
              </div>
            )}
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
        
        
        {user && renderSection(t("nav.account"), accountItems, "account")}
      </SidebarContent>

      {/* Bauhaus Footer */}
      <SidebarFooter className="p-4 border-t-2 border-foreground mt-auto">
        {!user && !collapsed && (
          <Link to="/auth" className="w-full">
            <Button className={cn(
              "w-full font-black uppercase tracking-wide",
              "bg-foreground text-background",
              "border-2 border-foreground",
              "hover:bg-coral hover:border-coral",
              "transition-all duration-200",
              "group relative overflow-hidden"
            )}>
              {/* Geometric hover effect */}
              <div className="absolute inset-0 bg-coral translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
              <span className="relative z-10 flex items-center">
                {t("nav.login")}
                <ArrowUpRight className="w-4 h-4 ml-2" />
              </span>
            </Button>
          </Link>
        )}
        
        {/* Decorative Bauhaus composition */}
        {collapsed && (
          <div className="flex justify-center">
            <div className="grid grid-cols-2 gap-0.5 w-6 h-6">
              <div className="bg-coral" />
              <div className="bg-blue-brand" />
              <div className="bg-yellow-brand" />
              <div className="bg-foreground" />
            </div>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
