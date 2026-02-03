import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  CreditCard,
  ArrowUpRight,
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
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const exploreItems = [
    { title: t("nav.universities"), url: "/explore/universities", icon: Building2 },
    { title: t("nav.majors"), url: "/explore/majors", icon: GraduationCap },
    { title: t("nav.extracurriculars"), url: "/explore/extracurriculars", icon: Lightbulb },
    { title: t("nav.scholarships"), url: "/explore/scholarships", icon: Award },
  ];

  const toolsItems = [
    { title: t("nav.aiCoach"), url: "/advisor", icon: Bot },
  ];

  const learningItems = [
    { title: "Learn", url: "/learning", icon: GraduationCap },
    { title: "Tests", url: "/learning/mock-tests", icon: ClipboardCheck },
    { title: t("nav.notebook"), url: "/learning/notebook", icon: Notebook },
  ];

  const contentItems = [
    { title: "Pricing", url: "/pricing", icon: CreditCard },
  ];

  const accountItems = [
    { title: t("nav.dashboard"), url: "/dashboard", icon: LayoutDashboard },
    { title: t("nav.profile"), url: "/profile", icon: User },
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
                "flex items-center gap-3 px-3 py-2.5",
                "transition-all duration-200 ease-out",
                active 
                  ? "bg-foreground text-background font-bold" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && (
                <span className="text-sm uppercase tracking-wide">{item.title}</span>
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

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
      <SidebarHeader className="p-5 border-b-2 border-foreground">
        <Link 
          to="/" 
          className="flex items-center gap-3 group"
        >
          <div className={cn(
            "w-10 h-10",
            "bg-foreground",
            "flex items-center justify-center shrink-0",
            "transition-transform duration-200",
            "group-hover:rotate-[-5deg]"
          )}>
            <GraduationCap className="w-5 h-5 text-background" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-black text-lg tracking-tight uppercase">
                EduPath
              </span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider -mt-0.5">
                Your Future
              </span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4">
        {/* Search Button */}
        {!collapsed && (
          <div className="mb-4">
            <Link to="/search">
              <Button 
                variant="outline" 
                className={cn(
                  "w-full justify-start gap-3 h-11",
                  "transition-all duration-200"
                )}
              >
                <Search className="h-4 w-4" />
                <span className="text-sm">{t("common.search")}...</span>
                <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 border-2 border-foreground/20 bg-secondary px-1.5 font-mono text-[10px] font-bold text-muted-foreground">
                  ⌘K
                </kbd>
              </Button>
            </Link>
          </div>
        )}

        {/* Explore Section */}
        <SidebarGroup className="mb-2">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest font-black text-muted-foreground/60 px-3 mb-2">
            {t("nav.explore")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {renderMenuItems(exploreItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* AI Tools Section */}
        <SidebarGroup className="mb-2">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest font-black text-muted-foreground/60 px-3 mb-2">
            {t("nav.tools")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {renderMenuItems(toolsItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Learning Section */}
        <SidebarGroup className="mb-2">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest font-black text-muted-foreground/60 px-3 mb-2">
            {t("nav.learning")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {renderMenuItems(learningItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Level Up Section */}
        <SidebarGroup className="mb-2">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest font-black text-muted-foreground/60 px-3 mb-2">
            Upgrade
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {renderMenuItems(contentItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Account Section */}
        {user && (
          <SidebarGroup className="mb-2">
            <SidebarGroupLabel className="text-[10px] uppercase tracking-widest font-black text-muted-foreground/60 px-3 mb-2">
              {t("nav.account")}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                {renderMenuItems(accountItems)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-4 border-t-2 border-foreground mt-auto">
        {!user && !collapsed && (
          <Link to="/auth" className="w-full">
            <Button className="w-full">
              {t("nav.login")}
              <ArrowUpRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
