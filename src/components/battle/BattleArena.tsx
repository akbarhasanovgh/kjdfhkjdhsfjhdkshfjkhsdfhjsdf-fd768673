import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Clock, CheckCircle, XCircle, Trophy, Crown, 
  Medal, Star, ArrowRight, Home, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { 
  useBattleSession, 
  useBattleParticipants, 
  useSessionQuestions,
  useSubmitAnswer,
  useFinishBattle,
  BattleQuestion
} from "@/hooks/useBattle";
import confetti from 'canvas-confetti';

interface BattleArenaProps {
  sessionId: string;
  onEnd: () => void;
}

const BattleArena = ({ sessionId, onEnd }: BattleArenaProps) => {
  const { user } = useAuth();
  const { data: session } = useBattleSession(sessionId);
  const { data: participants } = useBattleParticipants(sessionId);
  const { data: questions } = useSessionQuestions(session?.questions as string[] | undefined);
  const submitAnswer = useSubmitAnswer();
  const finishBattle = useFinishBattle();
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [battleEnded, setBattleEnded] = useState(false);
  const [score, setScore] = useState(0);
  const [startTime, setStartTime] = useState<number>(Date.now());

  const currentQuestion = questions?.[currentQuestionIndex];
  const totalQuestions = session?.question_count || 0;
  const myParticipant = participants?.find(p => p.user_id === user?.id);
  const opponentParticipant = participants?.find(p => p.user_id !== user?.id);

  useEffect(() => {
    if (!showResult && currentQuestion) {
      setStartTime(Date.now());
      setTimeLeft(session?.time_per_question || 30);
      
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            handleTimeout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [currentQuestionIndex, showResult, currentQuestion]);

  const handleTimeout = useCallback(() => {
    if (!currentQuestion || showResult) return;
    
    const timeTaken = Date.now() - startTime;
    submitAnswer.mutate({
      sessionId,
      questionId: currentQuestion.id,
      answer: -1,
      timeTaken,
      isCorrect: false,
    });
    
    setShowResult(true);
    setIsCorrect(false);
    
    setTimeout(() => nextQuestion(), 2000);
  }, [currentQuestion, showResult, startTime, sessionId]);

  const handleAnswerSelect = async (answerIndex: number) => {
    if (selectedAnswer !== null || showResult || !currentQuestion) return;
    
    setSelectedAnswer(answerIndex);
    const timeTaken = Date.now() - startTime;
    const correct = answerIndex === currentQuestion.correct_answer;
    
    setIsCorrect(correct);
    setShowResult(true);
    
    if (correct) {
      const points = 100 + Math.max(0, 50 - Math.floor(timeTaken / 1000));
      setScore(prev => prev + points);
    }
    
    await submitAnswer.mutateAsync({
      sessionId,
      questionId: currentQuestion.id,
      answer: answerIndex,
      timeTaken,
      isCorrect: correct,
    });
    
    setTimeout(() => nextQuestion(), 2000);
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
    setBattleEnded(true);
    await finishBattle.mutateAsync(sessionId);
    
    // Celebrate!
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  if (battleEnded) {
    const winner = !session?.is_solo && opponentParticipant
      ? (myParticipant?.score || 0) > (opponentParticipant?.score || 0)
        ? 'you'
        : (myParticipant?.score || 0) < (opponentParticipant?.score || 0)
          ? 'opponent'
          : 'tie'
      : null;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="min-h-screen flex items-center justify-center p-4"
      >
        <Card className="max-w-lg w-full text-center">
          <CardHeader>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
              className="mx-auto"
            >
              {winner === 'you' ? (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center mx-auto">
                  <Crown className="w-12 h-12 text-white" />
                </div>
              ) : winner === 'opponent' ? (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center mx-auto">
                  <Medal className="w-12 h-12 text-white" />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center mx-auto">
                  <Trophy className="w-12 h-12 text-white" />
                </div>
              )}
            </motion.div>
            <CardTitle className="text-3xl mt-4">
              {winner === 'you' ? 'You Won! 🎉' : 
               winner === 'opponent' ? 'Good Try!' :
               winner === 'tie' ? "It's a Tie!" :
               'Battle Complete!'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-primary/10">
                <p className="text-sm text-muted-foreground">Your Score</p>
                <p className="text-3xl font-bold text-primary">{myParticipant?.score || score}</p>
              </div>
              {!session?.is_solo && opponentParticipant && (
                <div className="p-4 rounded-lg bg-muted">
                  <p className="text-sm text-muted-foreground">Opponent</p>
                  <p className="text-3xl font-bold">{opponentParticipant.score}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span>{myParticipant?.answers?.filter((a: any) => a.is_correct).length || 0} correct</span>
              </div>
              <div className="flex items-center gap-1">
                <XCircle className="w-4 h-4 text-red-500" />
                <span>{(myParticipant?.answers?.length || 0) - (myParticipant?.answers?.filter((a: any) => a.is_correct).length || 0)} wrong</span>
              </div>
            </div>

            <Button onClick={onEnd} className="w-full" size="lg">
              <Home className="mr-2 h-4 w-4" />
              Back to Battle Menu
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  if (!currentQuestion || !questions) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const options = currentQuestion.options as string[];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="text-lg px-4 py-2">
              {currentQuestionIndex + 1} / {totalQuestions}
            </Badge>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              <span className="font-bold text-lg">{score}</span>
            </div>
          </div>
          
          <motion.div
            key={timeLeft}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className={`flex items-center gap-2 px-4 py-2 rounded-full ${
              timeLeft <= 10 ? 'bg-red-500/20 text-red-500' : 'bg-primary/10 text-primary'
            }`}
          >
            <Clock className="w-5 h-5" />
            <span className="font-mono text-xl font-bold">{timeLeft}s</span>
          </motion.div>
        </div>

        {/* Progress Bar */}
        <Progress value={(currentQuestionIndex / totalQuestions) * 100} className="h-2" />

        {/* Opponent Progress (if 1v1) */}
        {!session?.is_solo && opponentParticipant && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center">
              <span className="text-white text-sm font-bold">VS</span>
            </div>
            <div className="flex-1">
              <Progress 
                value={(opponentParticipant.current_question / totalQuestions) * 100} 
                className="h-2"
              />
            </div>
            <span className="font-bold">{opponentParticipant.score}</span>
          </div>
        )}

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
          >
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="text-xl leading-relaxed">
                  {currentQuestion.question}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {options.map((option, index) => {
                  let buttonClass = "w-full justify-start text-left p-4 h-auto";
                  let variant: "outline" | "default" | "destructive" | "secondary" = "outline";
                  
                  if (showResult) {
                    if (index === currentQuestion.correct_answer) {
                      buttonClass += " border-green-500 bg-green-500/20 text-green-700 dark:text-green-400";
                    } else if (index === selectedAnswer && !isCorrect) {
                      buttonClass += " border-red-500 bg-red-500/20 text-red-700 dark:text-red-400";
                    }
                  } else if (index === selectedAnswer) {
                    variant = "default";
                  }
                  
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Button
                        variant={variant}
                        className={buttonClass}
                        onClick={() => handleAnswerSelect(index)}
                        disabled={showResult}
                      >
                        <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mr-3 text-sm font-bold">
                          {String.fromCharCode(65 + index)}
                        </span>
                        {option}
                        {showResult && index === currentQuestion.correct_answer && (
                          <CheckCircle className="ml-auto h-5 w-5 text-green-500" />
                        )}
                        {showResult && index === selectedAnswer && !isCorrect && (
                          <XCircle className="ml-auto h-5 w-5 text-red-500" />
                        )}
                      </Button>
                    </motion.div>
                  );
                })}
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        {/* Explanation (shown after answer) */}
        <AnimatePresence>
          {showResult && currentQuestion.explanation && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Card className="bg-muted/50">
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground">
                    <strong>Explanation:</strong> {currentQuestion.explanation}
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
