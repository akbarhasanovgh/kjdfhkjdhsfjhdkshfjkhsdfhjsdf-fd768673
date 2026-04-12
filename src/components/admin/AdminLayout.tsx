import { ReactNode } from "react";
import { Navigate, Link, useLocation } from "react-router-dom";
import { useIsAdmin } from "@/hooks/useAdmin";
import { useAuth } from "@/lib/auth";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Bell, BookOpen, Briefcase, Buildings, CaretLeft, ChartBar, CreditCard, CurrencyDollar, FileText, GraduationCap, House, Lightbulb, Shield, SquaresFour, Translate, Trophy, Users, VideoCamera } from "@phosphor-icons/react";

const adminNavItems = [
  { title: "Dashboard", url: "/admin", icon: SquaresFour },
  { title: "Analytics", url: "/admin/analytics", icon: ChartBar },
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Subscriptions", url: "/admin/subscriptions", icon: CreditCard },
  { title: "Promocodes", url: "/admin/promocodes", icon: CreditCard },
  { title: "Platform Texts", url: "/admin/texts", icon: Translate },
  { title: "Universities", url: "/admin/universities", icon: Buildings },
  
  { title: "Courses", url: "/admin/courses", icon: BookOpen },
  { title: "Study Hub", url: "/admin/study-hub", icon: VideoCamera },
  { title: "Mock Tests", url: "/admin/mock-tests", icon: FileText },
  { title: "Custom Tests", url: "/admin/custom-tests", icon: FileText },
  { title: "IELTS Tests", url: "/admin/ielts", icon: Translate },
  { title: "Videos", url: "/admin/videos", icon: VideoCamera },
  { title: "Extracurriculars", url: "/admin/extracurriculars", icon: Lightbulb },
  { title: "Scholarships", url: "/admin/scholarships", icon: CurrencyDollar },
  
  { title: "Blog Posts", url: "/admin/blog", icon: FileText },
  
  
  { title: "Referrals", url: "/admin/referrals", icon: Users },
  { title: "Avatars", url: "/admin/avatars", icon: Users },
  { title: "Badges", url: "/admin/badges", icon: Trophy },
  { title: "Notifications", url: "/admin/notifications", icon: Bell },
];

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
}

export function AdminLayout({ children, title }: AdminLayoutProps) {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isLoading: roleLoading } = useIsAdmin();
  const location = useLocation();

  if (authLoading || roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md p-8">
          <Shield className="h-16 w-16 mx-auto mb-4 text-destructive" />
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You don't have permission to access the admin panel. This area is restricted to administrators only.
          </p>
          <Button asChild>
            <Link to="/">Return House</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card shrink-0">
        <div className="p-4 border-b">
          <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <CaretLeft className="h-4 w-4" />
            <span className="text-sm">Back to App</span>
          </Link>
          <h1 className="text-xl font-bold mt-3 flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Admin Panel
          </h1>
        </div>
        <ScrollArea className="h-[calc(100vh-88px)]">
          <nav className="p-3 space-y-1">
            {adminNavItems.map((item) => (
              <Link
                key={item.url}
                to={item.url}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                  location.pathname === item.url
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.title}
              </Link>
            ))}
          </nav>
        </ScrollArea>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="border-b bg-card px-6 py-4">
          <h2 className="text-2xl font-semibold">{title}</h2>
        </header>
        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
