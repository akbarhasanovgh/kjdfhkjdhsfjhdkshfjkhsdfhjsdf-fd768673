import { CheckCircle2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useAllCoursesProgress } from "@/hooks/useLearningProgress";
import { useAuth } from "@/lib/auth";

interface CourseProgressBadgeProps {
  courseId: string;
  variant?: "default" | "compact";
}

export function CourseProgressBadge({ courseId, variant = "default" }: CourseProgressBadgeProps) {
  const { user } = useAuth();
  const { data: coursesProgress, isLoading } = useAllCoursesProgress();

  // Don't render anything if not logged in or still loading
  if (!user || isLoading) return null;
  
  // No progress data yet
  if (!coursesProgress) return null;

  const progress = coursesProgress[courseId];
  
  // No progress for this course at all, or zero completed videos
  if (!progress || progress.completedVideos === 0) return null;

  // Course is fully completed - show only the badge (no progress bar)
  if (progress.isCompleted) {
    if (variant === "compact") {
      return (
        <div className="flex items-center gap-1.5 text-emerald-600 mt-2">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">Completed</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 text-emerald-600 mb-3">
        <CheckCircle2 className="h-4 w-4" />
        <span className="text-sm font-medium">Completed</span>
      </div>
    );
  }

  // Course is in progress - show progress bar
  if (variant === "compact") {
    return (
      <div className="space-y-1 mt-2">
        <Progress value={progress.progressPercent} className="h-1.5" />
        <span className="text-[10px] text-muted-foreground">{progress.progressPercent}% complete</span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 mb-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Progress</span>
        <span className="font-medium">{progress.progressPercent}%</span>
      </div>
      <Progress value={progress.progressPercent} className="h-1.5" />
    </div>
  );
}