import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, XCircle, Trophy, Crown, Medal, Home, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { useBattleSession, useBattleParticipants, useSubmitAnswer, useFinishBattle } from "@/hooks/useBattle";
import { NormalizedQuestion } from "@/hooks/usePineSAT";
import confetti from 'canvas-confetti';

interface BattleArenaProps {
  sessionId: string;
  onEnd: () => void;
}

const SESSION_TIME_LIMIT = 30 * 60;

const BattleArena = ({ sessionId, onEnd }: BattleArenaProps) => {
  const { user } = useAuth();
  const { data: session, isLoading: sessionLoading } = useBattleSession(sessionId);
  const { data: participants } = useBattleParticipants(sessionId);
  const submitAnswer = useSubmitAnswer();
  const finishBattle = useFinishBattle();
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [battleEnded, setBattleEnded] = useState(false);
  const [localScore, setLocalScore] = useState(0);
  const [startTime] = useState<number>(Date.now());
  const [sessionTimeLeft, setSessionTimeLeft] = useState(SESSION_TIME_LIMIT);

  // Parse questions from session JSON
  const questions: NormalizedQuestion[] = session?.questions ? 
    (Array.isArray(session.questions) ? session.questions as unknown as NormalizedQuestion[] : []) : [];
  
  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;
  const myParticipant = participants?.find(p => p.user_id === user?.id);
  const opponentParticipant = participants?.find(p => p.user_id !== user?.id);

  // Session timer
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const remaining = Math.max(0, SESSION_TIME_LIMIT - elapsed);
      setSessionTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        endBattle();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = async (answerIndex: number) => {
    if (selectedAnswer !== null || showResult || !currentQuestion) return;
    
    setSelectedAnswer(answerIndex);
    const correct = answerIndex === currentQuestion.correct_answer;
    
    setIsCorrect(correct);
    setShowResult(true);
    
    if (correct) {
      setLocalScore(prev => prev + 1);
    }
    
    await submitAnswer.mutateAsync({
      sessionId,
      questionIndex: currentQuestionIndex,
      answer: answerIndex,
      isCorrect: correct,
    });
    
    setTimeout(() => nextQuestion(), 1500);
  };

  const nextQuestion = () => {
    if (currentQuestionIndex + 1 >= totalQuestions) {
      endBattle();
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    }
  };

  const endBattle = async () => {
    if (battleEnded) return;
    setBattleEnded(true);
    await finishBattle.mutateAsync(sessionId);
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
  };

  if (sessionLoading || !session || questions.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
        <p className="text-muted-foreground text-sm">Loading questions...</p>
      </div>
    );
  }

  if (battleEnded) {
    const myScore = myParticipant?.score ?? localScore;
    const opponentScore = opponentParticipant?.score ?? 0;
    const winner = !session.is_solo && opponentParticipant
      ? myScore > opponentScore ? 'you'
        : myScore < opponentScore ? 'opponent'
        : 'tie'
      : null;

    const myAnswers = (myParticipant?.answers as any[]) || [];
    const correctCount = myAnswers.filter((a: any) => a.is_correct).length;
    const totalAnswered = myAnswers.length || currentQuestionIndex + 1;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="min-h-[60vh] flex items-center justify-center p-4"
      >
        <Card className="max-w-sm w-full text-center">
          <CardHeader className="pb-4">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
              className="mx-auto"
            >
              {winner === 'you' ? (
                <div className="w-16 h-16 rounded-full bg-yellow-500/20 flex items-center justify-center mx-auto">
                  <Crown className="w-8 h-8 text-yellow-600" />
                </div>
              ) : winner === 'opponent' ? (
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                  <Medal className="w-8 h-8 text-muted-foreground" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Trophy className="w-8 h-8 text-primary" />
                </div>
              )}
            </motion.div>
            <CardTitle className="text-xl mt-3">
              {winner === 'you' ? 'You Won! 🎉' : 
               winner === 'opponent' ? 'Good Try!' :
               winner === 'tie' ? "It's a Tie!" :
               'Complete!'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className={`grid ${!session.is_solo && opponentParticipant ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
              <div className="p-3 rounded-lg bg-primary/10">
                <p className="text-xs text-muted-foreground">Your Score</p>
                <p className="text-2xl font-bold text-primary">{myScore}/{totalQuestions}</p>
              </div>
              {!session.is_solo && opponentParticipant && (
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-xs text-muted-foreground">Opponent</p>
                  <p className="text-2xl font-bold">{opponentScore}/{totalQuestions}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>{correctCount} correct</span>
              </div>
              <div className="flex items-center gap-1">
                <XCircle className="w-4 h-4 text-red-500" />
                <span>{totalAnswered - correctCount} wrong</span>
              </div>
            </div>

            <Button onClick={onEnd} className="w-full">
              <Home className="mr-2 h-4 w-4" /> Back to Menu
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-muted-foreground">No questions available</p>
      </div>
    );
  }

  const myScore = myParticipant?.score ?? localScore;
  const opponentScore = opponentParticipant?.score ?? 0;

  return (
    <div className="min-h-[80vh] p-4">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Header with scores */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="px-3 py-1">
              {currentQuestionIndex + 1}/{totalQuestions}
            </Badge>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-primary/10">
              <span className="text-xs text-muted-foreground">You:</span>
              <span className="font-bold text-primary">{myScore}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Opponent score (1v1) */}
            {!session.is_solo && opponentParticipant && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-coral/10">
                <span className="text-xs text-muted-foreground">VS:</span>
                <span className="font-bold text-coral">{opponentScore}</span>
              </div>
            )}
            
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
              sessionTimeLeft <= 300 ? 'bg-red-500/20 text-red-600' : 'bg-muted'
            }`}>
              <Timer className="w-4 h-4" />
              <span className="font-mono">{formatTime(sessionTimeLeft)}</span>
            </div>
          </div>
        </div>

        {/* Progress */}
        <Progress value={(currentQuestionIndex / totalQuestions) * 100} className="h-1.5" />

        {/* Opponent progress (1v1) */}
        {!session.is_solo && opponentParticipant && (
          <div className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/50 text-sm">
            <span className="font-medium text-muted-foreground">Opponent progress</span>
            <Progress 
              value={(opponentParticipant.current_question / totalQuestions) * 100} 
              className="h-1.5 flex-1"
            />
            <span className="text-xs text-muted-foreground">
              {opponentParticipant.current_question}/{totalQuestions}
            </span>
          </div>
        )}

        {/* Passage (if any) */}
        {currentQuestion.passage_text && (
          <Card className="bg-muted/30 border">
            <CardContent className="p-4">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{currentQuestion.passage_text}</p>
            </CardContent>
          </Card>
        )}

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg leading-relaxed font-medium">
                  {currentQuestion.question_text}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {currentQuestion.options.map((option, index) => {
                  let buttonClass = "w-full justify-start text-left p-3.5 h-auto";
                  let variant: "outline" | "default" = "outline";
                  
                  if (showResult) {
                    if (index === currentQuestion.correct_answer) {
                      buttonClass += " border-green-500 bg-green-500/10 text-green-700";
                    } else if (index === selectedAnswer && !isCorrect) {
                      buttonClass += " border-red-500 bg-red-500/10 text-red-700";
                    }
                  } else if (index === selectedAnswer) {
                    variant = "default";
                  }
                  
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Button
                        variant={variant}
                        className={buttonClass}
                        onClick={() => handleAnswerSelect(index)}
                        disabled={showResult}
                      >
                        <span className="w-7 h-7 rounded-full bg-muted flex items-center justify-center mr-3 text-sm font-medium shrink-0">
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span className="flex-1">{option}</span>
                        {showResult && index === currentQuestion.correct_answer && (
                          <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
                        )}
                        {showResult && index === selectedAnswer && !isCorrect && (
                          <XCircle className="h-5 w-5 text-red-500 shrink-0" />
                        )}
                      </Button>
                    </motion.div>
                  );
                })}
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        {/* Explanation */}
        <AnimatePresence>
          {showResult && currentQuestion.explanation && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Card className="bg-muted/50 border-0">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Explanation: </span>
                    {currentQuestion.explanation}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BattleArena;
