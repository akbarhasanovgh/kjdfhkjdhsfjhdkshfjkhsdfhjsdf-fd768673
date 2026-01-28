import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Swords, Users, User, ArrowRight, Zap, Trophy, 
  Clock, Target, Play, Copy, Check, ArrowLeft,
  Sparkles, Crown, Medal, Star
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

const BattlePage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [mode, setMode] = useState<'menu' | 'setup' | 'join' | 'waiting' | 'battle'>('menu');
  const [isSolo, setIsSolo] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedTheme, setSelectedTheme] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<string>('11');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [roomCode, setRoomCode] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [createdRoomCode, setCreatedRoomCode] = useState<string>('');
  
  const { data: categories, isLoading: categoriesLoading } = useBattleCategories();
  const { data: themes, isLoading: themesLoading } = useBattleThemes(selectedCategory, selectedGrade);
  const createSession = useCreateBattleSession();
  const joinSession = useJoinBattleSession();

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
    
    try {
      const session = await createSession.mutateAsync({
        categoryId: selectedCategory,
        themeId: selectedTheme,
        gradeLevel: selectedGrade,
        questionCount,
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
      setMode('battle');
    } catch (error: any) {
      toast.error(error.message || 'Failed to join session');
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(createdRoomCode);
    setCopied(true);
    toast.success('Room code copied!');
    setTimeout(() => setCopied(false), 2000);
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
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (mode === 'waiting' && sessionId) {
    return (
      <BattleWaitingRoom 
        sessionId={sessionId} 
        roomCode={createdRoomCode}
        onStart={handleBattleStart}
        onCancel={() => setMode('menu')}
      />
    );
  }

  if (mode === 'battle' && sessionId) {
    return <BattleArena sessionId={sessionId} onEnd={handleBattleEnd} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <AnimatePresence mode="wait">
          {mode === 'menu' && (
            <motion.div
              key="menu"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Hero Section */}
              <div className="text-center space-y-4">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", bounce: 0.5 }}
                  className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary/60 shadow-2xl shadow-primary/30"
                >
                  <Swords className="w-12 h-12 text-primary-foreground" />
                </motion.div>
                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                  Knowledge Battle
                </h1>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                  Challenge your friends or test yourself in exciting quiz battles across various subjects!
                </p>
              </div>

              {/* Mode Selection */}
              <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                {/* 1v1 Battle */}
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Card 
                    className="cursor-pointer border-2 hover:border-primary/50 transition-all duration-300 h-full bg-gradient-to-br from-card to-primary/5"
                    onClick={() => {
                      setIsSolo(false);
                      setMode('setup');
                    }}
                  >
                    <CardHeader className="text-center pb-2">
                      <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mb-4">
                        <Users className="w-8 h-8 text-white" />
                      </div>
                      <CardTitle className="text-2xl">1v1 Battle</CardTitle>
                      <CardDescription>
                        Challenge a friend with a room code
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Zap className="w-4 h-4 text-yellow-500" />
                        <span>Real-time competition</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Trophy className="w-4 h-4 text-amber-500" />
                        <span>See who scores higher</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="w-4 h-4 text-blue-500" />
                        <span>Timed questions</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Solo Practice */}
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Card 
                    className="cursor-pointer border-2 hover:border-primary/50 transition-all duration-300 h-full bg-gradient-to-br from-card to-accent/5"
                    onClick={() => {
                      setIsSolo(true);
                      setMode('setup');
                    }}
                  >
                    <CardHeader className="text-center pb-2">
                      <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center mb-4">
                        <User className="w-8 h-8 text-white" />
                      </div>
                      <CardTitle className="text-2xl">Solo Practice</CardTitle>
                      <CardDescription>
                        Practice at your own pace
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Target className="w-4 h-4 text-red-500" />
                        <span>Focus on learning</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Sparkles className="w-4 h-4 text-purple-500" />
                        <span>No pressure environment</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Star className="w-4 h-4 text-yellow-500" />
                        <span>Track your progress</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>

              {/* Join Room */}
              <Card className="max-w-md mx-auto">
                <CardHeader className="text-center">
                  <CardTitle className="text-xl">Join a Battle</CardTitle>
                  <CardDescription>Have a room code? Enter it below</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Input
                    placeholder="Enter room code (e.g., ABC123)"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    className="text-center text-lg tracking-widest font-mono"
                    maxLength={6}
                  />
                  <Button 
                    className="w-full" 
                    onClick={handleJoinSession}
                    disabled={joinSession.isPending || roomCode.length < 6}
                  >
                    {joinSession.isPending ? 'Joining...' : 'Join Battle'}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {mode === 'setup' && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="space-y-6"
            >
              <Button 
                variant="ghost" 
                onClick={() => setMode('menu')}
                className="mb-4"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>

              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold">
                  {isSolo ? 'Solo Practice Setup' : 'Create 1v1 Battle'}
                </h2>
                <p className="text-muted-foreground">
                  Select your category, theme, and preferences
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                {/* Left Column - Category & Theme */}
                <div className="space-y-6">
                  {/* Grade Selection */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Select Your Grade</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Select value={selectedGrade} onValueChange={setSelectedGrade}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose grade" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="9">Grade 9</SelectItem>
                          <SelectItem value="10">Grade 10</SelectItem>
                          <SelectItem value="11">Grade 11</SelectItem>
                          <SelectItem value="12">Grade 12</SelectItem>
                          <SelectItem value="all">All Levels</SelectItem>
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>

                  {/* Category Selection */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Choose Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {categoriesLoading ? (
                        <div className="text-center py-4">Loading categories...</div>
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          {categories?.map((category) => (
                            <motion.div
                              key={category.id}
                              whileHover={{ scale: 1.03 }}
                              whileTap={{ scale: 0.97 }}
                            >
                              <Button
                                variant={selectedCategory === category.id ? "default" : "outline"}
                                className={`w-full h-auto py-3 flex flex-col gap-1 ${
                                  selectedCategory === category.id ? '' : 'hover:border-primary/50'
                                }`}
                                onClick={() => {
                                  setSelectedCategory(category.id);
                                  setSelectedTheme('');
                                }}
                              >
                                <span className="text-2xl">{category.icon}</span>
                                <span className="text-sm font-medium">{category.name}</span>
                              </Button>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column - Theme & Settings */}
                <div className="space-y-6">
                  {/* Theme Selection */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Select Theme</CardTitle>
                      <CardDescription>
                        {selectedCategory 
                          ? `${themes?.length || 0} themes available`
                          : 'Choose a category first'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {selectedCategory ? (
                        themesLoading ? (
                          <div className="text-center py-4">Loading themes...</div>
                        ) : (
                          <div className="max-h-64 overflow-y-auto space-y-2 pr-2">
                            {themes?.map((theme) => (
                              <Button
                                key={theme.id}
                                variant={selectedTheme === theme.id ? "default" : "outline"}
                                className="w-full justify-between"
                                onClick={() => setSelectedTheme(theme.id)}
                              >
                                <span>{theme.name}</span>
                                <Badge 
                                  variant="secondary" 
                                  className={`text-xs ${
                                    theme.difficulty === 'easy' ? 'bg-green-500/20 text-green-600' :
                                    theme.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-600' :
                                    'bg-red-500/20 text-red-600'
                                  }`}
                                >
                                  {theme.difficulty}
                                </Badge>
                              </Button>
                            ))}
                          </div>
                        )
                      ) : (
                        <p className="text-center text-muted-foreground py-8">
                          Select a category to see available themes
                        </p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Question Count */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Number of Questions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-3">
                        {[5, 10, 20].map((count) => (
                          <Button
                            key={count}
                            variant={questionCount === count ? "default" : "outline"}
                            className="flex-1"
                            onClick={() => setQuestionCount(count)}
                          >
                            {count} Qs
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Start Button */}
              <div className="flex justify-center pt-4">
                <Button
                  size="lg"
                  className="px-8 py-6 text-lg"
                  disabled={!selectedCategory || !selectedTheme || createSession.isPending}
                  onClick={handleCreateSession}
                >
                  {createSession.isPending ? (
                    'Creating...'
                  ) : (
                    <>
                      <Play className="mr-2 h-5 w-5" />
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
