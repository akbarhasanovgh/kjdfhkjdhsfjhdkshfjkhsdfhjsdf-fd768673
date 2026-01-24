import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Clock, Trophy, Target, ChevronRight, BookOpen } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { satTest, toeflTest, ieltsTest, MockTest } from "@/data/mockTestQuestions";
import { MockTestRunner } from "@/components/learning/MockTestRunner";
import { MockTestResults } from "@/components/learning/MockTestResults";
import { useMockTestResults } from "@/hooks/useMockTests";
import { Link } from "react-router-dom";

export default function MockTestsPage() {
  const { user } = useAuth();
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [showResults, setShowResults] = useState(false);
  const { data: testResults } = useMockTestResults();

  const tests = [
    { 
      test: satTest, 
      color: "bg-blue-500",
      gradient: "from-blue-500 to-indigo-600",
      description: "Scholastic Assessment Test - College admission in the US",
      scoreRange: "400-1600"
    },
    { 
      test: toeflTest, 
      color: "bg-amber-500",
      gradient: "from-amber-500 to-orange-600",
      description: "Test of English as a Foreign Language",
      scoreRange: "0-120"
    },
    { 
      test: ieltsTest, 
      color: "bg-emerald-500",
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
            <Button>Sign In</Button>
          </Link>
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
        <div className="p-6">
          <MockTestResults onBack={() => setShowResults(false)} />
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="p-6 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-bold">Mock Tests</h1>
            <Button variant="outline" onClick={() => setShowResults(true)}>
              <Trophy className="h-4 w-4 mr-2" />
              View Results
            </Button>
          </div>
          <p className="text-muted-foreground">
            Practice with real test-format questions and track your improvement
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          <AnimatePresence>
            {tests.map(({ test, gradient, description, scoreRange }, index) => {
              const latestScore = getLatestScore(test.type);
              
              return (
                <motion.div
                  key={test.type}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow h-full flex flex-col">
                    <div className={`h-3 bg-gradient-to-r ${gradient}`} />
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-xl">{test.name}</CardTitle>
                        <Badge variant="outline" className="uppercase font-bold">
                          {test.type}
                        </Badge>
                      </div>
                      <CardDescription>{description}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col">
                      <div className="space-y-3 mb-4 flex-1">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>{test.totalTime} minutes</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Target className="h-4 w-4" />
                          <span>{test.sections.reduce((acc, s) => acc + s.questions.length, 0)} questions</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Trophy className="h-4 w-4" />
                          <span>Score range: {scoreRange}</span>
                        </div>
                      </div>

                      {latestScore && (
                        <div className="bg-muted rounded-lg p-3 mb-4">
                          <p className="text-xs text-muted-foreground mb-1">Latest Score</p>
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-bold">{latestScore.percent}%</span>
                            <span className="text-sm text-muted-foreground">
                              ({latestScore.score}/{latestScore.max} points)
                            </span>
                          </div>
                        </div>
                      )}

                      <Button 
                        className={`w-full bg-gradient-to-r ${gradient} hover:opacity-90`}
                        onClick={() => setActiveTest(test)}
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Start Test
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Test Taking Tips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8"
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tips for Success</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-2 md:grid-cols-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  Read each question carefully before selecting an answer
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  Manage your time - don't spend too long on any single question
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  If unsure, eliminate obviously wrong answers first
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  Review your answers if time permits
                </li>
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </SidebarLayout>
  );
}
