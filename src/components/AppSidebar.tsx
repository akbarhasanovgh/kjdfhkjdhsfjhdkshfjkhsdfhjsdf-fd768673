import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { NavLink } from "@/components/NavLink";
import edupathLogo from "@/assets/edupath-logo.png";
import {
  Compass,
  Bot,
  ArrowUpRight,
  Search,
  Play,
  Target,
  FileEdit,
  Presentation,
  Flame,
  BookMarked,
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
    { title: pt("explore", "Kashf etish"), url: "/explore", icon: Compass },
  ];

  const toolsItems = [
    { title: pt("advisor", t("nav.aiCoach")), url: "/advisor", icon: Bot },
  ];

  const learningItems = [
    { title: pt("courses", "Kurslar"), url: "/learning/courses", icon: Play },
    { title: pt("tests", t("nav.tests")), url: "/learning/mock-tests", icon: Target },
    { title: pt("notebook", "Insho"), url: "/learning/notebook", icon: FileEdit },
    { title: "Doska", url: "/learning/board", icon: Presentation },
    { title: "Lug'at", url: "/learning/vocabulary", icon: BookMarked },
  ];

  const prepareItems = [
    { title: "Tayyorgarlik", url: "/prepare", icon: Flame },
  ];

  const profileName = profile?.full_name || user?.email?.split("@")[0] || "Foydalanuvchi";
  const profileInitial = profileName.charAt(0).toUpperCase();

  const renderMenuItems = (items: typeof exploreItems) =>
    items.map((item) => {
      const active = isActive(item.url);
      return (
        <SidebarMenuItem key={item.url}>
          <SidebarMenuButton
            asChild
            isActive={active}
            tooltip={collapsed ? item.title : undefined}
            className="rounded-2xl p-0 h-auto hover:bg-transparent data-[active=true]:bg-transparent"
          >
            <NavLink
              to={item.url}
              className={cn(
                "group/item relative flex items-center gap-3 px-3 py-2.5 rounded-2xl",
                "transition-all duration-300 ease-out",
                active
                  ? "bg-foreground text-background shadow-sm"
                  : "text-foreground/75 hover:text-foreground hover:bg-foreground/[0.06]"
              )}
            >
              {/* Icon container - soft rounded */}
              <div className={cn(
                "w-8 h-8 flex items-center justify-center shrink-0 rounded-xl transition-all duration-300",
                active
                  ? "bg-background/15"
                  : "bg-foreground/[0.05] group-hover/item:bg-foreground/[0.08]"
              )}>
                <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2.2} />
              </div>

              {!collapsed && (
                <span className="text-[14px] font-medium tracking-tight">
                  {item.title}
                </span>
              )}

              {/* Active dot indicator on the right */}
              {active && !collapsed && (
                <motion.div
                  layoutId="activeDot"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-accent"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  const renderSection = (label: string, items: typeof exploreItems) => (
    <SidebarGroup className="mb-2">
      {!collapsed && (
        <SidebarGroupLabel className={cn(
          "px-3 mb-1 h-6",
          "text-[11px] font-semibold tracking-wide text-muted-foreground/70"
        )}>
          {label}
        </SidebarGroupLabel>
      )}
      <SidebarGroupContent>
        <SidebarMenu className="space-y-1">
          {renderMenuItems(items)}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar
      collapsible="offcanvas"
      className={cn(
        "border-r border-border/40",
        "bg-background/80 backdrop-blur-2xl",
        "transition-all duration-300 ease-out"
      )}
    >
      {/* Logo Header - Apple style refined */}
      <SidebarHeader className="p-0 border-b border-border/40">
        <Link
          to={user ? "/explore" : "/"}
          className="flex items-center gap-3 px-4 py-4 group hover:bg-foreground/[0.03] transition-colors duration-300"
        >
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 17 }}
            className="shrink-0"
          >
            <img
              src={edupathLogo}
              alt="EduPath"
              className={cn(
                "object-contain dark:invert transition-all duration-300",
                collapsed ? "w-9 h-9" : "w-9 h-9"
              )}
            />
          </motion.div>
          {!collapsed && (
            <span className="text-[17px] font-semibold tracking-tight text-foreground">
              EduPath
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 overflow-y-auto scrollbar-thin">
        {/* Search Button - pill style */}
        {!collapsed && (
          <div className="mb-4">
            <Link to="/search">
              <Button
                variant="ghost"
                className={cn(
                  "w-full justify-start gap-3 h-10 px-3 rounded-2xl",
                  "bg-foreground/[0.05] hover:bg-foreground/[0.08]",
                  "border-0 transition-all duration-300",
                  "text-muted-foreground hover:text-foreground",
                  "group"
                )}
              >
                <Search className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span className="text-[13px] font-medium">{t("common.search")}</span>
                <kbd className={cn(
                  "ml-auto inline-flex h-5 select-none items-center gap-0.5 px-1.5 rounded-md",
                  "bg-foreground/[0.08] text-muted-foreground",
                  "font-sans text-[10px] font-medium"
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

      {/* Footer - Apple-style profile card */}
      <SidebarFooter className="p-3 border-t border-border/40 mt-auto">
        {user ? (
          <button
            onClick={() => navigate("/profile")}
            className={cn(
              "w-full flex items-center gap-3 p-2 rounded-2xl text-left",
              "hover:bg-foreground/[0.06] active:bg-foreground/[0.08]",
              "transition-all duration-300",
              "group cursor-pointer",
              collapsed && "justify-center"
            )}
          >
            <Avatar className="h-9 w-9 shrink-0 ring-2 ring-background shadow-sm">
              {profile?.avatar_url ? (
                <AvatarImage src={profile.avatar_url} alt={profileName} />
              ) : null}
              <AvatarFallback className="bg-gradient-to-br from-accent to-accent/70 text-accent-foreground font-semibold text-sm">
                {profileInitial}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-[13.5px] font-semibold truncate text-foreground tracking-tight">
                  {profileName}
                </span>
                <span className="text-[11px] text-muted-foreground truncate">
                  Profilni ko'rish
                </span>
              </div>
            )}
          </button>
        ) : (
          <div className="p-1">
            {!collapsed ? (
              <Link to="/auth" className="w-full">
                <Button className={cn(
                  "w-full h-10 rounded-2xl font-semibold text-[13.5px] tracking-tight",
                  "bg-foreground text-background",
                  "hover:bg-foreground/90",
                  "shadow-sm transition-all duration-300",
                  "group"
                )}>
                  <span className="flex items-center gap-1.5">
                    {t("nav.login")}
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Button>
              </Link>
            ) : (
              <div className="flex justify-center py-2">
                <div className="w-9 h-9 bg-gradient-to-br from-accent to-accent/70 rounded-2xl shadow-sm" />
              </div>
            )}
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
