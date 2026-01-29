import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Copy, Check, Users, Loader2, ArrowLeft, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useBattleSession, useBattleParticipants } from "@/hooks/useBattle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

interface BattleWaitingRoomProps {
  sessionId: string;
  roomCode: string;
  isHost: boolean;
  onStart: () => void;
  onCancel: () => void;
}

const BattleWaitingRoom = ({ sessionId, roomCode, isHost, onStart, onCancel }: BattleWaitingRoomProps) => {
  const { user } = useAuth();
  const { data: session, refetch: refetchSession } = useBattleSession(sessionId);
  const { data: participants, refetch: refetchParticipants } = useBattleParticipants(sessionId);
  const [copied, setCopied] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  // Stable callback to prevent re-renders
  const handleStart = useCallback(() => {
    if (!hasStarted) {
      setHasStarted(true);
      onStart();
    }
  }, [hasStarted, onStart]);

  // Subscribe to realtime updates for session changes
  useEffect(() => {
    const channel = supabase
      .channel(`battle-session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'battle_sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          console.log('Session updated:', payload);
          refetchSession();
          // When status changes to in_progress, start the battle for everyone
          if (payload.new && (payload.new as any).status === 'in_progress') {
            handleStart();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'battle_participants',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          console.log('Participant joined:', payload);
          refetchParticipants();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId, refetchSession, refetchParticipants, handleStart]);

  // Check if session status is already in_progress (for guest who just joined)
  useEffect(() => {
    if (session?.status === 'in_progress' && !hasStarted) {
      handleStart();
    }
  }, [session?.status, hasStarted, handleStart]);

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    toast.success('Room code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Host starts the battle - updates session status to in_progress
  const handleHostStart = async () => {
    if (!isHost || isStarting) return;
    
    setIsStarting(true);
    try {
      const { error } = await supabase
        .from('battle_sessions')
        .update({
          status: 'in_progress',
          started_at: new Date().toISOString(),
        })
        .eq('id', sessionId);
      
      if (error) throw error;
      
      // The realtime subscription will trigger handleStart for both players
    } catch (error: any) {
      toast.error('Failed to start battle');
      setIsStarting(false);
    }
  };

  const participantCount = participants?.length || 1;
  // Sometimes guest_id may lag behind while participants row already exists.
  // Use participants count as the source of truth for “opponent joined”.
  const hasOpponent = participantCount >= 2;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-primary/5">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <Card className="text-center">
          <CardHeader>
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center mb-4"
            >
              <Users className="w-10 h-10 text-primary-foreground" />
            </motion.div>
            <CardTitle className="text-2xl">{isHost ? 'Waiting for Opponent' : 'Waiting for Host'}</CardTitle>
            <CardDescription>
              {isHost 
                ? 'Share the room code with your friend. Click Start when ready!'
                : 'Wait for the host to start the battle'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Room Code Display */}
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Room Code</p>
              <div 
                className="flex items-center justify-center gap-3 p-4 rounded-lg bg-primary/10 cursor-pointer hover:bg-primary/20 transition-colors"
                onClick={copyRoomCode}
              >
                <span className="text-3xl font-mono font-bold tracking-widest text-primary">
                  {roomCode}
                </span>
                <Button size="icon" variant="ghost" className="h-8 w-8">
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Click to copy</p>
            </div>

            {/* Participants */}
            <div className="space-y-3">
              <p className="text-sm font-medium">Players ({participantCount}/2)</p>
              <div className="flex justify-center gap-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center">
                    <Check className="w-6 h-6 text-green-500" />
                  </div>
                  <span className="text-sm">{isHost ? 'You (Host)' : 'Host'}</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  {hasOpponent ? (
                    <div className="w-12 h-12 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center">
                      <Check className="w-6 h-6 text-green-500" />
                    </div>
                  ) : (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                      className="w-12 h-12 rounded-full border-2 border-dashed border-muted-foreground flex items-center justify-center"
                    >
                      <Loader2 className="w-6 h-6 text-muted-foreground" />
                    </motion.div>
                  )}
                  <span className="text-sm text-muted-foreground">
                    {hasOpponent ? (isHost ? 'Opponent Ready!' : 'You') : 'Waiting...'}
                  </span>
                </div>
              </div>
            </div>

            {/* Status message */}
            {hasOpponent && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-lg border ${
                  isHost 
                    ? 'bg-green-500/10 border-green-500/20' 
                    : 'bg-blue-500/10 border-blue-500/20'
                }`}
              >
                <p className={`text-sm font-medium ${isHost ? 'text-green-600' : 'text-blue-600'}`}>
                  {isHost 
                    ? 'Opponent joined! Click Start to begin the battle.'
                    : 'Waiting for host to start the battle...'}
                </p>
              </motion.div>
            )}

            {!hasOpponent && !isHost && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20"
              >
                <p className="text-sm text-yellow-600 font-medium">
                  Connecting to battle session...
                </p>
              </motion.div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={onCancel} className="flex-1">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              {isHost && hasOpponent && (
                <Button 
                  onClick={handleHostStart} 
                  className="flex-1"
                  disabled={isStarting}
                >
                  <Play className="mr-2 h-4 w-4" />
                  {isStarting ? 'Starting...' : 'Start Battle'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default BattleWaitingRoom;
