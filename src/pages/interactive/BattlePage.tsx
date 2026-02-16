import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Swords, Users, User, ArrowLeft, Play, Target
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { 
  SAT_DOMAINS,
  useCreateBattleSession, 
  useJoinBattleSession 
} from "@/hooks/useBattle";
import BattleArena from "@/components/battle/BattleArena";
import BattleWaitingRoom from "@/components/battle/BattleWaitingRoom";
import GuestWaitingRoom from "@/components/battle/GuestWaitingRoom";

const BattlePage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  
  const [mode, setMode] = useState<'menu' | 'setup' | 'waiting' | 'guest-waiting' | 'battle'>('menu');
  const [isSolo, setIsSolo] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [roomCode, setRoomCode] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [createdRoomCode, setCreatedRoomCode] = useState<string>('');
  
  const createSession = useCreateBattleSession();
  const joinSession = useJoinBattleSession();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const handleCreateSession = async () => {
    if (!selectedDomain) {
      toast.error('Please select a SAT domain');
      return;
    }
    
    try {
      const session = await createSession.mutateAsync({
        domain: selectedDomain,
        questionCount,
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
      setMode('guest-waiting');
    } catch (error: any) {
      toast.error(error.message || 'Failed to join session');
    }
  };

  const handleBattleStart = () => setMode('battle');

  const handleBattleEnd = () => {
    setMode('menu');
    setSessionId(null);
    setSelectedDomain('');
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
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="mb-2"
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
              </Button>

              <div className="text-center space-y-3">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-coral/10">
                  <Swords className="w-8 h-8 text-coral" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold">SAT Battle</h1>
                <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto">
                  Test your SAT knowledge solo or challenge a friend
                </p>
              </div>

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
                  Choose your SAT domain
                </p>
              </div>

              <div className="space-y-4">
                {/* SAT Domain Selection */}
                <div>
                  <label className="text-sm font-medium mb-2 block">SAT Domain</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SAT_DOMAINS.map((domain) => (
                      <Button
                        key={domain.id}
                        variant={selectedDomain === domain.id ? "default" : "outline"}
                        className="h-auto py-3 justify-start gap-3"
                        onClick={() => setSelectedDomain(domain.id)}
                      >
                        <span className="text-xl">{domain.icon}</span>
                        <span className="text-sm">{domain.name}</span>
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Question Count */}
                {selectedDomain && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Questions</label>
                    <div className="flex gap-2">
                      {[5, 10, 20, 30, 50].map((count) => (
                        <Button
                          key={count}
                          variant={questionCount === count ? "default" : "outline"}
                          className="flex-1"
                          onClick={() => setQuestionCount(count)}
                        >
                          {count}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                <Button
                  size="lg"
                  className="w-full"
                  disabled={!selectedDomain || createSession.isPending}
                  onClick={handleCreateSession}
                >
                  {createSession.isPending ? (
                    'Loading questions...'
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
