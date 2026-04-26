import { useLocation, Link } from "react-router-dom";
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
  Home,
  ArrowUpRight,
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
const TONE: Record<ToneKey, {
  bg: string; icon: string; ring: string;
  glow: string; bar: string; wash: string; rgb: string;
}> = {
  cyan:    { bg: "bg-sky-500/10",     icon: "text-sky-500",     ring: "ring-sky-500/30",     glow: "shadow-[0_0_20px_-2px_rgba(14,165,233,0.55)]",  bar: "bg-sky-500",     wash: "from-sky-500/15",     rgb: "14,165,233" },
  orange:  { bg: "bg-orange-500/10",  icon: "text-orange-500",  ring: "ring-orange-500/30",  glow: "shadow-[0_0_20px_-2px_rgba(249,115,22,0.55)]",  bar: "bg-orange-500",  wash: "from-orange-500/15",  rgb: "249,115,22" },
  purple:  { bg: "bg-violet-500/10",  icon: "text-violet-500",  ring: "ring-violet-500/30",  glow: "shadow-[0_0_20px_-2px_rgba(139,92,246,0.55)]",  bar: "bg-violet-500",  wash: "from-violet-500/15",  rgb: "139,92,246" },
  green:   { bg: "bg-emerald-500/10", icon: "text-emerald-500", ring: "ring-emerald-500/30", glow: "shadow-[0_0_20px_-2px_rgba(16,185,129,0.55)]",  bar: "bg-emerald-500", wash: "from-emerald-500/15", rgb: "16,185,129" },
  indigo:  { bg: "bg-indigo-500/10",  icon: "text-indigo-500",  ring: "ring-indigo-500/30",  glow: "shadow-[0_0_20px_-2px_rgba(99,102,241,0.55)]",  bar: "bg-indigo-500",  wash: "from-indigo-500/15",  rgb: "99,102,241" },
  pink:    { bg: "bg-pink-500/10",    icon: "text-pink-500",    ring: "ring-pink-500/30",    glow: "shadow-[0_0_20px_-2px_rgba(236,72,153,0.55)]",  bar: "bg-pink-500",    wash: "from-pink-500/15",    rgb: "236,72,153" },
  amber:   { bg: "bg-amber-500/10",   icon: "text-amber-500",   ring: "ring-amber-500/30",   glow: "shadow-[0_0_20px_-2px_rgba(245,158,11,0.55)]",  bar: "bg-amber-500",   wash: "from-amber-500/15",   rgb: "245,158,11" },
  rose:    { bg: "bg-rose-500/10",    icon: "text-rose-500",    ring: "ring-rose-500/30",    glow: "shadow-[0_0_20px_-2px_rgba(244,63,94,0.55)]",   bar: "bg-rose-500",    wash: "from-rose-500/15",    rgb: "244,63,94" },
};

export function AppSidebar() {
  const { t } = useTranslation();
  const pt = usePT("nav");
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  /* Group definitions — matches OnePrep's PRACTICE / PROGRESS / COLLEGE pattern */
  const mainItems: NavItem[] = [
    { title: "Uy", url: "/home", icon: Home, tone: "amber" as ToneKey },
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
              "group relative flex items-center gap-3 rounded-2xl pl-3 pr-2.5 py-2",
              "transition-colors duration-300 ease-out",
              active
                ? "text-foreground"
                : "text-foreground/75 hover:text-foreground"
            )}
          >
            {/* 1. Liquid spotlight — single shared element that morphs between items */}
            {active && (
              <motion.div
                layoutId="sidebarSpotlight"
                className={cn(
                  "absolute inset-0 rounded-2xl -z-10",
                  "bg-gradient-to-r to-transparent",
                  tone.wash
                )}
                style={{
                  boxShadow: `inset 0 0 0 1px rgba(${tone.rgb}, 0.18)`,
                }}
                transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.8 }}
              />
            )}

            {/* 2. Glowing vertical light bar on the left edge — slides between items */}
            {active && (
              <motion.div
                layoutId="sidebarLightbar"
                className={cn(
                  "absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-full",
                  tone.bar
                )}
                style={{
                  boxShadow: `0 0 12px rgba(${tone.rgb}, 0.85), 0 0 24px rgba(${tone.rgb}, 0.45)`,
                }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}

            {/* 3. Icon tile — lifts + glows when active */}
            <motion.div
              animate={{
                scale: active ? 1.06 : 1,
                y: active ? -0.5 : 0,
              }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
              className={cn(
                "relative w-9 h-9 shrink-0 flex items-center justify-center rounded-xl",
                "transition-shadow duration-300",
                tone.bg,
                active && `ring-1 ring-inset ${tone.ring} ${tone.glow}`
              )}
            >
              <item.icon
                className={cn("h-[18px] w-[18px] transition-transform", tone.icon)}
                strokeWidth={active ? 2.4 : 2.2}
              />
              {/* Tiny inner highlight shimmer when active */}
              {active && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.7, 0] }}
                  transition={{ duration: 1.4, ease: "easeOut" }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-tr from-white/0 via-white/40 to-white/0 pointer-events-none"
                />
              )}
            </motion.div>

            {!collapsed && (
              <span
                className={cn(
                  "text-[14px] tracking-tight truncate transition-all duration-300",
                  active ? "font-semibold translate-x-0.5" : "font-medium"
                )}
              >
                {item.title}
              </span>
            )}

            {/* 4. Trailing chevron-glyph that pulses softly when active */}
            {active && !collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 400, damping: 28 }}
                className="ml-auto flex items-center gap-[3px] shrink-0"
                aria-hidden
              >
                <motion.span
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  className={cn("h-1 w-1 rounded-full", tone.bar)}
                />
                <motion.span
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                  className={cn("h-1 w-1 rounded-full", tone.bar)}
                />
              </motion.span>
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
      {/* Brand header — logo only, centered */}
      <SidebarHeader className="p-0">
        <Link
          to="/home"
          className="flex items-center justify-center h-14 group"
          aria-label="EduPath"
        >
          <img
            src={edupathLogo}
            alt="EduPath"
            className="w-8 h-8 object-contain dark:invert"
          />
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-3 overflow-y-auto scrollbar-thin">
        {renderSection(null, mainItems)}
        {renderSection(t("nav.learning", "O'rganish"), learningItems)}
        {renderSection("Tayyorgarlik", prepareItems)}

        {!user && !collapsed && (
          <div className="mt-3 px-1">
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
          </div>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
