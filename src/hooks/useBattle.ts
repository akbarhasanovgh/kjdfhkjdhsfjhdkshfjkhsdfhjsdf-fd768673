import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { toast } from 'sonner';

export interface BattleCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string | null;
}

export interface BattleTheme {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  grade_level: string;
  difficulty: string;
}

export interface BattleQuestion {
  id: string;
  theme_id: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation: string | null;
  difficulty: string;
}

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
  questions: string[] | null;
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

export const useBattleCategories = () => {
  return useQuery({
    queryKey: ['battle-categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('battle_categories')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data as BattleCategory[];
    },
  });
};

export const useBattleThemes = (categoryId?: string, gradeLevel?: string) => {
  return useQuery({
    queryKey: ['battle-themes', categoryId, gradeLevel],
    queryFn: async () => {
      let query = supabase.from('battle_themes').select('*');
      
      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }
      
      if (gradeLevel && gradeLevel !== 'all') {
        query = query.or(`grade_level.eq.${gradeLevel},grade_level.eq.all`);
      }
      
      const { data, error } = await query.order('name');
      
      if (error) throw error;
      return data as BattleTheme[];
    },
    enabled: !!categoryId,
  });
};

export const useBattleQuestions = (themeId?: string, limit?: number) => {
  return useQuery({
    queryKey: ['battle-questions', themeId, limit],
    queryFn: async () => {
      let query = supabase
        .from('battle_questions')
        .select('*')
        .eq('theme_id', themeId!);
      
      if (limit) {
        query = query.limit(limit);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      // Shuffle questions
      const shuffled = [...(data || [])].sort(() => Math.random() - 0.5);
      return (limit ? shuffled.slice(0, limit) : shuffled) as BattleQuestion[];
    },
    enabled: !!themeId,
  });
};

export const useCreateBattleSession = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({
      categoryId,
      themeId,
      gradeLevel,
      questionCount,
      timePerQuestion,
      isSolo,
    }: {
      categoryId: string;
      themeId: string;
      gradeLevel: string;
      questionCount: number;
      timePerQuestion: number;
      isSolo: boolean;
    }) => {
      if (!user) throw new Error('Not authenticated');
      
      // Generate room code
      const { data: roomCodeData, error: roomCodeError } = await supabase
        .rpc('generate_room_code');
      
      if (roomCodeError) throw roomCodeError;
      
      // Get random questions for this session
      const { data: questions, error: questionsError } = await supabase
        .from('battle_questions')
        .select('id')
        .eq('theme_id', themeId);
      
      if (questionsError) throw questionsError;
      
      const shuffledQuestionIds = [...(questions || [])]
        .map(q => q.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, questionCount);
      
      // Create session
      const { data: session, error: sessionError } = await supabase
        .from('battle_sessions')
        .insert({
          room_code: roomCodeData,
          host_id: user.id,
          category_id: categoryId,
          theme_id: themeId,
          grade_level: gradeLevel,
          question_count: questionCount,
          time_per_question: timePerQuestion,
          is_solo: isSolo,
          questions: shuffledQuestionIds,
          status: isSolo ? 'in_progress' : 'waiting',
          started_at: isSolo ? new Date().toISOString() : null,
        })
        .select()
        .single();
      
      if (sessionError) throw sessionError;
      
      // Create participant record for host
      const { error: participantError } = await supabase
        .from('battle_participants')
        .insert({
          session_id: session.id,
          user_id: user.id,
        });
      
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
      
      // Use secure RPC to lookup session by room code (prevents enumeration attacks)
      const { data: sessions, error: findError } = await supabase
        .rpc('lookup_battle_session_by_code', { 
          room_code_input: roomCode.toUpperCase() 
        });
      
      if (findError) throw findError;
      
      const session = sessions?.[0];
      if (!session) {
        throw new Error('Session not found or already started');
      }
      
      if (session.host_id === user.id) {
        throw new Error('You cannot join your own session');
      }
      
      // Update session with guest (but don't start yet - host controls that)
      const { error: updateError } = await supabase
        .from('battle_sessions')
        .update({
          guest_id: user.id,
          // Don't set status to in_progress - host will do that
        })
        .eq('id', session.id);
      
      if (updateError) throw updateError;
      
      // Create participant record for guest
      const { error: participantError } = await supabase
        .from('battle_participants')
        .insert({
          session_id: session.id,
          user_id: user.id,
        });
      
      if (participantError) throw participantError;
      
      // Return full session data after joining (now user is guest, so RLS allows access)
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
    refetchInterval: 1000, // Poll every second for updates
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
      questionId,
      answer,
      timeTaken,
      isCorrect,
    }: {
      sessionId: string;
      questionId: string;
      answer: number;
      timeTaken: number;
      isCorrect: boolean;
    }) => {
      if (!user) throw new Error('Not authenticated');
      
      // Get current participant data
      const { data: participant, error: fetchError } = await supabase
        .from('battle_participants')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .single();
      
      if (fetchError) throw fetchError;
      
      const currentAnswers = (participant.answers as any[]) || [];
      const newAnswers = [...currentAnswers, { question_id: questionId, answer, time_taken: timeTaken, is_correct: isCorrect }];
      const newScore = participant.score + (isCorrect ? 100 + Math.max(0, 50 - Math.floor(timeTaken / 1000)) : 0);
      
      // Update participant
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
      
      // Mark participant as finished
      const { error: participantError } = await supabase
        .from('battle_participants')
        .update({ is_finished: true })
        .eq('session_id', sessionId)
        .eq('user_id', user.id);
      
      if (participantError) throw participantError;
      
      // Check if all participants are finished
      const { data: participants, error: fetchError } = await supabase
        .from('battle_participants')
        .select('*')
        .eq('session_id', sessionId);
      
      if (fetchError) throw fetchError;
      
      const allFinished = participants?.every(p => p.is_finished);
      
      if (allFinished) {
        // Update session status
        const { error: sessionError } = await supabase
          .from('battle_sessions')
          .update({
            status: 'completed',
            ended_at: new Date().toISOString(),
          })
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

export const useSessionQuestions = (questionIds?: string[]) => {
  return useQuery({
    queryKey: ['session-questions', questionIds],
    queryFn: async () => {
      if (!questionIds || questionIds.length === 0) return [];
      
      const { data, error } = await supabase
        .from('battle_questions')
        .select('*')
        .in('id', questionIds);
      
      if (error) throw error;
      
      // Return in the order of questionIds
      const questionMap = new Map((data || []).map(q => [q.id, q]));
      return questionIds.map(id => questionMap.get(id)).filter(Boolean) as BattleQuestion[];
    },
    enabled: !!questionIds && questionIds.length > 0,
  });
};
