import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Play, Trophy, ChevronRight, BookOpen, FileText } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ExamTestRunner } from "@/components/learning/ExamTestRunner";
import { MockTestResults } from "@/components/learning/MockTestResults";
import { useSubscription } from "@/hooks/useSubscription";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import { useExamPassages, useExamQuestions, ExamPassage } from "@/hooks/useExamPassages";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.3 }
  })
};

export default function MockTestsPage() {
  const { user } = useAuth();
  const { canAccessMockTests } = useSubscription();
  const [activeExamPassage, setActiveExamPassage] = useState<ExamPassage | null>(null);
  const [showResults, setShowResults] = useState(false);
  const { data: examPassages } = useExamPassages();
  const { data: examQuestions } = useExamQuestions(activeExamPassage?.id);

  if (!user) {
    return (
      <SidebarLayout>
        <div className="p-6 text-center py-20">
          <div className="w-20 h-20 bg-coral border-2 border-foreground mx-auto mb-6 flex items-center justify-center">
            <BookOpen className="h-10 w-10 text-foreground" />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight mb-2">Sign in to take Tests</h2>
          <p className="text-muted-foreground mb-6">Track your progress and save your results</p>
          <Link to="/auth">
            <Button className="bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
              Sign In
            </Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  if (!canAccessMockTests) {
    return (
      <SidebarLayout>
        <div className="p-6 max-w-2xl mx-auto">
          <SubscriptionGuard requiredTier="premium" featureName="Tests">
            <div />
          </SubscriptionGuard>
        </div>
      </SidebarLayout>
    );
  }

  // Exam passage runner
  if (activeExamPassage && examQuestions && examQuestions.length > 0) {
    return (
      <ExamTestRunner
        passage={activeExamPassage}
        questions={examQuestions}
        onComplete={() => {
          setActiveExamPassage(null);
          setShowResults(true);
        }}
        onExit={() => setActiveExamPassage(null)}
      />
    );
  }

  if (showResults) {
    return (
      <SidebarLayout>
        <div className="p-4 md:p-6">
          <MockTestResults onBack={() => setShowResults(false)} />
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="min-h-screen">
        {/* Bauhaus Header */}
        <div className="bg-coral border-b-4 border-foreground">
          <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-foreground border-2 border-foreground flex items-center justify-center shrink-0">
                  <FileText className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-foreground uppercase tracking-tight">
                    Tests
                  </h1>
                  <p className="text-foreground/80 font-medium mt-1">
                    Practice with real test-format questions
                  </p>
                </div>
              </div>
              
              <Button 
                variant="outline" 
                onClick={() => setShowResults(true)}
                className="bg-white text-foreground font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal self-start md:self-auto"
              >
                <Trophy className="h-4 w-4 mr-2" />
                View Results
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-5xl mx-auto px-4 py-8">
          {/* Exam-Grade Passages Section */}
          {examPassages && examPassages.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.3 }}
              className="mb-10"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-green-brand flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-black uppercase tracking-tight">Reading Passages</h2>
                  <p className="text-sm text-muted-foreground">Exam-grade IELTS & SAT reading exercises</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {examPassages.map((passage, index) => (
                  <motion.div
                    key={passage.id}
                    custom={index}
                    initial="hidden"
                    animate="visible"
                    variants={fadeInUp}
                  >
                    <Card className={cn(
                      "overflow-hidden h-full flex flex-col",
                      "hover:shadow-brutal hover:-translate-y-1",
                      "transition-all duration-200"
                    )}>
                      <div className={cn("h-3", passage.exam_type.startsWith("ielts") ? "bg-green-brand" : "bg-blue-brand")} />
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-sm font-black uppercase tracking-tight line-clamp-2">
                            {passage.title}
                          </CardTitle>
                          <Badge className={cn(
                            "font-black text-[10px] uppercase border-0 shrink-0",
                            passage.exam_type.startsWith("ielts") ? "bg-green-brand text-white" : "bg-blue-brand text-white"
                          )}>
                            {passage.exam_type.replace("_", " ")}
                          </Badge>
                        </div>
                        <CardDescription className="text-xs line-clamp-2">
                          {passage.topic_category} • {passage.word_count} words
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1 flex flex-col pt-0">
                        <div className="flex flex-wrap gap-1 mb-3">
                          <Badge variant="outline" className="text-[10px]">
                            {passage.difficulty_level}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            ~{passage.estimated_reading_time_minutes}m
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            {passage.vocabulary_level}
                          </Badge>
                        </div>
                        <Button
                          className={cn(
                            "w-full mt-auto font-bold uppercase tracking-wide text-white",
                            passage.exam_type.startsWith("ielts") ? "bg-green-brand" : "bg-blue-brand",
                            "hover:opacity-90 border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                          )}
                          onClick={() => setActiveExamPassage(passage)}
                        >
                          <Play className="h-4 w-4 mr-2" />
                          Start
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="text-center py-20">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h2 className="text-xl font-black uppercase tracking-tight mb-2">No Tests Available Yet</h2>
              <p className="text-muted-foreground">Check back soon for new reading passages and exercises.</p>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
