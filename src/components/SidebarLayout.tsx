import { ReactNode, memo, useCallback } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { LogOut, Menu } from "lucide-react";
import { useTrackPageView } from "@/hooks/useAnalytics";
import { cn } from "@/lib/utils";
import { PageTransition } from "./PageTransition";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

interface SidebarLayoutProps {
  children: ReactNode;
  hideBottomNav?: boolean;
}

function SidebarLayoutComponent({ children, hideBottomNav = false }: SidebarLayoutProps) {
  const { user, signOut } = useAuth();
  useTrackPageView();

  const handleSignOut = useCallback(() => {
    signOut();
  }, [signOut]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col min-w-0">
          {/* Header — Minimal, deferred */}
          <header className={cn(
            "h-12 border-b border-border/40",
            "flex items-center justify-between px-4 sm:px-5",
            "sticky top-0 z-40",
            "bg-background/80 backdrop-blur-xl",
            "safe-area-top"
          )}>
            <SidebarTrigger className={cn(
              "h-9 w-9 rounded-lg",
              "hover:bg-foreground/[0.04] active:scale-95",
              "transition-all duration-150",
              "flex items-center justify-center",
              "text-muted-foreground hover:text-foreground"
            )}>
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </SidebarTrigger>

            {user && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleSignOut}
                    className={cn(
                      "h-9 w-9 rounded-lg hidden sm:flex",
                      "hover:bg-destructive/10 hover:text-destructive",
                      "text-muted-foreground/50"
                    )}
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Chiqish</TooltipContent>
              </Tooltip>
            )}
          </header>

          {/* Main */}
          <main className={cn(
            "flex-1 overflow-auto scroll-smooth-container scrollbar-thin momentum-scroll",
            !hideBottomNav && user && "has-bottom-nav"
          )}>
            <PageTransition>
              {children}
            </PageTransition>
          </main>
        </SidebarInset>

        {!hideBottomNav && <MobileBottomNav />}
      </div>
    </SidebarProvider>
  );
}

export const SidebarLayout = memo(SidebarLayoutComponent);
