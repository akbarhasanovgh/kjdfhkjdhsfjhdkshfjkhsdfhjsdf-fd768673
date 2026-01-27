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
import { useCustomTests, useCustomTestQuestions, CustomTest } from "@/hooks/useCustomTests";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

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

const CustomTestCard = memo(({ 
  test, 
  questionCount,
  onStart,
  index
}: {
  test: CustomTest;
  questionCount: number;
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
      <div className="h-2 bg-gradient-to-r from-violet-500 to-purple-600" />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{test.title}</CardTitle>
          <Badge variant="outline" className="uppercase font-bold text-[10px]">
            {test.category || "Custom"}
          </Badge>
        </div>
        <CardDescription className="text-sm line-clamp-2">
          {test.description || "Custom test created by admin"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col pt-0">
        <div className="flex items-center gap-4 mb-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" />
            <span>{questionCount} Questions</span>
          </div>
        </div>

        <Button 
          className={cn(
            "w-full mt-auto bg-gradient-to-r from-violet-500 to-purple-600 hover:opacity-90",
            "press-effect"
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

CustomTestCard.displayName = "CustomTestCard";

function CustomTestRunner({ 
  test, 
  questions, 
  onComplete, 
  onExit 
}: { 
  test: CustomTest; 
  questions: Array<{
    id: string;
    question: string;
    question_image_url: string | null;
    options: string[];
    correct_answer: number;
    explanation: string | null;
  }>;
  onComplete: () => void;
  onExit: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;

  const handleAnswer = (optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [currentIndex]: optionIndex }));
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleSubmit = () => {
    setShowResults(true);
  };

  if (showResults) {
    const correctCount = questions.reduce((acc, q, idx) => {
      return acc + (answers[idx] === q.correct_answer ? 1 : 0);
    }, 0);

    return (
      <SidebarLayout>
        <div className="p-4 md:p-6 max-w-3xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Test Complete: {test.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center py-6">
                <div className="text-5xl font-bold mb-2">
                  {Math.round((correctCount / totalQuestions) * 100)}%
                </div>
                <p className="text-muted-foreground">
                  {correctCount} of {totalQuestions} correct
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Review Answers</h3>
                {questions.map((q, idx) => (
                  <div key={q.id} className={cn(
                    "p-4 rounded-lg border",
                    answers[idx] === q.correct_answer 
                      ? "bg-green-50 dark:bg-green-900/20 border-green-200" 
                      : "bg-red-50 dark:bg-red-900/20 border-red-200"
                  )}>
                    <p className="font-medium mb-2">Q{idx + 1}: {q.question}</p>
                    {q.question_image_url && (
                      <img src={q.question_image_url} alt="" className="max-h-32 rounded mb-2" />
                    )}
                    <p className="text-sm">
                      Your answer: <strong>{q.options[answers[idx]] || "Not answered"}</strong>
                    </p>
                    {answers[idx] !== q.correct_answer && (
                      <p className="text-sm text-green-600 dark:text-green-400">
                        Correct: <strong>{q.options[q.correct_answer]}</strong>
                      </p>
                    )}
                    {q.explanation && (
                      <p className="text-sm text-muted-foreground mt-2 italic">{q.explanation}</p>
                    )}
                  </div>
                ))}
              </div>

              <Button onClick={onComplete} className="w-full">
                Back to Tests
              </Button>
            </CardContent>
          </Card>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="p-4 md:p-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold">{test.title}</h1>
            <p className="text-sm text-muted-foreground">
              Question {currentIndex + 1} of {totalQuestions}
            </p>
          </div>
          <Button variant="outline" onClick={onExit}>Exit</Button>
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="mb-6">
              <p className="text-lg font-medium mb-4">{currentQuestion.question}</p>
              {currentQuestion.question_image_url && (
                <img 
                  src={currentQuestion.question_image_url} 
                  alt="Question" 
                  className="max-h-64 rounded-lg mb-4"
                />
              )}
            </div>

            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAnswer(idx)}
                  className={cn(
                    "w-full p-4 rounded-lg border text-left transition-all",
                    answers[currentIndex] === idx 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <span className="font-medium mr-2">{String.fromCharCode(65 + idx)}.</span>
                  {option}
                </button>
              ))}
            </div>

            <div className="flex justify-between mt-6">
              <Button 
                variant="outline" 
                onClick={handlePrev}
                disabled={currentIndex === 0}
              >
                Previous
              </Button>
              {currentIndex < totalQuestions - 1 ? (
                <Button onClick={handleNext}>Next</Button>
              ) : (
                <Button onClick={handleSubmit}>Submit Test</Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}

export default function MockTestsPage() {
  const { user } = useAuth();
  const { canAccessMockTests } = useSubscription();
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [activeCustomTest, setActiveCustomTest] = useState<CustomTest | null>(null);
  const [showResults, setShowResults] = useState(false);
  const { data: testResults } = useMockTestResults();
  const { data: customTests } = useCustomTests();
  const { data: customQuestions } = useCustomTestQuestions(activeCustomTest?.id);

  const activeCustomTests = customTests?.filter(t => t.is_active) || [];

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
          <h2 className="text-xl font-semibold mb-2">Sign in to take Tests</h2>
          <p className="text-muted-foreground mb-4">Track your progress and save your results</p>
          <Link to="/auth">
            <Button className="press-effect">Sign In</Button>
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

  if (activeCustomTest && customQuestions) {
    return (
      <CustomTestRunner
        test={activeCustomTest}
        questions={customQuestions}
        onComplete={() => setActiveCustomTest(null)}
        onExit={() => setActiveCustomTest(null)}
      />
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
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Tests</h1>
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

        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-4">Standardized Tests</h2>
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
        </div>

        {activeCustomTests.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-4">Practice Tests</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeCustomTests.map((test, index) => (
                <CustomTestCard
                  key={test.id}
                  test={test}
                  questionCount={0}
                  onStart={() => setActiveCustomTest(test)}
                  index={index}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}