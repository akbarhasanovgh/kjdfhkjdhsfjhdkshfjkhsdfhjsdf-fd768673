import { useState, memo } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Play, Clock, Trophy, Target, ChevronRight, BookOpen, Lock, FileText, Sparkles, GraduationCap } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { satTest, toeflTest, ieltsTest, MockTest } from "@/data/mockTestQuestions";
import { MockTestRunner } from "@/components/learning/MockTestRunner";
import { ExamTestRunner } from "@/components/learning/ExamTestRunner";
import { MockTestResults } from "@/components/learning/MockTestResults";
import { useMockTestResults } from "@/hooks/useMockTests";
import { useSubscription } from "@/hooks/useSubscription";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import { useCustomTests, useCustomTestQuestions, CustomTest } from "@/hooks/useCustomTests";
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

const TestCard = memo(({ 
  test, 
  color, 
  description, 
  scoreRange, 
  latestScore,
  onStart,
  index
}: {
  test: MockTest;
  color: "blue" | "yellow" | "green";
  description: string;
  scoreRange: string;
  latestScore: { score: number; max: number; percent: number } | null;
  onStart: () => void;
  index: number;
}) => {
  const colorClasses = {
    blue: {
      bg: "bg-blue-brand",
      text: "text-blue-brand",
      border: "border-blue-brand",
      badge: "bg-blue-brand text-white"
    },
    yellow: {
      bg: "bg-yellow-brand",
      text: "text-yellow-brand",
      border: "border-yellow-brand",
      badge: "bg-yellow-brand text-foreground"
    },
    green: {
      bg: "bg-green-brand",
      text: "text-green-brand",
      border: "border-green-brand",
      badge: "bg-green-brand text-white"
    }
  };

  const colors = colorClasses[color];

  return (
    <motion.div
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
        {/* Color bar */}
        <div className={cn("h-3", colors.bg)} />
        
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-lg font-black uppercase tracking-tight">
              {test.name}
            </CardTitle>
            <Badge className={cn("font-black text-[10px] uppercase border-0", colors.badge)}>
              {test.type}
            </Badge>
          </div>
          <CardDescription className="text-sm leading-relaxed">
            {description}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col pt-0">
          {/* Stats grid */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="bg-secondary border-2 border-foreground p-2 text-center">
              <Clock className="h-4 w-4 mx-auto mb-1" />
              <span className="text-xs font-bold">{test.totalTime}m</span>
            </div>
            <div className="bg-secondary border-2 border-foreground p-2 text-center">
              <Target className="h-4 w-4 mx-auto mb-1" />
              <span className="text-xs font-bold">{test.sections.reduce((acc, s) => acc + s.questions.length, 0)} Q</span>
            </div>
            <div className="bg-secondary border-2 border-foreground p-2 text-center">
              <Trophy className="h-4 w-4 mx-auto mb-1" />
              <span className="text-xs font-bold">{scoreRange}</span>
            </div>
          </div>

          {/* Latest score */}
          {latestScore && (
            <div className={cn("border-2 p-3 mb-4", colors.border)}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                Latest Score
              </p>
              <div className="flex items-baseline gap-2">
                <span className={cn("text-3xl font-black", colors.text)}>
                  {latestScore.percent}%
                </span>
                <span className="text-xs text-muted-foreground font-medium">
                  ({latestScore.score}/{latestScore.max})
                </span>
              </div>
            </div>
          )}

          <Button 
            className={cn(
              "w-full mt-auto font-bold uppercase tracking-wide",
              colors.bg,
              color === "yellow" ? "text-foreground" : "text-white",
              "hover:opacity-90 border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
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
  );
});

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
      <div className="h-3 bg-pink-brand" />
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg font-black uppercase tracking-tight">
            {test.title}
          </CardTitle>
          <Badge className="bg-pink-brand text-white font-black text-[10px] uppercase border-0">
            {test.category || "Custom"}
          </Badge>
        </div>
        <CardDescription className="text-sm line-clamp-2 leading-relaxed">
          {test.description || "Custom test created by admin"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col pt-0">
        <div className="flex items-center gap-4 mb-4">
          <div className="bg-secondary border-2 border-foreground p-2 flex items-center gap-2">
            <Target className="h-4 w-4" />
            <span className="text-xs font-bold">{questionCount} Questions</span>
          </div>
        </div>

        <Button 
          className={cn(
            "w-full mt-auto font-bold uppercase tracking-wide",
            "bg-pink-brand text-white hover:opacity-90",
            "border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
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
          <Card className="border-2 border-foreground">
            <CardHeader className="bg-green-brand text-white">
              <CardTitle className="font-black uppercase tracking-tight">
                Test Complete: {test.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              <div className="text-center py-6 border-2 border-foreground bg-secondary">
                <div className="text-6xl font-black text-green-brand mb-2">
                  {Math.round((correctCount / totalQuestions) * 100)}%
                </div>
                <p className="text-muted-foreground font-medium">
                  {correctCount} of {totalQuestions} correct
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="font-black uppercase tracking-tight">Review Answers</h3>
                {questions.map((q, idx) => (
                  <div key={q.id} className={cn(
                    "p-4 border-2",
                    answers[idx] === q.correct_answer 
                      ? "border-green-brand bg-green-brand/10" 
                      : "border-coral-brand bg-coral-brand/10"
                  )}>
                    <p className="font-bold mb-2">Q{idx + 1}: {q.question}</p>
                    {q.question_image_url && (
                      <img src={q.question_image_url} alt="" className="max-h-32 border-2 border-foreground mb-2" />
                    )}
                    <p className="text-sm">
                      Your answer: <strong>{q.options[answers[idx]] || "Not answered"}</strong>
                    </p>
                    {answers[idx] !== q.correct_answer && (
                      <p className="text-sm text-green-brand font-bold">
                        Correct: {q.options[q.correct_answer]}
                      </p>
                    )}
                    {q.explanation && (
                      <p className="text-sm text-muted-foreground mt-2 italic">{q.explanation}</p>
                    )}
                  </div>
                ))}
              </div>

              <Button 
                onClick={onComplete} 
                className="w-full bg-foreground text-background font-bold uppercase tracking-wide border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
              >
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
            <h1 className="text-xl font-black uppercase tracking-tight">{test.title}</h1>
            <p className="text-sm text-muted-foreground font-medium">
              Question {currentIndex + 1} of {totalQuestions}
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={onExit}
            className="font-bold uppercase border-2 border-foreground"
          >
            Exit
          </Button>
        </div>

        <Card className="border-2 border-foreground">
          <CardContent className="p-6">
            <div className="mb-6">
              <p className="text-lg font-bold mb-4">{currentQuestion.question}</p>
              {currentQuestion.question_image_url && (
                <img 
                  src={currentQuestion.question_image_url} 
                  alt="Question" 
                  className="max-h-64 border-2 border-foreground mb-4"
                />
              )}
            </div>

            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAnswer(idx)}
                  className={cn(
                    "w-full p-4 border-2 text-left transition-all font-medium",
                    answers[currentIndex] === idx 
                      ? "border-blue-brand bg-blue-brand/10" 
                      : "border-foreground hover:bg-secondary"
                  )}
                >
                  <span className="font-black mr-2">{String.fromCharCode(65 + idx)}.</span>
                  {option}
                </button>
              ))}
            </div>

            <div className="flex justify-between mt-6">
              <Button 
                variant="outline" 
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="font-bold uppercase border-2 border-foreground"
              >
                Previous
              </Button>
              {currentIndex < totalQuestions - 1 ? (
                <Button 
                  onClick={handleNext}
                  className="bg-foreground text-background font-bold uppercase border-2 border-foreground"
                >
                  Next
                </Button>
              ) : (
                <Button 
                  onClick={handleSubmit}
                  className="bg-green-brand text-white font-bold uppercase border-2 border-foreground"
                >
                  Submit Test
                </Button>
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
  const [activeExamPassage, setActiveExamPassage] = useState<ExamPassage | null>(null);
  const [showResults, setShowResults] = useState(false);
  const { data: testResults } = useMockTestResults();
  const { data: customTests } = useCustomTests();
  const { data: customQuestions } = useCustomTestQuestions(activeCustomTest?.id);
  const { data: examPassages } = useExamPassages();
  const { data: examQuestions } = useExamQuestions(activeExamPassage?.id);

  const activeCustomTests = customTests?.filter(t => t.is_active) || [];

  const tests = [
    { 
      test: satTest, 
      color: "blue" as const,
      description: "Scholastic Assessment Test - College admission in the US",
      scoreRange: "400-1600"
    },
    { 
      test: toeflTest, 
      color: "yellow" as const,
      description: "Test of English as a Foreign Language",
      scoreRange: "0-120"
    },
    { 
      test: ieltsTest, 
      color: "green" as const,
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
          {/* Standardized Tests Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="mb-10"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-brand flex items-center justify-center">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-xl font-black uppercase tracking-tight">Standardized Tests</h2>
            </div>
            
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {tests.map(({ test, color, description, scoreRange }, index) => (
                <TestCard
                  key={test.type}
                  test={test}
                  color={color}
                  description={description}
                  scoreRange={scoreRange}
                  latestScore={getLatestScore(test.type)}
                  onStart={() => setActiveTest(test)}
                  index={index}
                />
              ))}
            </div>
          </motion.div>

          {/* Exam-Grade Passages Section */}
          {examPassages && examPassages.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.3 }}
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
          )}

          {/* Custom Tests Section */}
          {activeCustomTests.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.3 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-pink-brand flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <h2 className="text-xl font-black uppercase tracking-tight">Practice Tests</h2>
              </div>
              
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
            </motion.div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
