import { ReactNode, memo, useCallback } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { LogOut, User, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { useTrackPageView } from "@/hooks/useAnalytics";
import { cn } from "@/lib/utils";
import { PageTransition } from "./PageTransition";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";

interface SidebarLayoutProps {
  children: ReactNode;
}

function SidebarLayoutComponent({ children }: SidebarLayoutProps) {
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
          {/* Header */}
          <header className={cn(
            "h-16 sm:h-14 border-b border-border/30",
            "flex items-center justify-between px-4 sm:px-6",
            "sticky top-0 z-40",
            "bg-background/80 backdrop-blur-xl",
            "safe-area-inset"
          )}>
            <SidebarTrigger className={cn(
              "h-10 w-10 rounded-xl",
              "hover:bg-secondary active:scale-95",
              "transition-all duration-150",
              "flex items-center justify-center",
              "text-muted-foreground hover:text-foreground"
            )}>
              <Menu className="h-5 w-5" />
            </SidebarTrigger>
            
            {user && (
              <div className="flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link to="/profile">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className={cn(
                          "h-10 w-10 rounded-xl",
                          "hover:bg-secondary active:scale-95",
                          "transition-all duration-150",
                          "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <User className="h-5 w-5" />
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Profile</TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={handleSignOut}
                      className={cn(
                        "h-10 w-10 rounded-xl",
                        "hover:bg-destructive/10 hover:text-destructive active:scale-95",
                        "transition-all duration-150",
                        "text-muted-foreground"
                      )}
                    >
                      <LogOut className="h-5 w-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Sign Out</TooltipContent>
                </Tooltip>
              </div>
            )}
          </header>
          
          {/* Main Content */}
          <main className="flex-1 overflow-auto scroll-smooth-container scrollbar-thin">
            <PageTransition>
              {children}
            </PageTransition>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

export const SidebarLayout = memo(SidebarLayoutComponent);