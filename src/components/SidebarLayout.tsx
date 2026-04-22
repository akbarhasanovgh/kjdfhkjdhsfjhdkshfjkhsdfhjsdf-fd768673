import { ReactNode, memo, useCallback } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { LogOut, Menu } from "lucide-react";

import { cn } from "@/lib/utils";
import { PageTransition } from "./PageTransition";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

interface SidebarLayoutProps {
  children: ReactNode;
  /** Hide bottom nav for specific pages like course player */
  hideBottomNav?: boolean;
}

function SidebarLayoutComponent({ children, hideBottomNav = false }: SidebarLayoutProps) {
  const { user, signOut } = useAuth();
  
  

  const handleSignOut = useCallback(() => {
    signOut();
  }, [signOut]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col min-w-0 max-h-screen overflow-hidden">
          {/* Header - Apple style refined */}
          <header className={cn(
            "h-14 border-b border-border/40",
            "flex items-center justify-between px-3 sm:px-4 md:px-6",
            "sticky top-0 z-40",
            "bg-background/80 backdrop-blur-2xl",
            "safe-area-top"
          )}>
            {/* Left - Menu trigger */}
            <SidebarTrigger className={cn(
              "h-9 w-9 rounded-xl",
              "hover:bg-foreground/[0.06] active:scale-95",
              "transition-all duration-200",
              "flex items-center justify-center",
              "text-muted-foreground hover:text-foreground",
              "border-0"
            )}>
              <Menu className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </SidebarTrigger>

            {/* Right - Actions */}
            {user && (
              <div className="flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleSignOut}
                      className={cn(
                        "h-9 w-9 rounded-xl hidden sm:flex",
                        "hover:bg-destructive/10 hover:text-destructive active:scale-95",
                        "transition-all duration-200",
                        "text-muted-foreground"
                      )}
                    >
                      <LogOut className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Chiqish</TooltipContent>
                </Tooltip>
              </div>
            )}
          </header>
          
          {/* Main Content */}
          <div
            tabIndex={0}
            className={cn(
              "flex-1 overflow-y-auto scroll-smooth focus:outline-none",
              !hideBottomNav && user && "has-bottom-nav"
            )}
          >
            <PageTransition>
              {children}
            </PageTransition>
          </div>
        </SidebarInset>
        
        {/* Mobile Bottom Navigation */}
        {!hideBottomNav && <MobileBottomNav />}
      </div>
    </SidebarProvider>
  );
}

export const SidebarLayout = memo(SidebarLayoutComponent);