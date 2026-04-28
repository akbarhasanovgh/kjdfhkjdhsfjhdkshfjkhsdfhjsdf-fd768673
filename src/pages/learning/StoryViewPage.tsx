// StoryViewPage — single-story reader route (/learning/experiments/story/:id).
// Loads the story by id and hands off to <StoryReader />.

import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { SidebarLayout } from "@/components/SidebarLayout";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useAiStory } from "@/hooks/useAiStories";
import { StoryReader } from "@/components/experiments/StoryReader";
import { useSEO } from "@/hooks/useSEO";

export default function StoryViewPage() {
  const { storyId } = useParams<{ storyId: string }>();
  const { data: story, isLoading, error } = useAiStory(storyId);

  useSEO({
    title: story
      ? `${story.title} — Hikoya | EduPath`
      : "Hikoya | EduPath",
    description: story
      ? `${story.exam_type.toUpperCase()} so'zlari bilan AI hikoya. ${story.word_count} so'z, ${Math.round(story.reading_time_seconds / 60)} daqiqa.`
      : undefined,
  });

  return (
    <SidebarLayout>
      <div className="max-w-3xl mx-auto px-4 pt-4 sm:pt-6">
        <Button asChild variant="ghost" size="sm" className="rounded-full -ml-2">
          <Link to="/learning/experiments" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Eksperimentlar
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-10 space-y-6">
          <Skeleton className="aspect-[21/9] rounded-3xl" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      ) : error || !story ? (
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 text-center">
          <h1 className="text-2xl font-semibold tracking-tight mb-2">
            Hikoya topilmadi
          </h1>
          <p className="text-muted-foreground mb-6">
            Bu hikoya o'chirilgan yoki nashr qilinmagan bo'lishi mumkin.
          </p>
          <Button asChild className="rounded-full">
            <Link to="/learning/experiments">Eksperimentlarga qaytish</Link>
          </Button>
        </div>
      ) : (
        <StoryReader story={story} />
      )}
    </SidebarLayout>
  );
}
