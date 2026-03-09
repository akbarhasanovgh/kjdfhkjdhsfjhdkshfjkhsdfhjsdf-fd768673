export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      avatar_options: {
        Row: {
          category: string
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          name: string
          order_index: number
          required_tier: string
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          image_url: string
          is_active?: boolean
          name: string
          order_index?: number
          required_tier?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          name?: string
          order_index?: number
          required_tier?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          category: string
          created_at: string
          criteria: Json
          description: string | null
          icon: string
          id: string
          name: string
        }
        Insert: {
          category: string
          created_at?: string
          criteria?: Json
          description?: string | null
          icon: string
          id?: string
          name: string
        }
        Update: {
          category?: string
          created_at?: string
          criteria?: Json
          description?: string | null
          icon?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      battle_categories: {
        Row: {
          color: string
          created_at: string
          description: string | null
          icon: string
          id: string
          name: string
        }
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      battle_participants: {
        Row: {
          answers: Json
          created_at: string
          current_question: number
          id: string
          is_finished: boolean
          score: number
          session_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          answers?: Json
          created_at?: string
          current_question?: number
          id?: string
          is_finished?: boolean
          score?: number
          session_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: Json
          created_at?: string
          current_question?: number
          id?: string
          is_finished?: boolean
          score?: number
          session_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "battle_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_questions: {
        Row: {
          correct_answer: number
          created_at: string
          difficulty: string
          explanation: string | null
          id: string
          options: Json
          question: string
          theme_id: string
        }
        Insert: {
          correct_answer?: number
          created_at?: string
          difficulty?: string
          explanation?: string | null
          id?: string
          options?: Json
          question: string
          theme_id: string
        }
        Update: {
          correct_answer?: number
          created_at?: string
          difficulty?: string
          explanation?: string | null
          id?: string
          options?: Json
          question?: string
          theme_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_questions_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "battle_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_sessions: {
        Row: {
          category_id: string
          created_at: string
          current_question_index: number
          ended_at: string | null
          grade_level: string
          guest_id: string | null
          host_id: string
          id: string
          is_solo: boolean
          question_count: number
          questions: Json | null
          room_code: string
          started_at: string | null
          status: string
          theme_id: string
          time_per_question: number
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          current_question_index?: number
          ended_at?: string | null
          grade_level?: string
          guest_id?: string | null
          host_id: string
          id?: string
          is_solo?: boolean
          question_count?: number
          questions?: Json | null
          room_code: string
          started_at?: string | null
          status?: string
          theme_id: string
          time_per_question?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          current_question_index?: number
          ended_at?: string | null
          grade_level?: string
          guest_id?: string | null
          host_id?: string
          id?: string
          is_solo?: boolean
          question_count?: number
          questions?: Json | null
          room_code?: string
          started_at?: string | null
          status?: string
          theme_id?: string
          time_per_question?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_sessions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "battle_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "battle_sessions_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "battle_themes"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_themes: {
        Row: {
          category_id: string
          created_at: string
          description: string | null
          difficulty: string
          grade_level: string
          id: string
          name: string
        }
        Insert: {
          category_id: string
          created_at?: string
          description?: string | null
          difficulty?: string
          grade_level?: string
          id?: string
          name: string
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string | null
          difficulty?: string
          grade_level?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_themes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "battle_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author: string
          category: string
          content: string
          cover_image: string | null
          created_at: string
          excerpt: string | null
          id: string
          required_tier: Database["public"]["Enums"]["subscription_tier"] | null
          tags: string[] | null
          title: string
          updated_at: string
        }
        Insert: {
          author?: string
          category: string
          content: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          required_tier?:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          category?: string
          content?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          required_tier?:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      books: {
        Row: {
          author: string
          category: string | null
          cover_image: string | null
          created_at: string
          description: string | null
          id: string
          pdf_url: string
          title: string
        }
        Insert: {
          author: string
          category?: string | null
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          pdf_url: string
          title: string
        }
        Update: {
          author?: string
          category?: string | null
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          pdf_url?: string
          title?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          created_at: string
          description: string | null
          duration: string | null
          id: string
          is_free: boolean | null
          level: string | null
          link: string | null
          majors: string[] | null
          provider: string
          rating: number | null
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_free?: boolean | null
          level?: string | null
          link?: string | null
          majors?: string[] | null
          provider: string
          rating?: number | null
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_free?: boolean | null
          level?: string | null
          link?: string | null
          majors?: string[] | null
          provider?: string
          rating?: number | null
          title?: string
        }
        Relationships: []
      }
      custom_test_questions: {
        Row: {
          battle_theme_id: string | null
          correct_answer: number
          created_at: string
          explanation: string | null
          id: string
          options: Json
          order_index: number | null
          question: string
          question_image_url: string | null
          synced_battle_question_id: string | null
          test_id: string
          use_in_battle: boolean | null
        }
        Insert: {
          battle_theme_id?: string | null
          correct_answer?: number
          created_at?: string
          explanation?: string | null
          id?: string
          options?: Json
          order_index?: number | null
          question: string
          question_image_url?: string | null
          synced_battle_question_id?: string | null
          test_id: string
          use_in_battle?: boolean | null
        }
        Update: {
          battle_theme_id?: string | null
          correct_answer?: number
          created_at?: string
          explanation?: string | null
          id?: string
          options?: Json
          order_index?: number | null
          question?: string
          question_image_url?: string | null
          synced_battle_question_id?: string | null
          test_id?: string
          use_in_battle?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "custom_test_questions_battle_theme_id_fkey"
            columns: ["battle_theme_id"]
            isOneToOne: false
            referencedRelation: "battle_themes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_test_questions_synced_battle_question_id_fkey"
            columns: ["synced_battle_question_id"]
            isOneToOne: false
            referencedRelation: "battle_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_test_questions_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "custom_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_tests: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          test_type: string
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          test_type?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          test_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      device_fingerprints: {
        Row: {
          created_at: string
          fingerprint_hash: string
          id: string
          ip_address: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          fingerprint_hash: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          fingerprint_hash?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      email_verifications: {
        Row: {
          code: string
          created_at: string
          email: string
          expires_at: string
          id: string
          verified: boolean
        }
        Insert: {
          code: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          verified?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          verified?: boolean
        }
        Relationships: []
      }
      exam_passages: {
        Row: {
          created_at: string
          difficulty_level: string
          estimated_reading_time_minutes: number
          exam_type: string
          id: string
          ielts_band_target: number | null
          is_active: boolean
          passage_text: string
          reasoning_types: string[]
          sat_difficulty: number | null
          section: string
          title: string
          topic_category: string
          updated_at: string
          vocabulary_level: string
          word_count: number
          writing_prompt: string | null
          writing_sample_answer: string | null
          writing_task_type: string | null
        }
        Insert: {
          created_at?: string
          difficulty_level: string
          estimated_reading_time_minutes: number
          exam_type: string
          id?: string
          ielts_band_target?: number | null
          is_active?: boolean
          passage_text: string
          reasoning_types?: string[]
          sat_difficulty?: number | null
          section?: string
          title: string
          topic_category: string
          updated_at?: string
          vocabulary_level: string
          word_count: number
          writing_prompt?: string | null
          writing_sample_answer?: string | null
          writing_task_type?: string | null
        }
        Update: {
          created_at?: string
          difficulty_level?: string
          estimated_reading_time_minutes?: number
          exam_type?: string
          id?: string
          ielts_band_target?: number | null
          is_active?: boolean
          passage_text?: string
          reasoning_types?: string[]
          sat_difficulty?: number | null
          section?: string
          title?: string
          topic_category?: string
          updated_at?: string
          vocabulary_level?: string
          word_count?: number
          writing_prompt?: string | null
          writing_sample_answer?: string | null
          writing_task_type?: string | null
        }
        Relationships: []
      }
      exam_questions: {
        Row: {
          correct_answer: number
          created_at: string
          difficulty: string
          domain: string
          explanation: string
          id: string
          options: Json
          order_index: number
          passage_id: string
          question_text: string
          question_type: string
          reasoning_type: string
          score_band: number | null
          skill: string
        }
        Insert: {
          correct_answer: number
          created_at?: string
          difficulty?: string
          domain?: string
          explanation: string
          id?: string
          options?: Json
          order_index?: number
          passage_id: string
          question_text: string
          question_type: string
          reasoning_type: string
          score_band?: number | null
          skill?: string
        }
        Update: {
          correct_answer?: number
          created_at?: string
          difficulty?: string
          domain?: string
          explanation?: string
          id?: string
          options?: Json
          order_index?: number
          passage_id?: string
          question_text?: string
          question_type?: string
          reasoning_type?: string
          score_band?: number | null
          skill?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_questions_passage_id_fkey"
            columns: ["passage_id"]
            isOneToOne: false
            referencedRelation: "exam_passages"
            referencedColumns: ["id"]
          },
        ]
      }
      extracurricular_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      extracurricular_ideas: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          difficulty: string | null
          id: string
          impact_level: string | null
          name: string
          resources: string[] | null
          time_commitment: string | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          id?: string
          impact_level?: string | null
          name: string
          resources?: string[] | null
          time_commitment?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          difficulty?: string | null
          id?: string
          impact_level?: string | null
          name?: string
          resources?: string[] | null
          time_commitment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "extracurricular_ideas_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "extracurricular_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      habit_logs: {
        Row: {
          completed_at: string
          habit_id: string
          id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          habit_id: string
          id?: string
          user_id: string
        }
        Update: {
          completed_at?: string
          habit_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_logs_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          color: string | null
          created_at: string
          frequency: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          frequency: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          frequency?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      internships: {
        Row: {
          company: string
          created_at: string
          deadline: string | null
          description: string | null
          duration: string | null
          id: string
          is_paid: boolean | null
          is_remote: boolean | null
          link: string | null
          location: string | null
          majors: string[] | null
          requirements: string[] | null
          title: string
        }
        Insert: {
          company: string
          created_at?: string
          deadline?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_paid?: boolean | null
          is_remote?: boolean | null
          link?: string | null
          location?: string | null
          majors?: string[] | null
          requirements?: string[] | null
          title: string
        }
        Update: {
          company?: string
          created_at?: string
          deadline?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_paid?: boolean | null
          is_remote?: boolean | null
          link?: string | null
          location?: string | null
          majors?: string[] | null
          requirements?: string[] | null
          title?: string
        }
        Relationships: []
      }
      learning_courses: {
        Row: {
          category: string
          created_at: string
          description: string | null
          has_ai_helper: boolean | null
          has_code_compiler: boolean | null
          id: string
          instructor: string | null
          is_featured: boolean | null
          level: string | null
          thumbnail_url: string | null
          title: string
          total_duration: string | null
          updated_at: string
          video_max_height_vh: number | null
          video_max_height_with_tools_vh: number | null
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          has_ai_helper?: boolean | null
          has_code_compiler?: boolean | null
          id?: string
          instructor?: string | null
          is_featured?: boolean | null
          level?: string | null
          thumbnail_url?: string | null
          title: string
          total_duration?: string | null
          updated_at?: string
          video_max_height_vh?: number | null
          video_max_height_with_tools_vh?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          has_ai_helper?: boolean | null
          has_code_compiler?: boolean | null
          id?: string
          instructor?: string | null
          is_featured?: boolean | null
          level?: string | null
          thumbnail_url?: string | null
          title?: string
          total_duration?: string | null
          updated_at?: string
          video_max_height_vh?: number | null
          video_max_height_with_tools_vh?: number | null
        }
        Relationships: []
      }
      learning_notes: {
        Row: {
          content: string
          course_id: string
          created_at: string
          id: string
          timestamp_seconds: number | null
          updated_at: string
          user_id: string
          video_id: string | null
        }
        Insert: {
          content?: string
          course_id: string
          created_at?: string
          id?: string
          timestamp_seconds?: number | null
          updated_at?: string
          user_id: string
          video_id?: string | null
        }
        Update: {
          content?: string
          course_id?: string
          created_at?: string
          id?: string
          timestamp_seconds?: number | null
          updated_at?: string
          user_id?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_notes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "learning_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_notes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "learning_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_progress: {
        Row: {
          course_id: string
          id: string
          is_completed: boolean | null
          last_watched_at: string | null
          user_id: string
          video_id: string
          watched_seconds: number | null
        }
        Insert: {
          course_id: string
          id?: string
          is_completed?: boolean | null
          last_watched_at?: string | null
          user_id: string
          video_id: string
          watched_seconds?: number | null
        }
        Update: {
          course_id?: string
          id?: string
          is_completed?: boolean | null
          last_watched_at?: string | null
          user_id?: string
          video_id?: string
          watched_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "learning_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_progress_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "learning_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_videos: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          duration: string | null
          id: string
          order_index: number
          title: string
          youtube_video_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          title: string
          youtube_video_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          title?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_videos_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "learning_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      majors: {
        Row: {
          category: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      mock_test_results: {
        Row: {
          answers: Json | null
          correct_answers: number
          created_at: string
          id: string
          max_score: number
          score: number
          section: string | null
          test_type: string
          time_taken_seconds: number | null
          total_questions: number
          user_id: string
        }
        Insert: {
          answers?: Json | null
          correct_answers: number
          created_at?: string
          id?: string
          max_score: number
          score: number
          section?: string | null
          test_type: string
          time_taken_seconds?: number | null
          total_questions: number
          user_id: string
        }
        Update: {
          answers?: Json | null
          correct_answers?: number
          created_at?: string
          id?: string
          max_score?: number
          score?: number
          section?: string | null
          test_type?: string
          time_taken_seconds?: number | null
          total_questions?: number
          user_id?: string
        }
        Relationships: []
      }
      notebooks: {
        Row: {
          content: string | null
          created_at: string
          folder: string | null
          id: string
          is_pinned: boolean | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          folder?: string | null
          id?: string
          is_pinned?: boolean | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          folder?: string | null
          id?: string
          is_pinned?: boolean | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          message: string
          schedule_at: string | null
          sent_at: string | null
          target_audience: string | null
          template_type: string | null
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          message: string
          schedule_at?: string | null
          sent_at?: string | null
          target_audience?: string | null
          template_type?: string | null
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          message?: string
          schedule_at?: string | null
          sent_at?: string | null
          target_audience?: string | null
          template_type?: string | null
          title?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string
          id: string
          page_path: string
          referrer: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          page_path: string
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          page_path?: string
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      platform_texts: {
        Row: {
          created_at: string
          custom_text: string | null
          default_text: string
          description: string | null
          id: string
          page: string
          text_key: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_text?: string | null
          default_text: string
          description?: string | null
          id?: string
          page: string
          text_key: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_text?: string | null
          default_text?: string
          description?: string | null
          id?: string
          page?: string
          text_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      podcast_episodes: {
        Row: {
          created_at: string
          description: string | null
          duration: string | null
          id: string
          order_index: number
          series_id: string
          title: string
          youtube_video_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          series_id: string
          title: string
          youtube_video_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          series_id?: string
          title?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "podcast_episodes_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "podcast_series"
            referencedColumns: ["id"]
          },
        ]
      }
      podcast_notes: {
        Row: {
          content: string
          created_at: string
          episode_id: string | null
          id: string
          series_id: string
          timestamp_seconds: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          episode_id?: string | null
          id?: string
          series_id: string
          timestamp_seconds?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          episode_id?: string | null
          id?: string
          series_id?: string
          timestamp_seconds?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "podcast_notes_episode_id_fkey"
            columns: ["episode_id"]
            isOneToOne: false
            referencedRelation: "podcast_episodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "podcast_notes_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "podcast_series"
            referencedColumns: ["id"]
          },
        ]
      }
      podcast_series: {
        Row: {
          category: string
          channel_title: string | null
          created_at: string
          description: string | null
          id: string
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          channel_title?: string | null
          created_at?: string
          description?: string | null
          id?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          channel_title?: string | null
          created_at?: string
          description?: string | null
          id?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      podcasts: {
        Row: {
          audio_url: string
          cover_image: string | null
          created_at: string
          description: string | null
          duration: string | null
          id: string
          language: string
          title: string
        }
        Insert: {
          audio_url: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          language: string
          title: string
        }
        Update: {
          audio_url?: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          language?: string
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          country: string | null
          created_at: string
          email: string | null
          extracurriculars: string[] | null
          field_of_study: string | null
          full_name: string | null
          grade: string | null
          has_tests: boolean | null
          id: string
          ielts_score: number | null
          onboarding_completed: boolean | null
          sat_score: number | null
          target_countries: string[] | null
          toefl_score: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          age?: number | null
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          extracurriculars?: string[] | null
          field_of_study?: string | null
          full_name?: string | null
          grade?: string | null
          has_tests?: boolean | null
          id?: string
          ielts_score?: number | null
          onboarding_completed?: boolean | null
          sat_score?: number | null
          target_countries?: string[] | null
          toefl_score?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          extracurriculars?: string[] | null
          field_of_study?: string | null
          full_name?: string | null
          grade?: string | null
          has_tests?: boolean | null
          id?: string
          ielts_score?: number | null
          onboarding_completed?: boolean | null
          sat_score?: number | null
          target_countries?: string[] | null
          toefl_score?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promocode_activations: {
        Row: {
          activated_at: string
          id: string
          promocode_id: string
          user_id: string
        }
        Insert: {
          activated_at?: string
          id?: string
          promocode_id: string
          user_id: string
        }
        Update: {
          activated_at?: string
          id?: string
          promocode_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promocode_activations_promocode_id_fkey"
            columns: ["promocode_id"]
            isOneToOne: false
            referencedRelation: "promocodes"
            referencedColumns: ["id"]
          },
        ]
      }
      promocodes: {
        Row: {
          code: string
          created_at: string
          current_activations: number | null
          duration_days: number | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          max_activations: number | null
          tier: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          current_activations?: number | null
          duration_days?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_activations?: number | null
          tier: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          current_activations?: number | null
          duration_days?: number | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          max_activations?: number | null
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      reading_progress: {
        Row: {
          book_id: string
          current_page: number | null
          id: string
          total_pages: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          book_id: string
          current_page?: number | null
          id?: string
          total_pages?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          current_page?: number | null
          id?: string
          total_pages?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_progress_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      research_collection_items: {
        Row: {
          collection_id: string
          created_at: string
          id: string
          notes: string | null
          pageid: number | null
          snippet: string | null
          thumbnail_url: string | null
          title: string
          wikipedia_url: string | null
        }
        Insert: {
          collection_id: string
          created_at?: string
          id?: string
          notes?: string | null
          pageid?: number | null
          snippet?: string | null
          thumbnail_url?: string | null
          title: string
          wikipedia_url?: string | null
        }
        Update: {
          collection_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          pageid?: number | null
          snippet?: string | null
          thumbnail_url?: string | null
          title?: string
          wikipedia_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "research_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "research_collections"
            referencedColumns: ["id"]
          },
        ]
      }
      research_collections: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sat_vocabulary: {
        Row: {
          created_at: string
          definition: string
          id: string
          part_of_speech: string
          word: string
          word_number: number
        }
        Insert: {
          created_at?: string
          definition: string
          id?: string
          part_of_speech?: string
          word: string
          word_number: number
        }
        Update: {
          created_at?: string
          definition?: string
          id?: string
          part_of_speech?: string
          word?: string
          word_number?: number
        }
        Relationships: []
      }
      saved_internships: {
        Row: {
          created_at: string
          id: string
          internship_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          internship_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          internship_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_internships_internship_id_fkey"
            columns: ["internship_id"]
            isOneToOne: false
            referencedRelation: "internships"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_roadmaps: {
        Row: {
          content: string
          created_at: string
          id: string
          title: string
          university_name: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          title: string
          university_name?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          title?: string
          university_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      saved_scholarships: {
        Row: {
          created_at: string
          id: string
          scholarship_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          scholarship_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          scholarship_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_scholarships_scholarship_id_fkey"
            columns: ["scholarship_id"]
            isOneToOne: false
            referencedRelation: "scholarships"
            referencedColumns: ["id"]
          },
        ]
      }
      scholarships: {
        Row: {
          amount_text: string | null
          amount_usd: number | null
          countries: string[] | null
          created_at: string
          deadline: string | null
          description: string | null
          eligibility: string[] | null
          id: string
          is_recurring: boolean | null
          link: string | null
          majors: string[] | null
          name: string
          provider: string
        }
        Insert: {
          amount_text?: string | null
          amount_usd?: number | null
          countries?: string[] | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          eligibility?: string[] | null
          id?: string
          is_recurring?: boolean | null
          link?: string | null
          majors?: string[] | null
          name: string
          provider: string
        }
        Update: {
          amount_text?: string | null
          amount_usd?: number | null
          countries?: string[] | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          eligibility?: string[] | null
          id?: string
          is_recurring?: boolean | null
          link?: string | null
          majors?: string[] | null
          name?: string
          provider?: string
        }
        Relationships: []
      }
      todos: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          is_completed: boolean | null
          priority: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean | null
          priority?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          is_completed?: boolean | null
          priority?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      universities: {
        Row: {
          acceptance_rate: number | null
          city: string | null
          country: string
          created_at: string
          id: string
          ielts_min: number | null
          logo_url: string | null
          name: string
          popular_fields: string[] | null
          ranking: number | null
          sat_max: number | null
          sat_min: number | null
          toefl_min: number | null
          tuition_usd: number | null
          website: string | null
        }
        Insert: {
          acceptance_rate?: number | null
          city?: string | null
          country: string
          created_at?: string
          id?: string
          ielts_min?: number | null
          logo_url?: string | null
          name: string
          popular_fields?: string[] | null
          ranking?: number | null
          sat_max?: number | null
          sat_min?: number | null
          toefl_min?: number | null
          tuition_usd?: number | null
          website?: string | null
        }
        Update: {
          acceptance_rate?: number | null
          city?: string | null
          country?: string
          created_at?: string
          id?: string
          ielts_min?: number | null
          logo_url?: string | null
          name?: string
          popular_fields?: string[] | null
          ranking?: number | null
          sat_max?: number | null
          sat_min?: number | null
          toefl_min?: number | null
          tuition_usd?: number | null
          website?: string | null
        }
        Relationships: []
      }
      university_major_rankings: {
        Row: {
          created_at: string
          id: string
          major_id: string | null
          ranking: number | null
          score: number | null
          university_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          major_id?: string | null
          ranking?: number | null
          score?: number | null
          university_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          major_id?: string | null
          ranking?: number | null
          score?: number | null
          university_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "university_major_rankings_major_id_fkey"
            columns: ["major_id"]
            isOneToOne: false
            referencedRelation: "majors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "university_major_rankings_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activity: {
        Row: {
          activity_type: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          activity_type: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          activity_type?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          started_at: string
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          started_at?: string
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          started_at?: string
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_usage: {
        Row: {
          created_at: string
          id: string
          reset_at: string
          updated_at: string
          usage_count: number
          usage_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reset_at: string
          updated_at?: string
          usage_count?: number
          usage_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reset_at?: string
          updated_at?: string
          usage_count?: number
          usage_type?: string
          user_id?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          category: string | null
          course_id: string | null
          created_at: string
          description: string | null
          duration: string | null
          embed_url: string
          id: string
          is_active: boolean | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          course_id?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          embed_url: string
          id?: string
          is_active?: boolean | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          course_id?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          embed_url?: string
          id?: string
          is_active?: boolean | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_promocode: { Args: { promo_code: string }; Returns: Json }
      check_device_abuse: {
        Args: { fingerprint: string; ip: string }
        Returns: {
          account_count: number
          is_suspicious: boolean
        }[]
      }
      check_usage_limit: {
        Args: { limit_type: string; target_user_id: string }
        Returns: boolean
      }
      generate_room_code: { Args: never; Returns: string }
      get_user_tier: {
        Args: { target_user_id: string }
        Returns: Database["public"]["Enums"]["subscription_tier"]
      }
      get_visible_user_badges: {
        Args: { target_user_id: string }
        Returns: {
          badge_category: string
          badge_description: string
          badge_icon: string
          badge_id: string
          badge_name: string
          earned_at: string
          id: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_usage: {
        Args: { limit_type: string; target_user_id: string }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      lookup_battle_session_by_code: {
        Args: { room_code_input: string }
        Returns: {
          category_id: string
          grade_level: string
          host_id: string
          id: string
          question_count: number
          room_code: string
          status: string
          theme_id: string
          time_per_question: number
        }[]
      }
      register_device_fingerprint: {
        Args: {
          fingerprint: string
          ip: string
          target_user_id: string
          ua: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "user" | "admin"
      subscription_tier: "free" | "premium" | "elite"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["user", "admin"],
      subscription_tier: ["free", "premium", "elite"],
    },
  },
} as const
