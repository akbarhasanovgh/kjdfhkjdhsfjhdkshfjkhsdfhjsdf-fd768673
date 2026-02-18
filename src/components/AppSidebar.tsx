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
  Search,
  ClipboardCheck,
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
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const { t } = useTranslation();
  const pt = usePT("nav");
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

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
    { title: "Profil", url: "/profile", icon: User },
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
                "flex items-center gap-3 px-3 py-2 rounded-lg",
                "transition-colors duration-200",
                active
                  ? "bg-foreground/[0.06] text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.04]"
              )}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2 : 1.5} />
              {!collapsed && (
                <span className="text-[13px] tracking-tight">{item.title}</span>
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  const renderSection = (label: string, items: typeof exploreItems) => (
    <SidebarGroup className="mb-1">
      {!collapsed && (
        <SidebarGroupLabel className="px-3 mb-1 text-[11px] uppercase tracking-[0.08em] font-medium text-muted-foreground/60">
          {label}
        </SidebarGroupLabel>
      )}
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
      className="border-r border-border/50 bg-background"
    >
      {/* Header — Clean logo */}
      <SidebarHeader className="p-0 border-b border-border/50">
        <Link to="/" className="flex items-center gap-3 px-5 py-4">
          <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4 text-background" />
          </div>
          {!collapsed && (
            <span className="text-[15px] font-semibold tracking-tight">
              EduPath
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 overflow-y-auto scrollbar-thin">
        {/* Search */}
        {!collapsed && (
          <div className="mb-4 px-0">
            <Link
              to="/search"
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg",
                "bg-foreground/[0.03] hover:bg-foreground/[0.06]",
                "transition-colors duration-200"
              )}
            >
              <Search className="h-4 w-4 text-muted-foreground/50" strokeWidth={1.5} />
              <span className="text-[13px] text-muted-foreground/50">{t("common.search")}...</span>
              <kbd className="ml-auto text-[10px] text-muted-foreground/30 font-mono">⌘K</kbd>
            </Link>
          </div>
        )}

        {renderSection(t("nav.explore"), exploreItems)}
        {renderSection(t("nav.tools"), toolsItems)}
        {renderSection(t("nav.learning"), learningItems)}
        {user && renderSection(t("nav.account"), accountItems)}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-4 border-t border-border/50">
        {!user && !collapsed && (
          <Link to="/auth" className="w-full">
            <button className={cn(
              "w-full h-10 rounded-full text-[13px] font-medium",
              "bg-foreground text-background",
              "hover:opacity-90 active:scale-[0.98]",
              "transition-all duration-200"
            )}>
              {t("nav.login")}
            </button>
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
