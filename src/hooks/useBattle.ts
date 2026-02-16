import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { toast } from 'sonner';
import { PineSATQuestion, normalizePineSATQuestion, NormalizedQuestion } from './usePineSAT';

// SAT domains used as battle "themes"
export const SAT_DOMAINS = [
  { id: 'Craft and Structure', name: 'Craft and Structure', icon: '🏗️' },
  { id: 'Information and Ideas', name: 'Information and Ideas', icon: '💡' },
  { id: 'Standard English Conventions', name: 'Standard English Conventions', icon: '📝' },
  { id: 'Expression of Ideas', name: 'Expression of Ideas', icon: '✍️' },
];

export interface BattleSession {
  id: string;
  room_code: string;
  host_id: string;
  guest_id: string | null;
  category_id: string;
  theme_id: string;
  grade_level: string;
  question_count: number;
  time_per_question: number;
  status: string;
  is_solo: boolean;
  current_question_index: number;
  questions: any;
  started_at: string | null;
  ended_at: string | null;
}

export interface BattleParticipant {
  id: string;
  session_id: string;
  user_id: string;
  answers: any[];
  score: number;
  current_question: number;
  is_finished: boolean;
}

async function fetchPineSATForBattle(domain: string, limit: number): Promise<NormalizedQuestion[]> {
  const queryParams: Record<string, string> = {
    section: 'ENGLISH',
    domain,
    limit: String(limit),
  };

  const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pinesat-proxy`);
  Object.entries(queryParams).forEach(([k, v]) => url.searchParams.set(k, v));

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch PineSAT questions: ${response.status}`);
  }

  const raw: PineSATQuestion[] = await response.json();
  return raw.map(normalizePineSATQuestion);
}

export const useCreateBattleSession = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      domain,
      questionCount,
      isSolo,
    }: {
      domain: string;
      questionCount: number;
      isSolo: boolean;
    }) => {
      if (!user) throw new Error('Not authenticated');

      // Generate room code
      const { data: roomCodeData, error: roomCodeError } = await supabase.rpc('generate_room_code');
      if (roomCodeError) throw roomCodeError;

      // Fetch questions from PineSAT API
      const allQuestions = await fetchPineSATForBattle(domain, 200);
      
      // Shuffle and pick
      const shuffled = [...allQuestions].sort(() => Math.random() - 0.5).slice(0, questionCount);
      
      if (shuffled.length < questionCount) {
        throw new Error(`Only ${shuffled.length} questions available for this domain. Try fewer questions.`);
      }

      // We need a valid UUID for category_id and theme_id since the DB requires them.
      // Use a dummy approach: get the first battle_category and battle_theme
      const { data: cats } = await supabase.from('battle_categories').select('id').limit(1);
      const { data: themes } = await supabase.from('battle_themes').select('id').limit(1);
      
      const dummyCatId = cats?.[0]?.id;
      const dummyThemeId = themes?.[0]?.id;
      
      if (!dummyCatId || !dummyThemeId) {
        throw new Error('Battle categories not configured. Please contact admin.');
      }

      // Store full question data in session JSON
      const { data: session, error: sessionError } = await supabase
        .from('battle_sessions')
        .insert({
          room_code: roomCodeData,
          host_id: user.id,
          category_id: dummyCatId,
          theme_id: dummyThemeId,
          grade_level: 'all',
          question_count: shuffled.length,
          time_per_question: 30,
          is_solo: isSolo,
          questions: shuffled as any,
          status: isSolo ? 'in_progress' : 'waiting',
          started_at: isSolo ? new Date().toISOString() : null,
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      // Create participant record for host
      const { error: participantError } = await supabase
        .from('battle_participants')
        .insert({ session_id: session.id, user_id: user.id });

      if (participantError) throw participantError;

      return session as BattleSession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['battle-sessions'] });
    },
  });
};

export const useJoinBattleSession = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (roomCode: string) => {
      if (!user) throw new Error('Not authenticated');

      const { data: sessions, error: findError } = await supabase
        .rpc('lookup_battle_session_by_code', { room_code_input: roomCode.toUpperCase() });

      if (findError) throw findError;

      const session = sessions?.[0];
      if (!session) throw new Error('Session not found or already started');
      if (session.host_id === user.id) throw new Error('You cannot join your own session');

      const { error: updateError } = await supabase
        .from('battle_sessions')
        .update({ guest_id: user.id })
        .eq('id', session.id);

      if (updateError) throw updateError;

      const { error: participantError } = await supabase
        .from('battle_participants')
        .insert({ session_id: session.id, user_id: user.id });

      if (participantError) throw participantError;

      const { data: fullSession, error: fetchError } = await supabase
        .from('battle_sessions')
        .select('*')
        .eq('id', session.id)
        .single();

      if (fetchError) throw fetchError;
      return fullSession as BattleSession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['battle-sessions'] });
    },
  });
};

export const useBattleSession = (sessionId?: string) => {
  return useQuery({
    queryKey: ['battle-session', sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('battle_sessions')
        .select('*')
        .eq('id', sessionId!)
        .single();

      if (error) throw error;
      return data as BattleSession;
    },
    enabled: !!sessionId,
    refetchInterval: 1000,
  });
};

export const useBattleParticipants = (sessionId?: string) => {
  return useQuery({
    queryKey: ['battle-participants', sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('battle_participants')
        .select('*')
        .eq('session_id', sessionId!);

      if (error) throw error;
      return data as BattleParticipant[];
    },
    enabled: !!sessionId,
    refetchInterval: 1000,
  });
};

export const useSubmitAnswer = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sessionId,
      questionIndex,
      answer,
      isCorrect,
    }: {
      sessionId: string;
      questionIndex: number;
      answer: number;
      isCorrect: boolean;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const { data: participant, error: fetchError } = await supabase
        .from('battle_participants')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .single();

      if (fetchError) throw fetchError;

      const currentAnswers = (participant.answers as any[]) || [];
      const newAnswers = [...currentAnswers, { question_index: questionIndex, answer, is_correct: isCorrect }];
      // 1 point per correct answer
      const newScore = participant.score + (isCorrect ? 1 : 0);

      const { error: updateError } = await supabase
        .from('battle_participants')
        .update({
          answers: newAnswers,
          score: newScore,
          current_question: participant.current_question + 1,
        })
        .eq('id', participant.id);

      if (updateError) throw updateError;
      return { score: newScore };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['battle-participants'] });
    },
  });
};

export const useFinishBattle = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => {
      if (!user) throw new Error('Not authenticated');

      const { error: participantError } = await supabase
        .from('battle_participants')
        .update({ is_finished: true })
        .eq('session_id', sessionId)
        .eq('user_id', user.id);

      if (participantError) throw participantError;

      const { data: participants, error: fetchError } = await supabase
        .from('battle_participants')
        .select('*')
        .eq('session_id', sessionId);

      if (fetchError) throw fetchError;

      const allFinished = participants?.every(p => p.is_finished);

      if (allFinished) {
        const { error: sessionError } = await supabase
          .from('battle_sessions')
          .update({ status: 'completed', ended_at: new Date().toISOString() })
          .eq('id', sessionId);

        if (sessionError) throw sessionError;
      }

      return { allFinished };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['battle-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['battle-participants'] });
    },
  });
};
