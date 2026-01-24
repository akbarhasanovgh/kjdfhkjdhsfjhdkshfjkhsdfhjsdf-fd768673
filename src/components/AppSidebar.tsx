import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  ClipboardCheck,
  Languages,
  PlayCircle,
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
import { ThemeToggle } from "./ThemeToggle";


export function AppSidebar() {
  const { t } = useTranslation();
  const { state } = useSidebar();
  const location = useLocation();
  const { user } = useAuth();
  const collapsed = state === "collapsed";

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + "/");

  const exploreItems = [
    { title: t("nav.universities"), url: "/explore/universities", icon: Building2 },
    { title: t("nav.majors"), url: "/explore/majors", icon: GraduationCap },
    { title: t("nav.scholarships"), url: "/explore/scholarships", icon: Award },
    { title: t("nav.internships"), url: "/explore/internships", icon: Briefcase },
    { title: t("nav.mates"), url: "/explore/mates", icon: Users },
  ];

  const toolsItems = [
    { title: t("nav.advisor"), url: "/advisor", icon: Bot },
    { title: t("nav.extracurriculars"), url: "/extracurriculars", icon: Lightbulb },
  ];

  const learningItems = [
    { title: "Study Hub", url: "/learning/study", icon: PlayCircle },
    { title: t("nav.courses"), url: "/learning/courses", icon: BookOpen },
    { title: "Mock Tests", url: "/learning/mock-tests", icon: ClipboardCheck },
    { title: "Dictionary", url: "/learning/dictionary", icon: Languages },
    { title: t("nav.notebook"), url: "/learning/notebook", icon: Notebook },
    { title: t("nav.productivity"), url: "/learning/productivity", icon: ListTodo },
  ];

  const contentItems = [
    { title: t("nav.blog"), url: "/blog", icon: FileText },
    { title: t("nav.podcasts"), url: "/podcasts", icon: Headphones },
    { title: t("nav.books"), url: "/books", icon: Book },
  ];

  const accountItems = [
    { title: t("nav.dashboard"), url: "/dashboard", icon: LayoutDashboard },
    { title: t("nav.profile"), url: "/profile", icon: User },
  ];

  const renderMenuItems = (items: typeof exploreItems) =>
    items.map((item) => (
      <SidebarMenuItem key={item.url}>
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
                {t("common.search")}...
              </Button>
            </Link>
          </div>
        )}

        {/* Explore */}
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav.explore")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(exploreItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* AI Tools */}
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav.tools")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(toolsItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Learning */}
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav.learning")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(learningItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Content */}
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav.content")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderMenuItems(contentItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Account - Only show if logged in */}
        {user && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("nav.account")}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{renderMenuItems(accountItems)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-2">
        <ThemeToggle collapsed={collapsed} />
        {!user && !collapsed && (
          <Link to="/auth">
            <Button className="w-full">{t("nav.login")}</Button>
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
