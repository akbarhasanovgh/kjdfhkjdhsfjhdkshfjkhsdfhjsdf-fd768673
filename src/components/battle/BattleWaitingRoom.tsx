import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Copy, Check, Users, Loader2, ArrowLeft, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useBattleSession, useBattleParticipants } from "@/hooks/useBattle";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface BattleWaitingRoomProps {
  sessionId: string;
  roomCode: string;
  onStart: () => void;
  onCancel: () => void;
}

const BattleWaitingRoom = ({ sessionId, roomCode, onStart, onCancel }: BattleWaitingRoomProps) => {
  const { data: session, refetch: refetchSession } = useBattleSession(sessionId);
  const { data: participants, refetch: refetchParticipants } = useBattleParticipants(sessionId);
  const [copied, setCopied] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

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
          // Auto-start when status changes to in_progress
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

  // Also check status on initial load and poll updates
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

  const hasGuest = !!session?.guest_id;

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
            <CardTitle className="text-2xl">Waiting for Opponent</CardTitle>
            <CardDescription>
              Share the room code with your friend to start the battle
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
              <p className="text-sm font-medium">Players ({participants?.length || 1}/2)</p>
              <div className="flex justify-center gap-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center">
                    <Check className="w-6 h-6 text-green-500" />
                  </div>
                  <span className="text-sm">You</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  {hasGuest ? (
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
                    {hasGuest ? 'Opponent Ready!' : 'Waiting...'}
                  </span>
                </div>
              </div>
            </div>

            {/* Auto-start message */}
            {hasGuest && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-green-500/10 rounded-lg border border-green-500/20"
              >
                <p className="text-sm text-green-600 font-medium">
                  Opponent joined! Starting battle...
                </p>
              </motion.div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={onCancel} className="flex-1">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              {hasGuest && (
                <Button onClick={handleStart} className="flex-1">
                  <Play className="mr-2 h-4 w-4" />
                  Start Now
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
