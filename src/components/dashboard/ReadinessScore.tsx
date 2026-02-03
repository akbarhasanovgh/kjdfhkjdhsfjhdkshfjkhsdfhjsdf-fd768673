import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, TrendingUp, BookOpen, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
    if (score >= 8) return "text-green-brand";
    if (score >= 6) return "text-yellow-brand";
    if (score >= 4) return "text-coral";
    return "text-pink-brand";
  };

  const getScoreBg = () => {
    if (score >= 8) return "bg-green-brand";
    if (score >= 6) return "bg-yellow-brand";
    if (score >= 4) return "bg-coral";
    return "bg-pink-brand";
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

  // Circle progress calculation
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (score / 10) * circumference;

  return (
    <Card className="overflow-hidden border-2 border-foreground hover:shadow-brutal transition-all duration-300">
      <div className={cn("h-2", getScoreBg())} />
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-0 mb-6">
          <div className="flex items-center gap-3">
            <div className={cn("w-10 h-10 flex items-center justify-center border-2 border-foreground", getScoreBg())}>
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-black text-lg uppercase tracking-tight">Readiness Score</h3>
              <p className="text-xs text-muted-foreground font-medium">
                Your preparation level for top universities
              </p>
            </div>
          </div>
          <div className={cn(
            "px-3 py-1.5 text-xs font-black uppercase border-2 border-foreground w-fit",
            getScoreBg(),
            score >= 6 && score < 8 ? "text-foreground" : "text-white"
          )}>
            {getScoreLabel()}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
          {/* Circular Progress */}
          <div className="relative flex-shrink-0">
            <svg className="w-28 h-28 sm:w-32 sm:h-32 -rotate-90" viewBox="0 0 100 100">
              {/* Background circle */}
              <circle
                cx="50"
                cy="50"
                r="45"
                stroke="currentColor"
                strokeWidth="10"
                fill="none"
                className="text-secondary"
              />
              {/* Progress circle */}
              <motion.circle
                cx="50"
                cy="50"
                r="45"
                stroke="currentColor"
                strokeWidth="10"
                fill="none"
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
                className={cn("text-4xl font-black", getScoreColor())}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.5 }}
              >
                {hasData ? score : "?"}
              </motion.span>
              <span className="text-sm text-muted-foreground font-bold">/10</span>
            </div>
          </div>

          {/* Score breakdown hints */}
          <div className="flex-1 space-y-4 text-center sm:text-left w-full sm:w-auto">
            {hasData ? (
              <>
                <div className="flex items-center gap-3 justify-center sm:justify-start">
                  <div className="w-8 h-8 bg-blue-brand border-2 border-foreground flex items-center justify-center">
                    <TrendingUp className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-sm text-muted-foreground font-medium">
                    {score >= 7 
                      ? "You're on a great track! Keep pushing forward." 
                      : "There's room to grow. Study with us to improve!"}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-foreground font-bold uppercase mb-3">
                    Want to boost your score?
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                    <Link to="/learning">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="text-xs h-10 font-bold uppercase border-2 border-foreground hover:bg-secondary"
                      >
                        <BookOpen className="h-3 w-3 mr-1" />
                        Learn More
                      </Button>
                    </Link>
                    <Link to="/learning/mock-tests">
                      <Button 
                        size="sm" 
                        className="text-xs h-10 font-bold uppercase bg-coral text-white border-2 border-foreground shadow-brutal-sm hover:shadow-brutal"
                      >
                        Take Tests
                      </Button>
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground font-medium">
                  Complete your profile with test scores to see your readiness level.
                </p>
                <Link to="/profile">
                  <Button className="h-11 font-bold uppercase bg-foreground text-background border-2 border-foreground shadow-brutal-sm hover:shadow-brutal">
                    Add Your Scores
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-6 pt-4 border-t-2 border-foreground">
          <div className="flex items-start gap-3 text-xs text-muted-foreground">
            <div className="w-6 h-6 bg-secondary border-2 border-foreground flex items-center justify-center shrink-0">
              <AlertCircle className="h-3 w-3" />
            </div>
            <p className="font-medium">
              <span className="font-bold text-foreground">For fun only:</span> This score is a simplified estimate based on test scores. 
              Real admissions depend on many factors including essays, extracurriculars, 
              recommendations, and more. Use this as motivation, not prediction!
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
