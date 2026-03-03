import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { NavLink } from "@/components/NavLink";
import edupathLogo from "@/assets/edupath-logo.png";
import {
  Building2, Notebook, Bot, User, Search, ClipboardCheck, Gamepad2, ArrowUpRight,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export function AppSidebar() {
  const { t } = useTranslation();
  const pt = usePT("nav");
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const allItems = [
    { section: "Tadqiqot", items: [
      { title: pt("explore", "Tadqiqot"), url: "/explore", icon: Building2, accent: "hsl(215, 100%, 50%)" },
    ]},
    { section: "Vositalar", items: [
      { title: pt("advisor", t("nav.aiCoach")), url: "/advisor", icon: Bot, accent: "hsl(280, 70%, 55%)" },
    ]},
    { section: "O'rganish", items: [
      { title: pt("tests", t("nav.tests")), url: "/learning/mock-tests", icon: ClipboardCheck, accent: "hsl(var(--success))" },
      { title: pt("notebook", t("nav.notebook")), url: "/learning/notebook", icon: Notebook, accent: "hsl(var(--success))" },
    ]},
    { section: "Interaktiv", items: [
      { title: "Interaktiv", url: "/interactive", icon: Gamepad2, accent: "hsl(45, 100%, 45%)" },
    ]},
    ...(user ? [{ section: "Hisob", items: [
      { title: "Profil", url: "/profile", icon: User, accent: "hsl(var(--accent))" },
    ]}] : []),
  ];

  return (
    <Sidebar collapsible="offcanvas" className="border-r border-border/50 bg-background/80 backdrop-blur-2xl">
      {/* Logo */}
      <SidebarHeader className="p-0 border-b border-border/50">
        <Link to="/" className="flex items-center justify-center">
          <div className={cn("p-3.5", collapsed && "p-2.5")}>
            <img
              src={edupathLogo}
              alt="EduPath"
              className={cn("object-contain dark:invert", collapsed ? "w-7 h-7" : "w-10 h-10")}
            />
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 overflow-y-auto">
        {/* Search */}
        {!collapsed && (
          <div className="mb-4">
            <Link to="/search">
              <Button
                variant="outline"
                className="w-full justify-start gap-2.5 h-10 rounded-xl border-border/50 bg-muted/30 hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-all"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="text-sm font-medium">{t("common.search")}...</span>
                <kbd className="ml-auto text-[10px] font-medium text-muted-foreground/60 bg-muted/50 px-1.5 py-0.5 rounded">⌘K</kbd>
              </Button>
            </Link>
          </div>
        )}

        {/* Sections */}
        {allItems.map((section) => (
          <SidebarGroup key={section.section} className="mb-1">
            <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.15em] font-semibold text-muted-foreground/60 px-3 mb-1">
              {section.section}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-0.5">
                {section.items.map((item) => {
                  const active = isActive(item.url);
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton asChild isActive={active} tooltip={collapsed ? item.title : undefined}>
                        <NavLink
                          to={item.url}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200",
                            active
                              ? "bg-foreground text-background font-semibold"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                          )}
                        >
                          <div className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all",
                            active ? "bg-background/15" : "bg-muted/40"
                          )}>
                            <item.icon className="h-3.5 w-3.5" />
                          </div>
                          {!collapsed && (
                            <span className="text-[13px] font-medium">{item.title}</span>
                          )}
                          {active && !collapsed && (
                            <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.accent }} />
                          )}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-border/50">
        {!user && !collapsed && (
          <Link to="/auth" className="w-full">
            <Button className="w-full h-10 rounded-xl font-semibold text-sm bg-foreground text-background hover:bg-foreground/90">
              {t("nav.login")}
              <ArrowUpRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
