import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Swords, Users, User, ArrowRight, Zap, Trophy, 
  Clock, Target, Play, ArrowLeft, Sparkles, Star, AlertTriangle, Home
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { 
  useBattleCategories, 
  useBattleThemes, 
  useCreateBattleSession, 
  useJoinBattleSession 
} from "@/hooks/useBattle";
import BattleArena from "@/components/battle/BattleArena";
import BattleWaitingRoom from "@/components/battle/BattleWaitingRoom";
import GuestWaitingRoom from "@/components/battle/GuestWaitingRoom";
import { supabase } from "@/integrations/supabase/client";

const BattlePage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  
  const [mode, setMode] = useState<'menu' | 'setup' | 'waiting' | 'guest-waiting' | 'battle'>('menu');
  const [isSolo, setIsSolo] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedTheme, setSelectedTheme] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [roomCode, setRoomCode] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [createdRoomCode, setCreatedRoomCode] = useState<string>('');
  const [themesWithQuestions, setThemesWithQuestions] = useState<Record<string, number>>({});
  
  const { data: categories, isLoading: categoriesLoading } = useBattleCategories();
  const { data: themes, isLoading: themesLoading } = useBattleThemes(selectedCategory, selectedGrade);
  const createSession = useCreateBattleSession();
  const joinSession = useJoinBattleSession();

  // Fetch question counts for themes
  useEffect(() => {
    const fetchQuestionCounts = async () => {
      const { data } = await supabase
        .from('battle_questions')
        .select('theme_id');
      
      if (data) {
        const counts = data.reduce((acc, q) => {
          acc[q.theme_id] = (acc[q.theme_id] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        setThemesWithQuestions(counts);
      }
    };
    fetchQuestionCounts();
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const handleCreateSession = async () => {
    if (!selectedCategory || !selectedTheme) {
      toast.error('Please select a category and theme');
      return;
    }

    const questionAvailable = themesWithQuestions[selectedTheme] || 0;
    if (questionAvailable < 5) {
      toast.error('This theme needs at least 5 questions. Please select another.');
      return;
    }
    
    try {
      const session = await createSession.mutateAsync({
        categoryId: selectedCategory,
        themeId: selectedTheme,
        gradeLevel: selectedGrade,
        questionCount: Math.min(questionCount, questionAvailable),
        timePerQuestion: 30,
        isSolo,
      });
      
      setSessionId(session.id);
      setCreatedRoomCode(session.room_code);
      
      if (isSolo) {
        setMode('battle');
      } else {
        setMode('waiting');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create session');
    }
  };

  const handleJoinSession = async () => {
    if (!roomCode.trim()) {
      toast.error('Please enter a room code');
      return;
    }
    
    try {
      const session = await joinSession.mutateAsync(roomCode);
      setSessionId(session.id);
      // Guest goes to guest waiting room, waits for host to start
      setMode('guest-waiting');
    } catch (error: any) {
      toast.error(error.message || 'Failed to join session');
    }
  };

  const handleBattleStart = () => {
    setMode('battle');
  };

  const handleBattleEnd = () => {
    setMode('menu');
    setSessionId(null);
    setSelectedCategory('');
    setSelectedTheme('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;

  if (mode === 'waiting' && sessionId) {
    return (
      <BattleWaitingRoom 
        sessionId={sessionId} 
        roomCode={createdRoomCode}
        isHost={true}
        onStart={handleBattleStart}
        onCancel={() => setMode('menu')}
      />
    );
  }

  if (mode === 'guest-waiting' && sessionId) {
    return (
      <GuestWaitingRoom 
        sessionId={sessionId}
        onStart={handleBattleStart}
        onCancel={() => setMode('menu')}
      />
    );
  }

  if (mode === 'battle' && sessionId) {
    return <BattleArena sessionId={sessionId} onEnd={handleBattleEnd} />;
  }

  // Filter themes to only show those with questions
  const availableThemes = themes?.filter(t => (themesWithQuestions[t.id] || 0) >= 5);

  return (
    <div className="min-h-[80vh] pb-8">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <AnimatePresence mode="wait">
          {mode === 'menu' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Back to Dashboard */}
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="mb-2"
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
              </Button>

              {/* Header */}
              <div className="text-center space-y-3">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10">
                  <Swords className="w-8 h-8 text-primary" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold">Knowledge Battle</h1>
                <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto">
                  Test your knowledge solo or challenge friends
                </p>
              </div>

              {/* Mode Selection */}
              <div className="grid sm:grid-cols-2 gap-4">
                <Card 
                  className="cursor-pointer border hover:border-primary/50 transition-colors"
                  onClick={() => { setIsSolo(false); setMode('setup'); }}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
                        <Users className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold">1v1 Battle</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Challenge a friend with room code
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card 
                  className="cursor-pointer border hover:border-primary/50 transition-colors"
                  onClick={() => { setIsSolo(true); setMode('setup'); }}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
                        <User className="w-6 h-6 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold">Solo Practice</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Practice at your own pace
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Join Room */}
              <Card>
                <CardContent className="p-5 space-y-3">
                  <p className="text-sm font-medium">Have a room code?</p>
                  <div className="flex gap-2">
                    <Input
                      placeholder="ABC123"
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                      className="text-center tracking-widest font-mono"
                      maxLength={6}
                    />
                    <Button 
                      onClick={handleJoinSession}
                      disabled={joinSession.isPending || roomCode.length < 6}
                    >
                      {joinSession.isPending ? '...' : 'Join'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {mode === 'setup' && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-5"
            >
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setMode('menu')}
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>

              <div className="text-center space-y-1">
                <h2 className="text-xl font-bold">
                  {isSolo ? 'Solo Practice' : '1v1 Battle'} Setup
                </h2>
                <p className="text-sm text-muted-foreground">
                  Choose your category and theme
                </p>
              </div>

              <div className="space-y-4">
                {/* Grade */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Grade Level</label>
                  <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Levels</SelectItem>
                      <SelectItem value="9">Grade 9</SelectItem>
                      <SelectItem value="10">Grade 10</SelectItem>
                      <SelectItem value="11">Grade 11</SelectItem>
                      <SelectItem value="12">Grade 12</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Category */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Category</label>
                  {categoriesLoading ? (
                    <div className="text-center py-4 text-muted-foreground">Loading...</div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {categories?.map((cat) => (
                        <Button
                          key={cat.id}
                          variant={selectedCategory === cat.id ? "default" : "outline"}
                          className="h-auto py-3 flex flex-col gap-1"
                          onClick={() => {
                            setSelectedCategory(cat.id);
                            setSelectedTheme('');
                          }}
                        >
                          <span className="text-xl">{cat.icon}</span>
                          <span className="text-xs">{cat.name}</span>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Theme */}
                {selectedCategory && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Theme {availableThemes?.length ? `(${availableThemes.length} available)` : ''}
                    </label>
                    {themesLoading ? (
                      <div className="text-center py-4 text-muted-foreground">Loading...</div>
                    ) : availableThemes?.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground border rounded-lg">
                        <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                        <p className="text-sm">No themes with questions available.</p>
                        <p className="text-xs">Try a different category or grade level.</p>
                      </div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                        {availableThemes?.map((theme) => (
                          <Button
                            key={theme.id}
                            variant={selectedTheme === theme.id ? "default" : "outline"}
                            className="w-full justify-between h-auto py-2.5"
                            onClick={() => setSelectedTheme(theme.id)}
                          >
                            <span className="truncate">{theme.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {themesWithQuestions[theme.id] || 0} Qs
                              </span>
                              <Badge 
                                variant="secondary" 
                                className={`text-xs shrink-0 ${
                                  theme.difficulty === 'easy' ? 'bg-green-500/20 text-green-700' :
                                  theme.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-700' :
                                  'bg-red-500/20 text-red-700'
                                }`}
                              >
                                {theme.difficulty}
                              </Badge>
                            </div>
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Question Count */}
                {selectedTheme && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Questions</label>
                    <div className="flex gap-2">
                      {[5, 10, 20].map((count) => {
                        const maxAvailable = themesWithQuestions[selectedTheme] || 0;
                        const isDisabled = count > maxAvailable;
                        return (
                          <Button
                            key={count}
                            variant={questionCount === count ? "default" : "outline"}
                            className="flex-1"
                            onClick={() => setQuestionCount(count)}
                            disabled={isDisabled}
                          >
                            {count}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Start Button */}
                <Button
                  size="lg"
                  className="w-full"
                  disabled={!selectedCategory || !selectedTheme || createSession.isPending}
                  onClick={handleCreateSession}
                >
                  {createSession.isPending ? (
                    'Creating...'
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      {isSolo ? 'Start Practice' : 'Create Room'}
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BattlePage;
