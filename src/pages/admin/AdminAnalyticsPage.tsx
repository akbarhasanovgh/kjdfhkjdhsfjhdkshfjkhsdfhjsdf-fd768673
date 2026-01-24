import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  useUserGrowthStats,
  useContentStats,
  useRecentSignups,
  usePopularPages,
  useActiveUsers,
  usePageViewsAnalytics,
} from "@/hooks/useAnalytics";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Users,
  TrendingUp,
  Eye,
  BookOpen,
  Building2,
  FileText,
  Headphones,
  Book,
  Award,
  Activity,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { format, subDays, differenceInDays } from "date-fns";

const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))", "hsl(var(--muted-foreground))"];

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  trendValue,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  description?: string;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {(description || trendValue) && (
          <div className="flex items-center gap-1 mt-1">
            {trend === "up" && <ArrowUpRight className="h-3 w-3 text-green-500" />}
            {trend === "down" && <ArrowDownRight className="h-3 w-3 text-red-500" />}
            <p className="text-xs text-muted-foreground">
              {trendValue && <span className={trend === "up" ? "text-green-500" : trend === "down" ? "text-red-500" : ""}>{trendValue} </span>}
              {description}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminAnalyticsPage() {
  const { data: growthData, isLoading: growthLoading } = useUserGrowthStats();
  const { data: contentStats, isLoading: contentLoading } = useContentStats();
  const { data: recentSignups, isLoading: signupsLoading } = useRecentSignups(5);
  const { data: popularPages, isLoading: pagesLoading } = usePopularPages(7);
  const { data: activeUsers, isLoading: activeLoading } = useActiveUsers(14);
  const { data: pageViews, isLoading: viewsLoading } = usePageViewsAnalytics(7);

  const totalUsers = growthData?.[growthData.length - 1]?.totalUsers || 0;
  const lastWeekUsers = growthData?.filter(
    (d) => new Date(d.date) >= subDays(new Date(), 7)
  ).reduce((sum, d) => sum + d.newUsers, 0) || 0;

  const contentPieData = contentStats
    ? [
        { name: "Universities", value: contentStats.universities },
        { name: "Courses", value: contentStats.courses },
        { name: "Blog Posts", value: contentStats.blogs },
        { name: "Podcasts", value: contentStats.podcasts },
        { name: "Books", value: contentStats.books },
        { name: "Badges", value: contentStats.badges },
      ].filter((d) => d.value > 0)
    : [];

  const totalPageViews = pageViews?.length || 0;

  return (
    <AdminLayout title="Analytics Dashboard">
      <div className="space-y-6">
        {/* Overview Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            title="Total Users"
            value={totalUsers}
            icon={Users}
            trend="up"
            trendValue={`+${lastWeekUsers}`}
            description="this week"
          />
          <StatCard
            title="Page Views (7d)"
            value={totalPageViews}
            icon={Eye}
            description="last 7 days"
          />
          <StatCard
            title="Content Items"
            value={contentStats ? Object.values(contentStats).reduce((a, b) => a + b, 0) : 0}
            icon={BookOpen}
            description="total across all types"
          />
          <StatCard
            title="Active Days"
            value={activeUsers?.length || 0}
            icon={Activity}
            description="with user activity"
          />
        </div>

        <Tabs defaultValue="growth" className="space-y-4">
          <TabsList>
            <TabsTrigger value="growth">User Growth</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="pages">Popular Pages</TabsTrigger>
          </TabsList>

          {/* User Growth Tab */}
          <TabsContent value="growth" className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    User Growth Over Time
                  </CardTitle>
                  <CardDescription>Cumulative user registrations</CardDescription>
                </CardHeader>
                <CardContent>
                  {growthLoading ? (
                    <div className="h-[300px] flex items-center justify-center">
                      <div className="animate-pulse text-muted-foreground">Loading...</div>
                    </div>
                  ) : growthData && growthData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={growthData.slice(-30)}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={(date) => format(new Date(date), "MMM d")}
                          className="text-xs"
                        />
                        <YAxis className="text-xs" />
                        <Tooltip
                          labelFormatter={(date) => format(new Date(date as string), "MMM d, yyyy")}
                          contentStyle={{
                            backgroundColor: "hsl(var(--background))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="totalUsers"
                          stroke="hsl(var(--primary))"
                          fill="hsl(var(--primary) / 0.2)"
                          name="Total Users"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      No data available yet
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Recent Signups
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {signupsLoading ? (
                    <div className="space-y-3">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="h-12 bg-muted animate-pulse rounded" />
                      ))}
                    </div>
                  ) : recentSignups && recentSignups.length > 0 ? (
                    <div className="space-y-3">
                      {recentSignups.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{user.full_name || "Unnamed"}</p>
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          </div>
                          <Badge variant="outline" className="shrink-0 text-xs">
                            {format(new Date(user.created_at), "MMM d")}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No signups yet</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Daily Active Users
                </CardTitle>
                <CardDescription>Unique users per day (last 14 days)</CardDescription>
              </CardHeader>
              <CardContent>
                {activeLoading ? (
                  <div className="h-[300px] flex items-center justify-center">
                    <div className="animate-pulse text-muted-foreground">Loading...</div>
                  </div>
                ) : activeUsers && activeUsers.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={activeUsers}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(date) => format(new Date(date), "MMM d")}
                        className="text-xs"
                      />
                      <YAxis className="text-xs" />
                      <Tooltip
                        labelFormatter={(date) => format(new Date(date as string), "MMM d, yyyy")}
                        contentStyle={{
                          backgroundColor: "hsl(var(--background))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="activeUsers" fill="hsl(var(--primary))" name="Active Users" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No activity data yet</p>
                      <p className="text-sm">Activity tracking starts when users browse pages</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Content Tab */}
          <TabsContent value="content" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Content Distribution</CardTitle>
                  <CardDescription>Breakdown by content type</CardDescription>
                </CardHeader>
                <CardContent>
                  {contentLoading ? (
                    <div className="h-[300px] flex items-center justify-center">
                      <div className="animate-pulse text-muted-foreground">Loading...</div>
                    </div>
                  ) : contentPieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={contentPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {contentPieData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--background))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      No content yet
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Content Counts</CardTitle>
                  <CardDescription>Items per category</CardDescription>
                </CardHeader>
                <CardContent>
                  {contentLoading ? (
                    <div className="space-y-3">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="h-10 bg-muted animate-pulse rounded" />
                      ))}
                    </div>
                  ) : contentStats ? (
                    <div className="space-y-3">
                      {[
                        { label: "Universities", value: contentStats.universities, icon: Building2 },
                        { label: "Courses", value: contentStats.courses, icon: BookOpen },
                        { label: "Blog Posts", value: contentStats.blogs, icon: FileText },
                        { label: "Podcasts", value: contentStats.podcasts, icon: Headphones },
                        { label: "Books", value: contentStats.books, icon: Book },
                        { label: "Badges", value: contentStats.badges, icon: Award },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                          <div className="flex items-center gap-3">
                            <item.icon className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium text-sm">{item.label}</span>
                          </div>
                          <Badge variant="secondary">{item.value}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Popular Pages Tab */}
          <TabsContent value="pages" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Most Visited Pages
                </CardTitle>
                <CardDescription>Top 10 pages in the last 7 days</CardDescription>
              </CardHeader>
              <CardContent>
                {pagesLoading ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="h-12 bg-muted animate-pulse rounded" />
                    ))}
                  </div>
                ) : popularPages && popularPages.length > 0 ? (
                  <div className="space-y-2">
                    {popularPages.map((page, index) => (
                      <div
                        key={page.path}
                        className="flex items-center gap-4 p-3 rounded-lg bg-muted/50"
                      >
                        <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                          {index + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{page.path}</p>
                        </div>
                        <Badge>{page.views} views</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No page views recorded yet</p>
                    <p className="text-sm">Views will appear as users browse the app</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
