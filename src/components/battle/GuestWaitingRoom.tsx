import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Users, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useBattleSession } from "@/hooks/useBattle";
import { supabase } from "@/integrations/supabase/client";

interface GuestWaitingRoomProps {
  sessionId: string;
  onStart: () => void;
  onCancel: () => void;
}

const GuestWaitingRoom = ({ sessionId, onStart, onCancel }: GuestWaitingRoomProps) => {
  const { data: session, refetch: refetchSession } = useBattleSession(sessionId);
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
      .channel(`guest-battle-session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'battle_sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          console.log('Session updated (guest):', payload);
          refetchSession();
          // When status changes to in_progress, start the battle
          if (payload.new && (payload.new as any).status === 'in_progress') {
            handleStart();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId, refetchSession, handleStart]);

  // Check if session status is already in_progress
  useEffect(() => {
    if (session?.status === 'in_progress' && !hasStarted) {
      handleStart();
    }
  }, [session?.status, hasStarted, handleStart]);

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
              className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mb-4"
            >
              <Users className="w-10 h-10 text-white" />
            </motion.div>
            <CardTitle className="text-2xl">Waiting for Host</CardTitle>
            <CardDescription>
              You've joined the battle! Wait for the host to start.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status */}
            <div className="flex items-center justify-center gap-3">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              >
                <Loader2 className="w-6 h-6 text-primary" />
              </motion.div>
              <span className="text-muted-foreground">
                Waiting for host to start the battle...
              </span>
            </div>

            {/* Info */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20"
            >
              <p className="text-sm text-blue-600">
                The battle will start automatically when the host clicks Start.
              </p>
            </motion.div>

            {/* Cancel Button */}
            <Button variant="outline" onClick={onCancel} className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Leave Room
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default GuestWaitingRoom;
