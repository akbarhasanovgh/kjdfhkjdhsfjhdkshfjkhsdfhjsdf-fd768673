import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { useMockTestResults } from "@/hooks/useMockTests";
import { format } from "date-fns";
import { ArrowLeft, Calendar, Clock, List, Target, Trophy } from "@phosphor-icons/react";

interface MockTestResultsProps {
  onBack: () => void;
}

export function MockTestResults({ onBack }: MockTestResultsProps) {
  const { data: results, isLoading } = useMockTestResults();

  const getTestColor = (type: string) => {
    switch (type) {
      case 'sat': return 'bg-blue-500';
      case 'toefl': return 'bg-amber-500';
      case 'ielts': return 'bg-emerald-500';
      default: return 'bg-gray-500';
    }
  };

  const getGrade = (percentage: number) => {
    if (percentage >= 90) return { grade: 'A+', color: 'text-green-500' };
    if (percentage >= 80) return { grade: 'A', color: 'text-green-500' };
    if (percentage >= 70) return { grade: 'B', color: 'text-blue-500' };
    if (percentage >= 60) return { grade: 'C', color: 'text-amber-500' };
    if (percentage >= 50) return { grade: 'D', color: 'text-orange-500' };
    return { grade: 'F', color: 'text-red-500' };
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Calculate stats
  const stats = results?.reduce((acc, r) => {
    const percentage = Math.round((r.correct_answers / r.total_questions) * 100);
    return {
      totalTests: acc.totalTests + 1,
      totalQuestions: acc.totalQuestions + r.total_questions,
      totalCorrect: acc.totalCorrect + r.correct_answers,
      avgScore: acc.avgScore + percentage,
    };
  }, { totalTests: 0, totalQuestions: 0, totalCorrect: 0, avgScore: 0 });

  const averageScore = stats ? Math.round(stats.avgScore / stats.totalTests) : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto"
    >
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Your Test Results</h1>
      </div>

      {/* Stats Overview */}
      {stats && stats.totalTests > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <Trophy className="h-8 w-8 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{stats.totalTests}</p>
              <p className="text-sm text-muted-foreground">Tests Taken</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Target className="h-8 w-8 mx-auto mb-2 text-green-500" />
              <p className="text-2xl font-bold">{averageScore}%</p>
              <p className="text-sm text-muted-foreground">Average Score</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="h-8 w-8 mx-auto mb-2 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                Q
              </div>
              <p className="text-2xl font-bold">{stats.totalQuestions}</p>
              <p className="text-sm text-muted-foreground">Questions Answered</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="h-8 w-8 mx-auto mb-2 rounded-full bg-green-500 flex items-center justify-center text-white font-bold">
                ✓
              </div>
              <p className="text-2xl font-bold">{stats.totalCorrect}</p>
              <p className="text-sm text-muted-foreground">Correct Answers</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Results List */}
      <Card>
        <CardHeader>
          <CardTitle>Test History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : results?.length === 0 ? (
            <div className="text-center py-8">
              <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="text-muted-foreground">No test results yet</p>
              <p className="text-sm text-muted-foreground">Take your first test to see results here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {results?.map((result, index) => {
                const percentage = Math.round((result.correct_answers / result.total_questions) * 100);
                const { grade, color } = getGrade(percentage);

                return (
                  <motion.div
                    key={result.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <div className={`w-12 h-12 rounded-lg ${getTestColor(result.test_type)} flex items-center justify-center text-white font-bold uppercase`}>
                      {result.test_type.slice(0, 3)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{result.test_type.toUpperCase()} Practice Test</span>
                        <Badge variant="outline" className={`${color} border-current`}>
                          {grade}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(result.created_at), "MMM d, yyyy")}
                        </span>
                        {result.time_taken_seconds && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(result.time_taken_seconds)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">{percentage}%</p>
                      <p className="text-sm text-muted-foreground">
                        {result.correct_answers}/{result.total_questions} correct
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
