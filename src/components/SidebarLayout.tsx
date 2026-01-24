import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { LogOut, User, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { useTrackPageView } from "@/hooks/useAnalytics";
import { cn } from "@/lib/utils";
import { PageTransition } from "./PageTransition";

interface SidebarLayoutProps {
  children: ReactNode;
}

export function SidebarLayout({ children }: SidebarLayoutProps) {
  const { user, signOut } = useAuth();
  
  // Track page views for analytics
  useTrackPageView();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col">
          {/* Header */}
          <header className={cn(
            "h-14 border-b border-border/50",
            "flex items-center justify-between px-4",
            "sticky top-0 z-40",
            "bg-background/80 backdrop-blur-md",
            "supports-[backdrop-filter]:bg-background/60"
          )}>
            <div className="flex items-center gap-2">
              <SidebarTrigger className={cn(
                "h-9 w-9",
                "hover:bg-accent/10 hover:text-accent",
                "transition-colors duration-200"
              )}>
                <Menu className="h-4 w-4" />
              </SidebarTrigger>
            </div>
            
            <div className="flex items-center gap-1">
              {user && (
                <>
                  <Link to="/profile">
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className={cn(
                        "h-9 w-9 rounded-lg",
                        "hover:bg-accent/10 hover:text-accent",
                        "transition-colors duration-200"
                      )}
                    >
                      <User className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={signOut}
                    className={cn(
                      "h-9 w-9 rounded-lg",
                      "hover:bg-destructive/10 hover:text-destructive",
                      "transition-colors duration-200"
                    )}
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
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
