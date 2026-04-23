import { useLocation, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePT } from "@/hooks/usePlatformTexts";
import { NavLink } from "@/components/NavLink";
import edupathLogo from "@/assets/edupath-logo.png";
import {
  Compass,
  Bot,
  Play,
  Target,
  FileEdit,
  Presentation,
  BookMarked,
  Flame,
  ArrowUpRight,
  Settings,
  LogOut,
  type LucideIcon,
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
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

/**
 * OnePrep-inspired sidebar:
 * - Brand at top
 * - Sectioned nav with tiny uppercase labels
 * - Each item shows a colored, tinted icon TILE (icon stays colored even when inactive)
 * - Active state = soft accent-tinted pill, accent-colored icon + text
 */

type NavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
  /** Tailwind color stem used for the icon tile, e.g. "blue", "orange", "purple". */
  tone: ToneKey;
};

type ToneKey = "cyan" | "orange" | "purple" | "green" | "indigo" | "pink" | "amber" | "rose";

/* Per-tone styles. Soft tinted bg + saturated icon. Works in light & dark. */
const TONE: Record<ToneKey, { bg: string; icon: string; ring: string }> = {
  cyan:    { bg: "bg-sky-500/10",    icon: "text-sky-500",    ring: "ring-sky-500/20" },
  orange:  { bg: "bg-orange-500/10", icon: "text-orange-500", ring: "ring-orange-500/20" },
  purple:  { bg: "bg-violet-500/10", icon: "text-violet-500", ring: "ring-violet-500/20" },
  green:   { bg: "bg-emerald-500/10",icon: "text-emerald-500",ring: "ring-emerald-500/20" },
  indigo:  { bg: "bg-indigo-500/10", icon: "text-indigo-500", ring: "ring-indigo-500/20" },
  pink:    { bg: "bg-pink-500/10",   icon: "text-pink-500",   ring: "ring-pink-500/20" },
  amber:   { bg: "bg-amber-500/10",  icon: "text-amber-500",  ring: "ring-amber-500/20" },
  rose:    { bg: "bg-rose-500/10",   icon: "text-rose-500",   ring: "ring-rose-500/20" },
};

export function AppSidebar() {
  const { t } = useTranslation();
  const pt = usePT("nav");
  const { state } = useSidebar();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  /* Group definitions — matches OnePrep's PRACTICE / PROGRESS / COLLEGE pattern */
  const mainItems: NavItem[] = [
    { title: pt("explore", "Kashf etish"),     url: "/explore",   icon: Compass, tone: "cyan" },
    { title: pt("advisor", t("nav.aiCoach")),  url: "/advisor",   icon: Bot,     tone: "purple" },
  ];

  const learningItems: NavItem[] = [
    { title: pt("courses", "Kurslar"),         url: "/learning/courses",     icon: Play,         tone: "rose" },
    { title: pt("tests", t("nav.tests")),      url: "/learning/mock-tests",  icon: Target,       tone: "green" },
    { title: pt("notebook", "Insho"),          url: "/learning/notebook",    icon: FileEdit,     tone: "amber" },
    { title: "Doska",                          url: "/learning/board",       icon: Presentation, tone: "indigo" },
    { title: "Lug'at",                         url: "/learning/vocabulary",  icon: BookMarked,   tone: "pink" },
  ];

  const prepareItems: NavItem[] = [
    { title: "Tayyorgarlik", url: "/prepare", icon: Flame, tone: "orange" },
  ];

  const renderItem = (item: NavItem) => {
    const active = isActive(item.url);
    const tone = TONE[item.tone];

    return (
      <SidebarMenuItem key={item.url}>
        <SidebarMenuButton
          asChild
          isActive={active}
          tooltip={collapsed ? item.title : undefined}
          className="h-auto p-0 hover:bg-transparent data-[active=true]:bg-transparent"
        >
          <NavLink
            to={item.url}
            className={cn(
              "group relative flex items-center gap-3 rounded-2xl px-2.5 py-2",
              "transition-all duration-200 ease-out",
              active
                ? "bg-accent/10 text-accent"
                : "text-foreground/80 hover:text-foreground hover:bg-foreground/[0.04]"
            )}
          >
            {/* Colored icon tile — always colored, even when inactive */}
            <div
              className={cn(
                "relative w-9 h-9 shrink-0 flex items-center justify-center rounded-xl",
                "transition-all duration-200",
                tone.bg,
                active && "ring-1 ring-inset",
                active && tone.ring
              )}
            >
              <item.icon
                className={cn("h-[18px] w-[18px]", tone.icon)}
                strokeWidth={2.2}
              />
            </div>

            {!collapsed && (
              <span
                className={cn(
                  "text-[14px] tracking-tight truncate",
                  active ? "font-semibold" : "font-medium"
                )}
              >
                {item.title}
              </span>
            )}

            {active && !collapsed && (
              <motion.span
                layoutId="sidebarActiveDot"
                className="ml-auto h-1.5 w-1.5 rounded-full bg-accent shrink-0"
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            )}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  const renderSection = (label: string | null, items: NavItem[]) => (
    <SidebarGroup className="mb-1">
      {label && !collapsed && (
        <SidebarGroupLabel className="px-3 mb-1 h-6 text-[10.5px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/70">
          {label}
        </SidebarGroupLabel>
      )}
      <SidebarGroupContent>
        <SidebarMenu className="space-y-0.5">{items.map(renderItem)}</SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar
      collapsible="offcanvas"
      className={cn(
        "border-r border-border/60",
        "bg-sidebar"
      )}
    >
      {/* Brand header */}
      <SidebarHeader className="p-0 border-b border-border/60">
        <Link
          to={user ? "/explore" : "/"}
          className="flex items-center gap-2.5 px-4 h-14 group"
        >
          <img
            src={edupathLogo}
            alt="EduPath"
            className="w-8 h-8 object-contain dark:invert"
          />
          {!collapsed && (
            <span className="text-[16px] font-semibold tracking-tight text-foreground">
              EduPath
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-3 overflow-y-auto scrollbar-thin">
        {renderSection(null, mainItems)}
        {renderSection(t("nav.learning", "O'rganish"), learningItems)}
        {renderSection("Tayyorgarlik", prepareItems)}
      </SidebarContent>

      {/* Footer — small action set, no big profile pill (avatar lives in top-right header) */}
      <SidebarFooter className="p-3 border-t border-border/60 mt-auto">
        {user ? (
          <div className={cn("flex flex-col", collapsed ? "items-center gap-1.5" : "gap-1")}>
            <button
              onClick={() => navigate("/profile")}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-2.5 py-2 text-[13.5px] font-medium",
                "text-foreground/75 hover:text-foreground hover:bg-foreground/[0.05]",
                "transition-colors",
                collapsed && "justify-center"
              )}
            >
              <div className="w-8 h-8 rounded-xl bg-foreground/[0.05] flex items-center justify-center">
                <Settings className="h-4 w-4" strokeWidth={2.2} />
              </div>
              {!collapsed && <span className="tracking-tight">Sozlamalar</span>}
            </button>

            <button
              onClick={signOut}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-2.5 py-2 text-[13.5px] font-medium",
                "text-foreground/65 hover:text-destructive hover:bg-destructive/[0.06]",
                "transition-colors",
                collapsed && "justify-center"
              )}
            >
              <div className="w-8 h-8 rounded-xl bg-foreground/[0.05] flex items-center justify-center">
                <LogOut className="h-4 w-4" strokeWidth={2.2} />
              </div>
              {!collapsed && <span className="tracking-tight">Chiqish</span>}
            </button>
          </div>
        ) : (
          !collapsed && (
            <Link to="/auth" className="block">
              <Button
                className={cn(
                  "w-full h-10 rounded-2xl font-semibold text-[13.5px] tracking-tight",
                  "bg-foreground text-background hover:bg-foreground/90",
                  "shadow-sm transition-all duration-200 group"
                )}
              >
                <span className="flex items-center gap-1.5">
                  {t("nav.login")}
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Button>
            </Link>
          )
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
