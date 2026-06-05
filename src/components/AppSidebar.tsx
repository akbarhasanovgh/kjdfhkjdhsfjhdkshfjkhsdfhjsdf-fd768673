import { useLocation, Link } from "react-router-dom";
import { NavLink } from "@/components/NavLink";
import edupathLogo from "@/assets/edupath-logo.png";
import {
  Compass,

  Play,
  Target,

  Presentation,
  BookMarked,
  BookOpen,
  Sparkles,
  Flame,
  Home,
  Gamepad2,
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
import { motion, useSpring, useTransform } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";
import { useSidebarWidgets } from "@/hooks/useSidebarWidgets";
import { CustomIcon } from "@/components/CustomIcon";
import type { IconKey } from "@/hooks/useCustomIcons";
import { useRef, useState, useCallback, useEffect } from "react";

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
  iconKey: IconKey;
  /** Tailwind color stem used for the icon tile, e.g. "blue", "orange", "purple". */
  tone: ToneKey;
};

type ToneKey = "cyan" | "orange" | "purple" | "green" | "indigo" | "pink" | "amber" | "rose";
type RippleState = { index: number; at: number } | null;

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

/* ── Apple-like wave physics ─────────────────────────────── */
const WAVE = {
  stiffness: 280,
  damping: 22,
  mass: 0.8,
  spread: 3,          // how many neighbors feel the wave
  maxShift: 6,          // px — peak vertical nudge
  maxScale: 0.985,      // subtle press on origin
  decay: 0.35,          // amplitude multiplier per step away
  delayPerStep: 22,     // ms stagger
};

function useWaveMotion(globalIndex: number, ripple: RippleState) {
  const springY = useSpring(0, { stiffness: WAVE.stiffness, damping: WAVE.damping, mass: WAVE.mass });
  const springScale = useSpring(1, { stiffness: WAVE.stiffness * 1.2, damping: WAVE.damping * 0.9, mass: WAVE.mass });
  const lastRipple = useRef<number | null>(null);

  useEffect(() => {
    if (!ripple) return;
    if (lastRipple.current === ripple.at) return;
    lastRipple.current = ripple.at;

    const distance = Math.abs(globalIndex - ripple.index);
    if (distance > WAVE.spread) return;

    const delay = distance * WAVE.delayPerStep;
    const amplitude = Math.pow(WAVE.decay, distance);

    const yTarget = distance === 0 ? 0 : (globalIndex < ripple.index ? -1 : 1) * WAVE.maxShift * amplitude;
    const scaleTarget = distance === 0 ? WAVE.maxScale : 1 + (1 - WAVE.maxScale) * amplitude * 0.6;

    const t1 = setTimeout(() => springY.set(yTarget), delay);
    const t2 = setTimeout(() => springScale.set(scaleTarget), delay);

    const settle = delay + 180;
    const t3 = setTimeout(() => springY.set(0), settle);
    const t4 = setTimeout(() => springScale.set(1), settle);

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, [ripple, globalIndex, springY, springScale]);

  return { y: springY, scale: springScale };
}

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";
  const isMobile = useIsMobile();
  const { isInstalled } = useSidebarWidgets();
  const [ripple, setRipple] = useState<RippleState>(null);

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  // Hardcoded Uzbek titles — avoids flash from i18n/platform-text loading.
  const mainItems: NavItem[] = [
    { title: "Uy",          url: "/home",     icon: Home,    iconKey: "sidebar.home",    tone: "amber" },
    { title: "Kashf etish", url: "/explore",  icon: Compass, iconKey: "sidebar.explore", tone: "cyan" },
  ];

  const learningItems: NavItem[] = [
    { title: "Kurslar",   url: "/learning/courses",     icon: Play,       iconKey: "sidebar.courses",    tone: "rose" },
    { title: "Testlar",   url: "/learning/mock-tests",  icon: Target,     iconKey: "sidebar.tests",      tone: "green" },
    { title: "Lug'at",    url: "/learning/vocabulary",  icon: BookMarked, iconKey: "sidebar.vocabulary", tone: "pink" },
    ...(isInstalled("stories")
      ? [{ title: "Hikoyalar", url: "/learning/stories", icon: Sparkles, iconKey: "sidebar.stories" as IconKey, tone: "purple" as ToneKey }]
      : []),
    ...(isInstalled("scroll")
      ? [{ title: "Scroll", url: "/learning/scroll", icon: Flame, iconKey: "sidebar.scroll" as IconKey, tone: "orange" as ToneKey }]
      : []),
    { title: "Kitoblar",  url: "/learning/books",       icon: BookOpen,   iconKey: "sidebar.books",      tone: "amber" },
    ...(isInstalled("games")
      ? [{ title: "O'yinlar", url: "/games", icon: Gamepad2, iconKey: "sidebar.games" as IconKey, tone: "purple" as ToneKey }]
      : []),
    ...(!isMobile
      ? [{ title: "Doska", url: "/learning/board", icon: Presentation, iconKey: "sidebar.board" as IconKey, tone: "indigo" as ToneKey }]
      : []),
  ];


  const renderItem = (item: NavItem, globalIndex: number) => {
    const active = isActive(item.url);
    const tone = TONE[item.tone];
    const { y, scale } = useWaveMotion(globalIndex, ripple);

    return (
      <SidebarMenuItem key={item.url}>
        <motion.div
          style={{ y, scale }}
          className="will-change-transform"
        >
          <SidebarMenuButton
            asChild
            isActive={active}
            tooltip={collapsed ? item.title : undefined}
            className="h-auto p-0 hover:bg-transparent data-[active=true]:bg-transparent"
          >
            <NavLink
              to={item.url}
              onClick={() => setRipple({ index: globalIndex, at: Date.now() })}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-2.5 py-2",
                "transition-colors duration-150 ease-out",
                active
                  ? "bg-sidebar-accent text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/60"
              )}
            >
              {/* Monochrome icon — gray when inactive, blue when active */}
              <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
                <CustomIcon
                  iconKey={item.iconKey}
                  fallback={item.icon}
                  className={cn(
                    "h-[18px] w-[18px] transition-colors",
                    active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )}
                  strokeWidth={2}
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

            </NavLink>
          </SidebarMenuButton>
        </motion.div>
      </SidebarMenuItem>
    );
  };

  let globalIndex = 0;

  const renderSection = (label: string | null, items: NavItem[]) => {
    const start = globalIndex;
    const rendered = items.map((item, i) => renderItem(item, start + i));
    globalIndex = start + items.length;
    return (
      <SidebarGroup className="mb-1">
        {label && !collapsed && (
          <SidebarGroupLabel className="px-3 mb-1 h-6 text-[10.5px] font-semibold tracking-[0.08em] uppercase text-muted-foreground/70">
            {label}
          </SidebarGroupLabel>
        )}
        <SidebarGroupContent>
          <SidebarMenu className="space-y-0.5">{rendered}</SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  };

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
            className="w-[37px] h-[37px] object-contain dark:invert"
          />
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3 py-3 overflow-y-auto scrollbar-thin">
        {renderSection(null, mainItems)}
        {renderSection("O'rganish", learningItems)}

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
                  Kirish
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
