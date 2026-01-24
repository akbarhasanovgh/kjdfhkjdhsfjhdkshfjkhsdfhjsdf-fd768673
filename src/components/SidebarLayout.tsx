import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { LogOut, User } from "lucide-react";
import { Link } from "react-router-dom";
import { useTrackPageView } from "@/hooks/useAnalytics";
import { LanguageSwitcher } from "./LanguageSwitcher";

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
        <SidebarInset className="flex-1">
          <header className="h-14 border-b border-border flex items-center justify-between px-4 sticky top-0 bg-background/80 backdrop-blur-sm z-40">
            <SidebarTrigger />
            <div className="flex items-center gap-2">
              <LanguageSwitcher variant="minimal" className="md:hidden" />
              {user && (
                <>
                  <Link to="/profile">
                    <Button variant="ghost" size="icon">
                      <User className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button variant="ghost" size="icon" onClick={signOut}>
                    <LogOut className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </header>
          <main className="flex-1">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
