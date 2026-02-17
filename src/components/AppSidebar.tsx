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

  const renderMenuItems = (items: typeof exploreItems) =>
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
                "group/item flex items-center gap-3 px-3 py-2 rounded-lg relative",
                "transition-all duration-200 ease-out",
                active 
                  ? "bg-secondary text-foreground font-semibold" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              )}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && (
                <span className="text-sm">{item.title}</span>
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  const renderSection = (
    label: string, 
    items: typeof exploreItems
  ) => (
    <SidebarGroup className="mb-2">
      <SidebarGroupLabel className={cn(
        "px-3 mb-1",
        "text-xs uppercase tracking-wider font-semibold text-muted-foreground/70"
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
        "border-r border-border",
        "bg-background",
        "transition-all duration-300 ease-out"
      )}
    >
      {/* Logo Header */}
      <SidebarHeader className="p-0 border-b border-border">
        <Link 
          to="/" 
          className="flex items-center gap-3 p-5 hover:bg-secondary/40 transition-colors"
        >
          <div className={cn(
            "w-9 h-9 rounded-xl",
            "bg-teal-brand",
            "flex items-center justify-center shrink-0"
          )}>
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight leading-none">
                EduPath
              </span>
              <span className="text-[11px] text-muted-foreground mt-0.5">
                Ta'lim platformasi
              </span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 overflow-y-auto scrollbar-thin">
        {/* Search Button */}
        {!collapsed && (
          <div className="mb-4">
            <Link to="/search">
              <Button 
                variant="outline" 
                className={cn(
                  "w-full justify-start gap-3 h-10 rounded-lg",
                  "border-border hover:border-border",
                  "bg-secondary/50 hover:bg-secondary",
                  "text-muted-foreground",
                  "transition-all duration-200"
                )}
              >
                <Search className="h-4 w-4" />
                <span className="text-sm">{t("common.search")}...</span>
                <kbd className={cn(
                  "ml-auto inline-flex h-5 select-none items-center gap-1 px-1.5 rounded",
                  "bg-muted text-muted-foreground",
                  "font-mono text-[10px] font-medium"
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
        {user && renderSection(t("nav.account"), accountItems)}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-4 border-t border-border mt-auto">
        {!user && !collapsed && (
          <Link to="/auth" className="w-full">
            <Button className="w-full">
              {t("nav.login")}
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
