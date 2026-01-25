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
  
  // Track page views for analytics
  useTrackPageView();

  const handleSignOut = useCallback(() => {
    signOut();
  }, [signOut]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col">
          {/* Header - Optimized with reduced backdrop blur for performance */}
          <header className={cn(
            "h-12 border-b border-border/40",
            "flex items-center justify-between px-3",
            "sticky top-0 z-40",
            "bg-background/95 backdrop-blur-sm",
          )}>
            <SidebarTrigger className={cn(
              "h-8 w-8 rounded-md",
              "hover:bg-accent/10 active:scale-95",
              "transition-all duration-150"
            )}>
              <Menu className="h-4 w-4" />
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
                          "h-8 w-8 rounded-md",
                          "hover:bg-accent/10 active:scale-95",
                          "transition-all duration-150"
                        )}
                      >
                        <User className="h-4 w-4" />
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
                        "h-8 w-8 rounded-md",
                        "hover:bg-destructive/10 hover:text-destructive active:scale-95",
                        "transition-all duration-150"
                      )}
                    >
                      <LogOut className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Sign Out</TooltipContent>
                </Tooltip>
              </div>
            )}
          </header>
          
          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            <PageTransition>
              {children}
            </PageTransition>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

// Memoize the layout to prevent unnecessary re-renders
export const SidebarLayout = memo(SidebarLayoutComponent);
