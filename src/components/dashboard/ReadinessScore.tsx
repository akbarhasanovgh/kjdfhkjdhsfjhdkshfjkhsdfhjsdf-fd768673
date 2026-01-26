import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, TrendingUp, BookOpen, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface ReadinessScoreProps {
  satScore?: number | null;
  ieltsScore?: number | null;
  toeflScore?: number | null;
  hasExtracurriculars?: boolean;
  profileCompletion?: number;
}

export function ReadinessScore({
  satScore,
  ieltsScore,
  toeflScore,
  hasExtracurriculars = false,
  profileCompletion = 0,
}: ReadinessScoreProps) {
  // Calculate readiness score (1-10 scale)
  const calculateScore = (): number => {
    let score = 0;
    let factors = 0;

    // SAT Score contribution (max 3 points)
    if (satScore) {
      factors++;
      if (satScore >= 1500) score += 3;
      else if (satScore >= 1400) score += 2.5;
      else if (satScore >= 1300) score += 2;
      else if (satScore >= 1200) score += 1.5;
      else if (satScore >= 1100) score += 1;
      else score += 0.5;
    }

    // IELTS Score contribution (max 3 points)
    if (ieltsScore) {
      factors++;
      if (ieltsScore >= 8) score += 3;
      else if (ieltsScore >= 7.5) score += 2.5;
      else if (ieltsScore >= 7) score += 2;
      else if (ieltsScore >= 6.5) score += 1.5;
      else if (ieltsScore >= 6) score += 1;
      else score += 0.5;
    }

    // TOEFL Score contribution (max 3 points)
    if (toeflScore && !ieltsScore) {
      factors++;
      if (toeflScore >= 110) score += 3;
      else if (toeflScore >= 100) score += 2.5;
      else if (toeflScore >= 90) score += 2;
      else if (toeflScore >= 80) score += 1.5;
      else if (toeflScore >= 70) score += 1;
      else score += 0.5;
    }

    // Profile completion contribution (max 2 points)
    if (profileCompletion > 0) {
      factors++;
      score += (profileCompletion / 100) * 2;
    }

    // Extracurriculars contribution (max 2 points)
    if (hasExtracurriculars) {
      factors++;
      score += 1.5;
    }

    // If no data, return 0
    if (factors === 0) return 0;

    // Normalize to 10-point scale
    const maxPossible = factors * 3; // Rough normalization
    const normalizedScore = Math.min(10, Math.round((score / maxPossible) * 10));
    
    return Math.max(1, normalizedScore);
  };

  const score = calculateScore();
  const hasData = satScore || ieltsScore || toeflScore;

  // Score color based on value
  const getScoreColor = () => {
    if (score >= 8) return "text-emerald-600";
    if (score >= 6) return "text-amber-600";
    if (score >= 4) return "text-orange-600";
    return "text-rose-600";
  };

  const getScoreLabel = () => {
    if (score >= 9) return "Exceptional";
    if (score >= 8) return "Excellent";
    if (score >= 7) return "Very Good";
    if (score >= 6) return "Good";
    if (score >= 5) return "Moderate";
    if (score >= 4) return "Fair";
    return "Getting Started";
  };

  const getScoreBg = () => {
    if (score >= 8) return "bg-emerald-50 border-emerald-200";
    if (score >= 6) return "bg-amber-50 border-amber-200";
    if (score >= 4) return "bg-orange-50 border-orange-200";
    return "bg-rose-50 border-rose-200";
  };

  // Circle progress calculation
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (score / 10) * circumference;

  return (
    <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-br from-background to-secondary/30">
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-0 mb-4 sm:mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              <h3 className="font-semibold text-base sm:text-lg">Readiness Score</h3>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Your preparation level for top universities
            </p>
          </div>
          <div className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium ${getScoreBg()} w-fit`}>
            {getScoreLabel()}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
          {/* Circular Progress */}
          <div className="relative flex-shrink-0">
            <svg className="w-24 h-24 sm:w-28 sm:h-28 -rotate-90" viewBox="0 0 100 100">
              {/* Background circle */}
              <circle
                cx="50"
                cy="50"
                r="45"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-secondary"
              />
              {/* Progress circle */}
              <motion.circle
                cx="50"
                cy="50"
                r="45"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                className={getScoreColor()}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: hasData ? strokeDashoffset : circumference }}
                transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                style={{
                  strokeDasharray: circumference,
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.span
                className={`text-2xl sm:text-3xl font-bold ${getScoreColor()}`}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
              >
                {hasData ? score : "?"}
              </motion.span>
              <span className="text-xs text-muted-foreground">/10</span>
            </div>
          </div>

          {/* Score breakdown hints */}
          <div className="flex-1 space-y-3 text-center sm:text-left w-full sm:w-auto">
            {hasData ? (
              <>
                <div className="flex items-center gap-2 text-sm justify-center sm:justify-start">
                  <TrendingUp className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-muted-foreground">
                    {score >= 7 
                      ? "You're on a great track! Keep pushing forward." 
                      : "There's room to grow. Study with us to improve!"}
                  </span>
                </div>
                <div className="text-sm">
                  <p className="text-foreground font-medium mb-2">
                    Want to boost your score?
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                    <Link to="/learning/courses">
                      <Button size="sm" variant="outline" className="text-xs h-9 sm:h-8">
                        <BookOpen className="h-3 w-3 mr-1" />
                        Learn More
                      </Button>
                    </Link>
                    <Link to="/learning/mock-tests">
                      <Button size="sm" variant="outline" className="text-xs h-9 sm:h-8">
                        Take Tests
                      </Button>
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                <p className="mb-3">
                  Complete your profile with test scores to see your readiness level.
                </p>
                <Link to="/profile">
                  <Button size="sm" className="h-10 sm:h-9">
                    Add Your Scores
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-dashed">
          <div className="flex items-start gap-2 text-[11px] sm:text-xs text-muted-foreground">
            <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
            <p>
              <span className="font-medium">For fun only:</span> This score is a simplified estimate based on test scores. 
              Real admissions depend on many factors including essays, extracurriculars, 
              recommendations, and more. Use this as motivation, not prediction!
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
