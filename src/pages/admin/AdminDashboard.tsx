import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAllUsers, useUpdateUserRole, useDeleteUser } from "@/hooks/useAdmin";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Building2, BookOpen, FileText, Headphones, Book, Award, Video, PlayCircle, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";

const stats = [
  { title: "Users", icon: Users, url: "/admin/users", key: "profiles" },
  { title: "Universities", icon: Building2, url: "/admin/universities", key: "universities" },
  { title: "Courses", icon: BookOpen, url: "/admin/courses", key: "courses" },
  { title: "Study Hub", icon: PlayCircle, url: "/admin/study-hub", key: "learning_courses" },
  { title: "Mock Tests", icon: ClipboardList, url: "/admin/mock-tests", key: "mock_test_results" },
  { title: "Blog Posts", icon: FileText, url: "/admin/blog", key: "blog_posts" },
  { title: "Podcasts", icon: Headphones, url: "/admin/podcasts", key: "podcasts" },
  { title: "Books", icon: Book, url: "/admin/books", key: "books" },
  { title: "Videos", icon: Video, url: "/admin/videos", key: "videos" },
  { title: "Badges", icon: Award, url: "/admin/badges", key: "badges" },
];

export default function AdminDashboard() {
  const { data: users } = useAllUsers();
  const { items: universities } = useAdminCrud<any>("universities");
  const { items: courses } = useAdminCrud<any>("courses");
  const { items: learningCourses } = useAdminCrud<any>("learning_courses");
  const { items: mockTestResults } = useAdminCrud<any>("mock_test_results");
  const { items: blogPosts } = useAdminCrud<any>("blog_posts");
  const { items: podcasts } = useAdminCrud<any>("podcasts");
  const { items: books } = useAdminCrud<any>("books");
  const { items: videos } = useAdminCrud<any>("videos");
  const { items: badges } = useAdminCrud<any>("badges");

  const counts: Record<string, number> = {
    profiles: users?.length || 0,
    universities: universities.data?.length || 0,
    courses: courses.data?.length || 0,
    learning_courses: learningCourses.data?.length || 0,
    mock_test_results: mockTestResults.data?.length || 0,
    blog_posts: blogPosts.data?.length || 0,
    podcasts: podcasts.data?.length || 0,
    books: books.data?.length || 0,
    videos: videos.data?.length || 0,
    badges: badges.data?.length || 0,
  };

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <Link key={stat.key} to={stat.url}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <stat.icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{counts[stat.key]}</div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Link
              to="/admin/study-hub"
              className="p-4 border rounded-lg text-center hover:bg-muted transition-colors"
            >
              <PlayCircle className="h-6 w-6 mx-auto mb-2 text-primary" />
              <span className="text-sm font-medium">Add Study Course</span>
            </Link>
            <Link
              to="/admin/courses"
              className="p-4 border rounded-lg text-center hover:bg-muted transition-colors"
            >
              <BookOpen className="h-6 w-6 mx-auto mb-2 text-primary" />
              <span className="text-sm font-medium">Add Course</span>
            </Link>
            <Link
              to="/admin/blog"
              className="p-4 border rounded-lg text-center hover:bg-muted transition-colors"
            >
              <FileText className="h-6 w-6 mx-auto mb-2 text-primary" />
              <span className="text-sm font-medium">Write Blog Post</span>
            </Link>
            <Link
              to="/admin/podcasts"
              className="p-4 border rounded-lg text-center hover:bg-muted transition-colors"
            >
              <Headphones className="h-6 w-6 mx-auto mb-2 text-primary" />
              <span className="text-sm font-medium">Add Podcast</span>
            </Link>
            <Link
              to="/admin/books"
              className="p-4 border rounded-lg text-center hover:bg-muted transition-colors"
            >
              <Book className="h-6 w-6 mx-auto mb-2 text-primary" />
              <span className="text-sm font-medium">Add Book</span>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {users?.slice(0, 5).map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{user.full_name || "Unnamed User"}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    user.role === "admin" 
                      ? "bg-primary/10 text-primary" 
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {user.role}
                  </span>
                </div>
              ))}
              {(!users || users.length === 0) && (
                <p className="text-muted-foreground text-center py-4">No users yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
