import { useState, memo } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Play, Clock, Trophy, Target, ChevronRight, BookOpen, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { satTest, toeflTest, ieltsTest, MockTest } from "@/data/mockTestQuestions";
import { MockTestRunner } from "@/components/learning/MockTestRunner";
import { MockTestResults } from "@/components/learning/MockTestResults";
import { useMockTestResults } from "@/hooks/useMockTests";
import { useSubscription } from "@/hooks/useSubscription";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

// Memoized test card for better performance
const TestCard = memo(({ 
  test, 
  gradient, 
  description, 
  scoreRange, 
  latestScore,
  onStart,
  index
}: {
  test: MockTest;
  gradient: string;
  description: string;
  scoreRange: string;
  latestScore: { score: number; max: number; percent: number } | null;
  onStart: () => void;
  index: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.05, duration: 0.2 }}
  >
    <Card className={cn(
      "overflow-hidden h-full flex flex-col",
      "hover:shadow-lg hover:border-accent/20",
      "transition-all duration-150 card-interactive"
    )}>
      <div className={cn("h-2 bg-gradient-to-r", gradient)} />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{test.name}</CardTitle>
          <Badge variant="outline" className="uppercase font-bold text-[10px]">
            {test.type}
          </Badge>
        </div>
        <CardDescription className="text-sm">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col pt-0">
        <div className="grid grid-cols-3 gap-2 mb-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            <span>{test.totalTime}m</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" />
            <span>{test.sections.reduce((acc, s) => acc + s.questions.length, 0)} Q</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5" />
            <span>{scoreRange}</span>
          </div>
        </div>

        {latestScore && (
          <div className="bg-muted/50 rounded-lg p-2.5 mb-3">
            <p className="text-[10px] text-muted-foreground mb-0.5">Latest Score</p>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold">{latestScore.percent}%</span>
              <span className="text-xs text-muted-foreground">
                ({latestScore.score}/{latestScore.max})
              </span>
            </div>
          </div>
        )}

        <Button 
          className={cn(
            "w-full mt-auto bg-gradient-to-r hover:opacity-90",
            "press-effect",
            gradient
          )}
          onClick={onStart}
        >
          <Play className="h-4 w-4 mr-2" />
          Start Test
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </CardContent>
    </Card>
  </motion.div>
));

TestCard.displayName = "TestCard";

export default function MockTestsPage() {
  const { user } = useAuth();
  const { canAccessMockTests } = useSubscription();
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [showResults, setShowResults] = useState(false);
  const { data: testResults } = useMockTestResults();

  const tests = [
    { 
      test: satTest, 
      gradient: "from-blue-500 to-indigo-600",
      description: "Scholastic Assessment Test - College admission in the US",
      scoreRange: "400-1600"
    },
    { 
      test: toeflTest, 
      gradient: "from-amber-500 to-orange-600",
      description: "Test of English as a Foreign Language",
      scoreRange: "0-120"
    },
    { 
      test: ieltsTest, 
      gradient: "from-emerald-500 to-teal-600",
      description: "International English Language Testing System",
      scoreRange: "0-9"
    },
  ];

  const getLatestScore = (testType: string) => {
    const result = testResults?.find(r => r.test_type === testType);
    if (!result) return null;
    return { score: result.score, max: result.max_score, percent: Math.round((result.correct_answers / result.total_questions) * 100) };
  };

  if (!user) {
    return (
      <SidebarLayout>
        <div className="p-6 text-center py-20">
          <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Sign in to take Mock Tests</h2>
          <p className="text-muted-foreground mb-4">Track your progress and save your results</p>
          <Link to="/auth">
            <Button className="press-effect">Sign In</Button>
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  // Check subscription access
  if (!canAccessMockTests) {
    return (
      <SidebarLayout>
        <div className="p-6 max-w-2xl mx-auto">
          <SubscriptionGuard requiredTier="premium" featureName="Mock Tests">
            <div />
          </SubscriptionGuard>
        </div>
      </SidebarLayout>
    );
  }

  if (activeTest) {
    return (
      <MockTestRunner 
        test={activeTest} 
        onComplete={() => {
          setActiveTest(null);
          setShowResults(true);
        }}
        onExit={() => setActiveTest(null)}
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
      <div className="p-4 md:p-6 max-w-5xl mx-auto">
        {/* Header - Simplified */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Mock Tests</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Practice with real test-format questions
            </p>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowResults(true)}
            className="press-effect"
          >
            <Trophy className="h-4 w-4 mr-1.5" />
            Results
          </Button>
        </div>

        {/* Test Cards - Optimized Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tests.map(({ test, gradient, description, scoreRange }, index) => (
            <TestCard
              key={test.type}
              test={test}
              gradient={gradient}
              description={description}
              scoreRange={scoreRange}
              latestScore={getLatestScore(test.type)}
              onStart={() => setActiveTest(test)}
              index={index}
            />
          ))}
        </div>

        {/* Tips - Compact */}
        <Card className="mt-6 border-dashed">
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm font-medium">Quick Tips</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 px-4 pb-4">
            <div className="grid gap-1.5 sm:grid-cols-2 text-xs text-muted-foreground">
              <span>• Read questions carefully before answering</span>
              <span>• Manage time - don't get stuck on one question</span>
              <span>• Eliminate wrong answers first when unsure</span>
              <span>• Review answers if time permits</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}