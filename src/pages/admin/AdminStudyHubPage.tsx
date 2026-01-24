import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminCrudTable, FieldConfig } from "@/components/admin/AdminCrudTable";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Video, BookOpen, ArrowLeft } from "lucide-react";

interface LearningCourse {
  id: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  instructor: string | null;
  thumbnail_url: string | null;
  total_duration: string | null;
  is_featured: boolean | null;
  created_at: string;
}

interface LearningVideo {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  youtube_video_id: string;
  duration: string | null;
  order_index: number;
  created_at: string;
}

const courseFields: FieldConfig[] = [
  { name: "title", label: "Course Title", type: "text", required: true, placeholder: "Introduction to Calculus" },
  { name: "description", label: "Description", type: "textarea", placeholder: "Course description..." },
  { 
    name: "category", 
    label: "Category", 
    type: "select",
    required: true,
    options: [
      { value: "Math", label: "Math" },
      { value: "Science", label: "Science" },
      { value: "English", label: "English" },
      { value: "SAT Prep", label: "SAT Prep" },
      { value: "TOEFL Prep", label: "TOEFL Prep" },
      { value: "IELTS Prep", label: "IELTS Prep" },
      { value: "Essay Writing", label: "Essay Writing" },
      { value: "College Apps", label: "College Apps" },
      { value: "Programming", label: "Programming" },
    ]
  },
  { 
    name: "level", 
    label: "Level", 
    type: "select",
    options: [
      { value: "Beginner", label: "Beginner" },
      { value: "Intermediate", label: "Intermediate" },
      { value: "Advanced", label: "Advanced" },
    ]
  },
  { name: "instructor", label: "Instructor", type: "text", placeholder: "John Doe" },
  { name: "thumbnail_url", label: "Thumbnail URL", type: "text", placeholder: "https://..." },
  { name: "total_duration", label: "Total Duration", type: "text", placeholder: "10 hours" },
  { name: "is_featured", label: "Featured Course", type: "switch" },
];

export default function AdminStudyHubPage() {
  const [selectedCourse, setSelectedCourse] = useState<LearningCourse | null>(null);
  const { items: courses, create: createCourse, update: updateCourse, remove: removeCourse } = useAdminCrud<LearningCourse>("learning_courses");
  const { items: allVideos, create: createVideo, update: updateVideo, remove: removeVideo } = useAdminCrud<LearningVideo>("learning_videos");

  const courseVideos = allVideos.data?.filter(v => v.course_id === selectedCourse?.id) || [];

  const courseColumns = [
    { key: "title" as const, label: "Title" },
    { 
      key: "category" as const, 
      label: "Category",
      render: (item: LearningCourse) => <Badge variant="outline">{item.category}</Badge>
    },
    { 
      key: "level" as const, 
      label: "Level",
      render: (item: LearningCourse) => item.level ? <Badge variant="secondary">{item.level}</Badge> : "-"
    },
    { key: "instructor" as const, label: "Instructor" },
    { 
      key: "is_featured" as const, 
      label: "Featured",
      render: (item: LearningCourse) => item.is_featured ? <Badge>Featured</Badge> : "-"
    },
  ];

  const videoFields: FieldConfig[] = [
    { name: "title", label: "Video Title", type: "text", required: true, placeholder: "Lesson 1: Introduction" },
    { name: "description", label: "Description", type: "textarea", placeholder: "Video description..." },
    { name: "youtube_video_id", label: "YouTube Video ID", type: "text", required: true, placeholder: "dQw4w9WgXcQ" },
    { name: "duration", label: "Duration", type: "text", placeholder: "15:30" },
    { name: "order_index", label: "Order", type: "number", placeholder: "1" },
  ];

  const videoColumns = [
    { key: "order_index" as const, label: "#" },
    { key: "title" as const, label: "Title" },
    { key: "youtube_video_id" as const, label: "YouTube ID" },
    { key: "duration" as const, label: "Duration" },
  ];

  if (selectedCourse) {
    return (
      <AdminLayout title="Study Hub - Manage Videos">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setSelectedCourse(null)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Courses
            </Button>
            <div>
              <h3 className="text-lg font-semibold">{selectedCourse.title}</h3>
              <p className="text-sm text-muted-foreground">Manage playlist videos for this course</p>
            </div>
          </div>

          <AdminCrudTable
            title="Video"
            items={courseVideos.sort((a, b) => a.order_index - b.order_index)}
            isLoading={allVideos.isLoading}
            columns={videoColumns}
            fields={videoFields}
            onCreate={(data) => createVideo.mutate({ ...data, course_id: selectedCourse.id })}
            onUpdate={(data) => updateVideo.mutate(data)}
            onDelete={(id) => removeVideo.mutate(id)}
            isCreating={createVideo.isPending}
            isUpdating={updateVideo.isPending}
            isDeleting={removeVideo.isPending}
          />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Study Hub Management">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Learning Courses
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>Create YouTube playlists as courses. Click on a course row to manage its videos.</p>
          </CardContent>
        </Card>

        <AdminCrudTable
          title="Course"
          items={courses.data}
          isLoading={courses.isLoading}
          columns={[
            ...courseColumns,
            {
              key: "videos" as const,
              label: "Videos",
              render: (item: LearningCourse) => {
                const count = allVideos.data?.filter(v => v.course_id === item.id).length || 0;
                return (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCourse(item);
                    }}
                  >
                    <Video className="h-3 w-3 mr-1" />
                    {count} videos
                  </Button>
                );
              }
            }
          ]}
          fields={courseFields}
          onCreate={(data) => createCourse.mutate(data)}
          onUpdate={(data) => updateCourse.mutate(data)}
          onDelete={(id) => removeCourse.mutate(id)}
          isCreating={createCourse.isPending}
          isUpdating={updateCourse.isPending}
          isDeleting={removeCourse.isPending}
        />
      </div>
    </AdminLayout>
  );
}
