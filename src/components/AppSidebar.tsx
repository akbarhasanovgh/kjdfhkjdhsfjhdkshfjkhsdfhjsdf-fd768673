import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { NavLink } from "@/components/NavLink";
import {
  GraduationCap,
  Building2,
  Briefcase,
  Award,
  Lightbulb,
  Notebook,
  Bot,
  User,
  LayoutDashboard,
  Search,
  Users,
  FileText,
  Headphones,
  ClipboardCheck,
  Languages,
  PlayCircle,
  Sparkles,
  ChevronDown,
  CreditCard,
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useState } from "react";

export function AppSidebar() {
  const { t } = useTranslation();
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";
  const [studyHubOpen, setStudyHubOpen] = useState(true);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const exploreItems = [
    { title: t("nav.universities"), url: "/explore/universities", icon: Building2 },
    { title: t("nav.majors"), url: "/explore/majors", icon: GraduationCap },
    { title: t("nav.scholarships"), url: "/explore/scholarships", icon: Award },
    { title: t("nav.internships"), url: "/explore/internships", icon: Briefcase },
    { title: t("nav.mates"), url: "/explore/mates", icon: Users },
  ];

  const toolsItems = [
    { title: t("nav.advisor"), url: "/advisor", icon: Bot },
    { title: t("nav.extracurriculars"), url: "/extracurriculars", icon: Lightbulb },
  ];

  // Study Hub with sub-items
  const studyHubSubItems = [
    { title: "Courses", url: "/learning/study", icon: PlayCircle },
    { title: "Podcasts", url: "/podcasts", icon: Headphones },
    { title: "Dictionary", url: "/learning/dictionary", icon: Languages },
  ];

  const learningItems = [
    { title: "Mock Tests", url: "/learning/mock-tests", icon: ClipboardCheck },
    { title: t("nav.notebook"), url: "/learning/notebook", icon: Notebook },
  ];

  const contentItems = [
    { title: t("nav.blog"), url: "/blog", icon: FileText },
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
                "flex items-center gap-3 transition-all duration-200",
                "hover:translate-x-0.5",
                active && "font-medium"
              )}
            >
              <div className={cn(
                "flex items-center justify-center shrink-0 transition-all duration-200",
                active && "text-accent"
              )}>
                <item.icon className="h-4 w-4" />
              </div>
              {!collapsed && (
                <span className="truncate">{item.title}</span>
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  const isStudyHubActive = isActive("/learning/study") || isActive("/podcasts") || isActive("/learning/dictionary");

  return (
    <Sidebar 
      collapsible="icon" 
      className={cn(
        "border-r border-border/50",
        "bg-gradient-to-b from-sidebar to-sidebar/95",
        "transition-all duration-300 ease-out"
      )}
    >
      {/* Logo Header */}
      <SidebarHeader className="p-4 border-b border-border/30">
        <Link 
          to="/" 
          className={cn(
            "flex items-center gap-3 group",
            "transition-all duration-200"
          )}
        >
          <div className={cn(
            "relative w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent/80",
            "flex items-center justify-center shrink-0",
            "shadow-md shadow-accent/20",
            "transition-all duration-300",
            "group-hover:shadow-lg group-hover:shadow-accent/30",
            "group-hover:scale-105"
          )}>
            <GraduationCap className="w-5 h-5 text-accent-foreground" />
            <Sparkles className="absolute -top-1 -right-1 w-3 h-3 text-accent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight text-foreground">
                EduPath
              </span>
              <span className="text-[10px] text-muted-foreground -mt-0.5">
                Your Future Starts Here
              </span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {/* Search Button */}
        {!collapsed && (
          <div className="px-2 py-3">
            <Link to="/search">
              <Button 
                variant="outline" 
                className={cn(
                  "w-full justify-start gap-3 h-10",
                  "border-border/50 bg-background/50",
                  "text-muted-foreground",
                  "hover:bg-accent/5 hover:text-accent hover:border-accent/30",
                  "transition-all duration-200"
                )}
              >
                <Search className="h-4 w-4" />
                <span>{t("common.search")}...</span>
                <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-border/50 bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                  <span className="text-xs">⌘</span>K
                </kbd>
              </Button>
            </Link>
          </div>
        )}

        {/* Explore Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1">
            {t("nav.explore")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {renderMenuItems(exploreItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* AI Tools Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1">
            {t("nav.tools")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {renderMenuItems(toolsItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Learning Section with Study Hub */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1">
            {t("nav.learning")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {/* Study Hub with collapsible sub-menu */}
              {collapsed ? (
                <SidebarMenuItem>
                  <SidebarMenuButton 
                    asChild 
                    isActive={isStudyHubActive}
                    tooltip="Study Hub"
                  >
                    <NavLink 
                      to="/learning/study" 
                      className={cn(
                        "flex items-center gap-3 transition-all duration-200",
                        "hover:translate-x-0.5",
                        isStudyHubActive && "font-medium"
                      )}
                    >
                      <div className={cn(
                        "flex items-center justify-center shrink-0 transition-all duration-200",
                        isStudyHubActive && "text-accent"
                      )}>
                        <GraduationCap className="h-4 w-4" />
                      </div>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : (
                <Collapsible open={studyHubOpen} onOpenChange={setStudyHubOpen}>
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton 
                        className={cn(
                          "flex items-center gap-3 w-full transition-all duration-200",
                          "hover:translate-x-0.5",
                          isStudyHubActive && "font-medium bg-accent/10"
                        )}
                      >
                        <div className={cn(
                          "flex items-center justify-center shrink-0 transition-all duration-200",
                          isStudyHubActive && "text-accent"
                        )}>
                          <GraduationCap className="h-4 w-4" />
                        </div>
                        <span className="truncate flex-1 text-left">Study Hub</span>
                        <ChevronDown className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          studyHubOpen && "rotate-180"
                        )} />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pl-4 mt-1 space-y-0.5">
                      {studyHubSubItems.map((item) => {
                        const active = isActive(item.url);
                        return (
                          <SidebarMenuButton
                            key={item.url}
                            asChild
                            isActive={active}
                            className="h-8"
                          >
                            <NavLink 
                              to={item.url} 
                              className={cn(
                                "flex items-center gap-3 transition-all duration-200",
                                "hover:translate-x-0.5",
                                active && "font-medium"
                              )}
                            >
                              <div className={cn(
                                "flex items-center justify-center shrink-0 transition-all duration-200",
                                active && "text-accent"
                              )}>
                                <item.icon className="h-3.5 w-3.5" />
                              </div>
                              <span className="truncate text-sm">{item.title}</span>
                            </NavLink>
                          </SidebarMenuButton>
                        );
                      })}
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )}
              
              {/* Other learning items */}
              {renderMenuItems(learningItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Content Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1">
            {t("nav.content")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {renderMenuItems(contentItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Account Section - Only show if logged in */}
        {user && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground/70 mb-1">
              {t("nav.account")}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-0.5">
                {renderMenuItems(accountItems)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-3 border-t border-border/30 mt-auto">
        {!user && !collapsed && (
          <Link to="/auth" className="w-full">
            <Button 
              className={cn(
                "w-full h-10",
                "bg-accent hover:bg-accent/90",
                "text-accent-foreground font-medium",
                "shadow-md shadow-accent/20",
                "hover:shadow-lg hover:shadow-accent/30",
                "transition-all duration-200"
              )}
            >
              {t("nav.login")}
            </Button>
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
