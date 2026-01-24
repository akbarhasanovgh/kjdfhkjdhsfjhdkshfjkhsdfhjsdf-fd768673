import { useLocation } from "react-router-dom";
import { NavLink } from "@/components/NavLink";
import {
  GraduationCap,
  Building2,
  Briefcase,
  Award,
  Lightbulb,
  BookOpen,
  Notebook,
  Bot,
  User,
  LayoutDashboard,
  Search,
  Users,
  FileText,
  Headphones,
  Book,
  ListTodo,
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
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { Link } from "react-router-dom";

const exploreItems = [
  { title: "Universities", url: "/explore/universities", icon: Building2 },
  { title: "Majors", url: "/explore/majors", icon: GraduationCap },
  { title: "Scholarships", url: "/explore/scholarships", icon: Award },
  { title: "Internships", url: "/explore/internships", icon: Briefcase },
  { title: "Mates", url: "/explore/mates", icon: Users },
];

const toolsItems = [
  { title: "AI Advisor", url: "/advisor", icon: Bot },
  { title: "Extracurriculars", url: "/extracurriculars", icon: Lightbulb },
];

const learningItems = [
  { title: "Courses", url: "/learning/courses", icon: BookOpen },
  { title: "Notebook", url: "/learning/notebook", icon: Notebook },
  { title: "Productivity", url: "/learning/productivity", icon: ListTodo },
];

const contentItems = [
  { title: "Blog", url: "/blog", icon: FileText },
  { title: "Podcasts", url: "/podcasts", icon: Headphones },
  { title: "Books", url: "/books", icon: Book },
];

const accountItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Profile", url: "/profile", icon: User },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const renderMenuItems = (items: typeof exploreItems) =>
    items.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton asChild isActive={isActive(item.url)}>
          <NavLink to={item.url} className="flex items-center gap-3">
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.title}</span>}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <SidebarHeader className="p-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-primary-foreground" />
          </div>
          {!collapsed && <span className="font-semibold text-lg">UniPath</span>}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {/* Search */}
        {!collapsed && (
          <div className="px-4 mb-2">
            <Link to="/search">
              <Button variant="outline" className="w-full justify-start gap-2 text-muted-foreground">
                <Search className="h-4 w-4" />
                Search...
              </Button>
            </Link>
          </div>
        )}

        {/* Explore */}
        <SidebarGroup>
          <SidebarGroupLabel>Explore</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(exploreItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* AI Tools */}
        <SidebarGroup>
          <SidebarGroupLabel>AI Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(toolsItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Learning */}
        <SidebarGroup>
          <SidebarGroupLabel>Learning</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(learningItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Content */}
        <SidebarGroup>
          <SidebarGroupLabel>Content</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(contentItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Account - Only show if logged in */}
        {user && (
          <SidebarGroup>
            <SidebarGroupLabel>Account</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{renderMenuItems(accountItems)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4">
        {!user && !collapsed && (
          <Link to="/auth">
            <Button className="w-full">Sign In</Button>
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
