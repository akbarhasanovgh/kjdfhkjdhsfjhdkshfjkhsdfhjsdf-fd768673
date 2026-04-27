import { ReactNode, memo, useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/hooks/useTheme";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { Menu, Search, Sun, Moon, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageTransition } from "./PageTransition";
import { AnnouncementsBell } from "./AnnouncementsBell";

interface SidebarLayoutProps {
  children: ReactNode;
  hideBottomNav?: boolean;
}

/**
 * OnePrep-inspired top header:
 *   [menu] [logo on mobile]   [— centered search pill —]   [theme] [credits chip] [avatar]
 */
function SidebarLayoutComponent({ children, hideBottomNav = false }: SidebarLayoutProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { profile } = useProfile();
  const { getLimits } = useSubscription();

  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setIsMac(/mac/i.test(navigator.platform));
    }
  }, []);

  const handleSearchClick = useCallback(() => navigate("/search"), [navigate]);

  /* ⌘K / Ctrl+K shortcut */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        navigate("/search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  const limits = user ? getLimits() : null;
  const profileName = profile?.full_name || user?.email?.split("@")[0] || "Foydalanuvchi";
  const profileInitial = profileName.charAt(0).toUpperCase();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col min-w-0 max-h-screen overflow-hidden">
          {/* Top header */}
          <header
            className={cn(
              "h-14 sticky top-0 z-40",
              "border-b border-border/60",
              "bg-background/85 backdrop-blur-2xl",
              "flex items-center gap-2 sm:gap-3 px-2 sm:px-4",
              "safe-area-top"
            )}
          >
            {/* Left: sidebar trigger */}
            <SidebarTrigger
              className={cn(
                "h-9 w-9 rounded-xl shrink-0 border-0",
                "hover:bg-foreground/[0.06] active:scale-95",
                "transition-all duration-200",
                "flex items-center justify-center",
                "text-muted-foreground hover:text-foreground"
              )}
            >
              <Menu className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </SidebarTrigger>

            {/* Search pill — left side, fixed max width */}
            <button
              onClick={handleSearchClick}
              className={cn(
                "group flex items-center gap-2.5 h-9 px-3.5",
                "flex-1 max-w-md",
                "rounded-full bg-foreground/[0.05] hover:bg-foreground/[0.08]",
                "border border-border/40 hover:border-border/70",
                "text-muted-foreground hover:text-foreground",
                "transition-colors text-left"
              )}
              aria-label="Qidirish"
            >
              <Search className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span className="text-[13px] font-medium truncate flex-1">
                Qidirish...
              </span>
              <kbd
                className={cn(
                  "hidden sm:inline-flex h-5 select-none items-center gap-0.5 px-1.5 rounded-md",
                  "bg-foreground/[0.08] text-muted-foreground/80",
                  "font-sans text-[10px] font-semibold tracking-wide"
                )}
              >
                {isMac ? "⌘" : "Ctrl"} K
              </kbd>
            </button>

            {/* Right cluster — pushed to the edge */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 ml-auto">
              {/* Announcements */}
              {user && <AnnouncementsBell />}

              {/* Theme toggle */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleTheme}
                    className={cn(
                      "h-9 w-9 rounded-xl border-0",
                      "hover:bg-foreground/[0.06] active:scale-95",
                      "transition-all duration-200",
                      "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {theme === "dark" ? (
                      <Sun className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    ) : (
                      <Moon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {theme === "dark" ? "Yorug'" : "Qorong'u"}
                </TooltipContent>
              </Tooltip>

              {/* AI credits chip (only when signed in) */}
              {user && limits && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      to="/pricing"
                      className={cn(
                        "hidden sm:inline-flex items-center gap-1.5 h-9 pl-2 pr-3 rounded-full",
                        "bg-foreground/[0.05] hover:bg-foreground/[0.08]",
                        "border border-border/40 hover:border-border/70",
                        "transition-colors"
                      )}
                    >
                      <span className="w-5 h-5 rounded-full bg-accent/15 flex items-center justify-center">
                        <Sparkles className="h-3 w-3 text-accent" strokeWidth={2.4} />
                      </span>
                      <span className="text-[12px] font-semibold tracking-tight tabular-nums">
                        <span className="text-foreground">{limits.ai_requests.used}</span>
                        <span className="text-muted-foreground/80">/{limits.ai_requests.max}</span>
                      </span>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">AI so'rovlar</TooltipContent>
                </Tooltip>
              )}

              {/* Profile avatar — top right, links to profile */}
              {user ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => navigate("/profile")}
                      className={cn(
                        "ml-0.5 h-9 w-9 rounded-full overflow-hidden",
                        "ring-1 ring-border/60 hover:ring-foreground/30",
                        "transition-all duration-200 active:scale-95"
                      )}
                      aria-label="Profil"
                    >
                      <Avatar className="h-9 w-9">
                        {profile?.avatar_url ? (
                          <AvatarImage src={profile.avatar_url} alt={profileName} />
                        ) : null}
                        <AvatarFallback className="bg-gradient-to-br from-accent to-accent/70 text-accent-foreground font-semibold text-[13px]">
                          {profileInitial}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">{profileName}</TooltipContent>
                </Tooltip>
              ) : (
                <Link to="/auth">
                  <Button
                    size="sm"
                    className="h-9 rounded-full px-4 text-[13px] font-semibold tracking-tight"
                  >
                    Kirish
                  </Button>
                </Link>
              )}
            </div>
          </header>

          {/* Main content */}
          <div
            tabIndex={0}
            className={cn(
              "flex-1 overflow-y-auto scroll-smooth focus:outline-none",
              !hideBottomNav && user && "has-bottom-nav"
            )}
          >
            <PageTransition>{children}</PageTransition>
          </div>
        </SidebarInset>

        {!hideBottomNav && <MobileBottomNav />}
      </div>
    </SidebarProvider>
  );
}

export const SidebarLayout = memo(SidebarLayoutComponent);
