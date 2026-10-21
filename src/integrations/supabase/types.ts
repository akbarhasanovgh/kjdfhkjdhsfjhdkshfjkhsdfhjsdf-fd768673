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
      ai_conversations: {
        Row: {
          created_at: string
          feature: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feature: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          feature?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          model: string | null
          role: string
          tokens: number | null
          user_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          model?: string | null
          role: string
          tokens?: number | null
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          model?: string | null
          role?: string
          tokens?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_stories: {
        Row: {
          audio_url: string | null
          body: string
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          difficulty: string
          exam_type: string
          glosses: Json
          id: string
          is_published: boolean
          meme_gif_url: string | null
          published_at: string | null
          reading_time_seconds: number
          slug: string | null
          title: string
          updated_at: string
          vibe: string
          view_count: number
          word_count: number
        }
        Insert: {
          audio_url?: string | null
          body: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string
          exam_type: string
          glosses?: Json
          id?: string
          is_published?: boolean
          meme_gif_url?: string | null
          published_at?: string | null
          reading_time_seconds?: number
          slug?: string | null
          title: string
          updated_at?: string
          vibe?: string
          view_count?: number
          word_count?: number
        }
        Update: {
          audio_url?: string | null
          body?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string
          exam_type?: string
          glosses?: Json
          id?: string
          is_published?: boolean
          meme_gif_url?: string | null
          published_at?: string | null
          reading_time_seconds?: number
          slug?: string | null
          title?: string
          updated_at?: string
          vibe?: string
          view_count?: number
          word_count?: number
        }
        Relationships: []
      }
      ai_story_views: {
        Row: {
          completed: boolean
          created_at: string
          id: string
          scroll_pct: number
          story_id: string
          updated_at: string
          user_id: string
          words_learned: string[]
        }
        Insert: {
          completed?: boolean
          created_at?: string
          id?: string
          scroll_pct?: number
          story_id: string
          updated_at?: string
          user_id: string
          words_learned?: string[]
        }
        Update: {
          completed?: boolean
          created_at?: string
          id?: string
          scroll_pct?: number
          story_id?: string
          updated_at?: string
          user_id?: string
          words_learned?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "ai_story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "ai_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          blog_post_id: string | null
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          link_url: string | null
          message: string
          title: string
          updated_at: string
        }
        Insert: {
          blog_post_id?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          message: string
          title: string
          updated_at?: string
        }
        Update: {
          blog_post_id?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          message?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_blog_post_id_fkey"
            columns: ["blog_post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      avatar_options: {
        Row: {
          category: string
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          name: string
          object_position: string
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
          object_position?: string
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
          object_position?: string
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
      board_cloud_data: {
        Row: {
          board_id: string
          created_at: string
          data: Json
          id: string
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          board_id: string
          created_at?: string
          data?: Json
          id?: string
          title?: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          board_id?: string
          created_at?: string
          data?: Json
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      book_progress: {
        Row: {
          book_id: string
          completed: boolean
          created_at: string
          highlights: Json
          id: string
          last_page: number
          notes: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          book_id: string
          completed?: boolean
          created_at?: string
          highlights?: Json
          id?: string
          last_page?: number
          notes?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          completed?: boolean
          created_at?: string
          highlights?: Json
          id?: string
          last_page?: number
          notes?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_progress_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      books: {
        Row: {
          author: string | null
          category: string
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          difficulty: string
          file_size_bytes: number | null
          id: string
          is_published: boolean
          order_index: number
          page_count: number | null
          pdf_url: string
          published_at: string | null
          storage_path: string | null
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          author?: string | null
          category?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          difficulty?: string
          file_size_bytes?: number | null
          id?: string
          is_published?: boolean
          order_index?: number
          page_count?: number | null
          pdf_url: string
          published_at?: string | null
          storage_path?: string | null
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          author?: string | null
          category?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          difficulty?: string
          file_size_bytes?: number | null
          id?: string
          is_published?: boolean
          order_index?: number
          page_count?: number | null
          pdf_url?: string
          published_at?: string | null
          storage_path?: string | null
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      cb_cached_questions: {
        Row: {
          created_at: string
          difficulty: string | null
          domain_cd: string
          external_id: string
          fetched_at: string
          ibn: string | null
          id: string
          list_meta: Json | null
          payload: Json
          test: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          difficulty?: string | null
          domain_cd: string
          external_id: string
          fetched_at?: string
          ibn?: string | null
          id?: string
          list_meta?: Json | null
          payload: Json
          test: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          difficulty?: string | null
          domain_cd?: string
          external_id?: string
          fetched_at?: string
          ibn?: string | null
          id?: string
          list_meta?: Json | null
          payload?: Json
          test?: string
          updated_at?: string
        }
        Relationships: []
      }
      chess_chat_messages: {
        Row: {
          content: string
          created_at: string
          game_id: string
          id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          game_id: string
          id?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          game_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chess_chat_messages_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "chess_games"
            referencedColumns: ["id"]
          },
        ]
      }
      chess_games: {
        Row: {
          black_id: string | null
          black_name: string | null
          black_time_ms: number
          created_at: string
          draw_offer_by: string | null
          fen: string
          id: string
          increment_seconds: number
          initial_seconds: number
          is_public: boolean
          last_move_at: string
          moves: Json
          rematch_game_id: string | null
          rematch_offer_by: string | null
          result: string | null
          room_code: string | null
          status: string
          turn_started_at: string | null
          updated_at: string
          white_id: string | null
          white_name: string | null
          white_time_ms: number
        }
        Insert: {
          black_id?: string | null
          black_name?: string | null
          black_time_ms?: number
          created_at?: string
          draw_offer_by?: string | null
          fen?: string
          id?: string
          increment_seconds?: number
          initial_seconds?: number
          is_public?: boolean
          last_move_at?: string
          moves?: Json
          rematch_game_id?: string | null
          rematch_offer_by?: string | null
          result?: string | null
          room_code?: string | null
          status?: string
          turn_started_at?: string | null
          updated_at?: string
          white_id?: string | null
          white_name?: string | null
          white_time_ms?: number
        }
        Update: {
          black_id?: string | null
          black_name?: string | null
          black_time_ms?: number
          created_at?: string
          draw_offer_by?: string | null
          fen?: string
          id?: string
          increment_seconds?: number
          initial_seconds?: number
          is_public?: boolean
          last_move_at?: string
          moves?: Json
          rematch_game_id?: string | null
          rematch_offer_by?: string | null
          result?: string | null
          room_code?: string | null
          status?: string
          turn_started_at?: string | null
          updated_at?: string
          white_id?: string | null
          white_name?: string | null
          white_time_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "chess_games_rematch_game_id_fkey"
            columns: ["rematch_game_id"]
            isOneToOne: false
            referencedRelation: "chess_games"
            referencedColumns: ["id"]
          },
        ]
      }
      cinema_clips: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration: string | null
          id: string
          is_published: boolean
          level: string | null
          subtitle_text: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          youtube_video_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_published?: boolean
          level?: string | null
          subtitle_text?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          youtube_video_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_published?: boolean
          level?: string | null
          subtitle_text?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          youtube_video_id?: string
        }
        Relationships: []
      }
      cinema_videos: {
        Row: {
          cinema_id: string
          created_at: string
          description: string | null
          duration: string | null
          id: string
          order_index: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          youtube_video_id: string
        }
        Insert: {
          cinema_id: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          youtube_video_id: string
        }
        Update: {
          cinema_id?: string
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cinema_videos_cinema_id_fkey"
            columns: ["cinema_id"]
            isOneToOne: false
            referencedRelation: "cinema_clips"
            referencedColumns: ["id"]
          },
        ]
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
      custom_icons: {
        Row: {
          created_at: string
          icon_key: string
          id: string
          image_url: string
          label: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          icon_key: string
          id?: string
          image_url: string
          label: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon_key?: string
          id?: string
          image_url?: string
          label?: string
          updated_at?: string
        }
        Relationships: []
      }
      custom_test_questions: {
        Row: {
          correct_answer: number
          created_at: string
          explanation: string | null
          id: string
          options: Json
          order_index: number | null
          question: string
          question_image_url: string | null
          test_id: string
        }
        Insert: {
          correct_answer?: number
          created_at?: string
          explanation?: string | null
          id?: string
          options?: Json
          order_index?: number | null
          question: string
          question_image_url?: string | null
          test_id: string
        }
        Update: {
          correct_answer?: number
          created_at?: string
          explanation?: string | null
          id?: string
          options?: Json
          order_index?: number | null
          question?: string
          question_image_url?: string | null
          test_id?: string
        }
        Relationships: [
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
      daily_quotes: {
        Row: {
          author: string
          content: string
          created_at: string
          id: string
          quote_date: string
          source: string
        }
        Insert: {
          author: string
          content: string
          created_at?: string
          id?: string
          quote_date: string
          source?: string
        }
        Update: {
          author?: string
          content?: string
          created_at?: string
          id?: string
          quote_date?: string
          source?: string
        }
        Relationships: []
      }
      dictionary_cache: {
        Row: {
          audio_url: string | null
          created_at: string
          definition: string | null
          example: string | null
          hits: number
          id: string
          part_of_speech: string | null
          pronunciation: string | null
          updated_at: string
          uzbek_translation: string | null
          word: string
        }
        Insert: {
          audio_url?: string | null
          created_at?: string
          definition?: string | null
          example?: string | null
          hits?: number
          id?: string
          part_of_speech?: string | null
          pronunciation?: string | null
          updated_at?: string
          uzbek_translation?: string | null
          word: string
        }
        Update: {
          audio_url?: string | null
          created_at?: string
          definition?: string | null
          example?: string | null
          hits?: number
          id?: string
          part_of_speech?: string | null
          pronunciation?: string | null
          updated_at?: string
          uzbek_translation?: string | null
          word?: string
        }
        Relationships: []
      }
      doc_blocks: {
        Row: {
          content: string
          created_at: string
          data: Json | null
          doc_id: string
          id: string
          page: number
          position: number
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          data?: Json | null
          doc_id: string
          id?: string
          page?: number
          position?: number
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          data?: Json | null
          doc_id?: string
          id?: string
          page?: number
          position?: number
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doc_blocks_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "docs"
            referencedColumns: ["id"]
          },
        ]
      }
      doc_chat_messages: {
        Row: {
          content: string
          created_at: string
          doc_id: string
          id: string
          role: string
          snippet: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          doc_id: string
          id?: string
          role: string
          snippet?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          doc_id?: string
          id?: string
          role?: string
          snippet?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doc_chat_messages_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "docs"
            referencedColumns: ["id"]
          },
        ]
      }
      doc_notes: {
        Row: {
          block_id: string
          content: string | null
          created_at: string
          doc_id: string
          graph: Json | null
          id: string
          kind: string
          level: number
          snippet: string | null
          snippet_key: string | null
          user_id: string
        }
        Insert: {
          block_id: string
          content?: string | null
          created_at?: string
          doc_id: string
          graph?: Json | null
          id?: string
          kind: string
          level?: number
          snippet?: string | null
          snippet_key?: string | null
          user_id: string
        }
        Update: {
          block_id?: string
          content?: string | null
          created_at?: string
          doc_id?: string
          graph?: Json | null
          id?: string
          kind?: string
          level?: number
          snippet?: string | null
          snippet_key?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doc_notes_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "doc_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doc_notes_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "docs"
            referencedColumns: ["id"]
          },
        ]
      }
      docs: {
        Row: {
          created_at: string
          file_path: string | null
          id: string
          page_count: number
          quiz: Json | null
          source_type: string
          summary: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          file_path?: string | null
          id?: string
          page_count?: number
          quiz?: Json | null
          source_type?: string
          summary?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          file_path?: string | null
          id?: string
          page_count?: number
          quiz?: Json | null
          source_type?: string
          summary?: string | null
          title?: string
          updated_at?: string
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
      http_response_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          namespace: string
          payload: Json
        }
        Insert: {
          cache_key: string
          created_at?: string
          expires_at: string
          namespace: string
          payload: Json
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          namespace?: string
          payload?: Json
        }
        Relationships: []
      }
      ielts_listening_questions: {
        Row: {
          correct_answer: string
          created_at: string
          explanation: string | null
          group_instruction: string | null
          id: string
          options: Json | null
          question_number: number
          question_text: string
          question_type: string
          section_id: string
        }
        Insert: {
          correct_answer: string
          created_at?: string
          explanation?: string | null
          group_instruction?: string | null
          id?: string
          options?: Json | null
          question_number: number
          question_text: string
          question_type: string
          section_id: string
        }
        Update: {
          correct_answer?: string
          created_at?: string
          explanation?: string | null
          group_instruction?: string | null
          id?: string
          options?: Json | null
          question_number?: number
          question_text?: string
          question_type?: string
          section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ielts_listening_questions_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "ielts_listening_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      ielts_listening_sections: {
        Row: {
          audio_url: string | null
          context_description: string | null
          created_at: string
          duration_seconds: number | null
          id: string
          section_number: number
          speaker_count: number | null
          test_id: string
          title: string
          transcript: string
        }
        Insert: {
          audio_url?: string | null
          context_description?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          section_number: number
          speaker_count?: number | null
          test_id: string
          title: string
          transcript: string
        }
        Update: {
          audio_url?: string | null
          context_description?: string | null
          created_at?: string
          duration_seconds?: number | null
          id?: string
          section_number?: number
          speaker_count?: number | null
          test_id?: string
          title?: string
          transcript?: string
        }
        Relationships: [
          {
            foreignKeyName: "ielts_listening_sections_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "ielts_practice_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      ielts_practice_tests: {
        Row: {
          created_at: string
          description: string | null
          difficulty_level: string | null
          id: string
          status: string
          target_band: number | null
          test_number: number
          test_type: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          difficulty_level?: string | null
          id?: string
          status?: string
          target_band?: number | null
          test_number: number
          test_type?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          difficulty_level?: string | null
          id?: string
          status?: string
          target_band?: number | null
          test_number?: number
          test_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ielts_reading_passages: {
        Row: {
          created_at: string
          id: string
          passage_number: number
          passage_text: string
          source_description: string | null
          test_id: string
          title: string
          topic_category: string | null
          word_count: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          passage_number: number
          passage_text: string
          source_description?: string | null
          test_id: string
          title: string
          topic_category?: string | null
          word_count?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          passage_number?: number
          passage_text?: string
          source_description?: string | null
          test_id?: string
          title?: string
          topic_category?: string | null
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ielts_reading_passages_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "ielts_practice_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      ielts_reading_questions: {
        Row: {
          correct_answer: string
          created_at: string
          explanation: string | null
          group_instruction: string | null
          id: string
          options: Json | null
          passage_id: string
          question_number: number
          question_text: string
          question_type: string
        }
        Insert: {
          correct_answer: string
          created_at?: string
          explanation?: string | null
          group_instruction?: string | null
          id?: string
          options?: Json | null
          passage_id: string
          question_number: number
          question_text: string
          question_type: string
        }
        Update: {
          correct_answer?: string
          created_at?: string
          explanation?: string | null
          group_instruction?: string | null
          id?: string
          options?: Json | null
          passage_id?: string
          question_number?: number
          question_text?: string
          question_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ielts_reading_questions_passage_id_fkey"
            columns: ["passage_id"]
            isOneToOne: false
            referencedRelation: "ielts_reading_passages"
            referencedColumns: ["id"]
          },
        ]
      }
      ielts_speaking_parts: {
        Row: {
          created_at: string
          cue_card: string | null
          follow_up_questions: Json | null
          id: string
          part_number: number
          preparation_time_seconds: number | null
          questions: Json
          test_id: string
          time_limit_minutes: number | null
          topic: string
        }
        Insert: {
          created_at?: string
          cue_card?: string | null
          follow_up_questions?: Json | null
          id?: string
          part_number: number
          preparation_time_seconds?: number | null
          questions: Json
          test_id: string
          time_limit_minutes?: number | null
          topic: string
        }
        Update: {
          created_at?: string
          cue_card?: string | null
          follow_up_questions?: Json | null
          id?: string
          part_number?: number
          preparation_time_seconds?: number | null
          questions?: Json
          test_id?: string
          time_limit_minutes?: number | null
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "ielts_speaking_parts_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "ielts_practice_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      ielts_test_attempts: {
        Row: {
          answers: Json | null
          completed_at: string | null
          created_at: string
          feedback: Json | null
          id: string
          listening_score: number | null
          overall_score: number | null
          reading_score: number | null
          section: string
          speaking_score: number | null
          started_at: string
          status: string
          test_id: string
          time_taken_seconds: number | null
          user_id: string
          writing_score: number | null
        }
        Insert: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string
          feedback?: Json | null
          id?: string
          listening_score?: number | null
          overall_score?: number | null
          reading_score?: number | null
          section: string
          speaking_score?: number | null
          started_at?: string
          status?: string
          test_id: string
          time_taken_seconds?: number | null
          user_id: string
          writing_score?: number | null
        }
        Update: {
          answers?: Json | null
          completed_at?: string | null
          created_at?: string
          feedback?: Json | null
          id?: string
          listening_score?: number | null
          overall_score?: number | null
          reading_score?: number | null
          section?: string
          speaking_score?: number | null
          started_at?: string
          status?: string
          test_id?: string
          time_taken_seconds?: number | null
          user_id?: string
          writing_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ielts_test_attempts_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "ielts_practice_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      ielts_writing_tasks: {
        Row: {
          created_at: string
          id: string
          image_data: Json | null
          image_description: string | null
          prompt: string
          sample_answer: string | null
          sample_band_score: number | null
          scoring_criteria: Json | null
          task_number: number
          task_type: string
          test_id: string
          time_limit_minutes: number | null
          word_limit: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          image_data?: Json | null
          image_description?: string | null
          prompt: string
          sample_answer?: string | null
          sample_band_score?: number | null
          scoring_criteria?: Json | null
          task_number: number
          task_type: string
          test_id: string
          time_limit_minutes?: number | null
          word_limit?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          image_data?: Json | null
          image_description?: string | null
          prompt?: string
          sample_answer?: string | null
          sample_band_score?: number | null
          scoring_criteria?: Json | null
          task_number?: number
          task_type?: string
          test_id?: string
          time_limit_minutes?: number | null
          word_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ielts_writing_tasks_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "ielts_practice_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_video: {
        Row: {
          created_at: string
          hls_url: string | null
          id: string
          is_active: boolean
          max_width_px: number
          poster_url: string | null
          updated_at: string
          video_url: string
        }
        Insert: {
          created_at?: string
          hls_url?: string | null
          id?: string
          is_active?: boolean
          max_width_px?: number
          poster_url?: string | null
          updated_at?: string
          video_url: string
        }
        Update: {
          created_at?: string
          hls_url?: string | null
          id?: string
          is_active?: boolean
          max_width_px?: number
          poster_url?: string | null
          updated_at?: string
          video_url?: string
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
      memes: {
        Row: {
          caption: string
          created_at: string
          created_by: string | null
          explanation: string | null
          glosses: Json
          id: string
          image_url: string | null
          is_published: boolean
          level: string
          published_at: string | null
          source: string
          theme: string
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          caption: string
          created_at?: string
          created_by?: string | null
          explanation?: string | null
          glosses?: Json
          id?: string
          image_url?: string | null
          is_published?: boolean
          level?: string
          published_at?: string | null
          source?: string
          theme?: string
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          caption?: string
          created_at?: string
          created_by?: string | null
          explanation?: string | null
          glosses?: Json
          id?: string
          image_url?: string | null
          is_published?: boolean
          level?: string
          published_at?: string | null
          source?: string
          theme?: string
          title?: string
          updated_at?: string
          view_count?: number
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
      originals: {
        Row: {
          category: string | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          order_index: number
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          order_index?: number
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          order_index?: number
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      originals_courses: {
        Row: {
          course_id: string
          created_at: string
          id: string
          order_index: number
          original_id: string
          unit_label: string | null
          unit_title: string | null
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          order_index?: number
          original_id: string
          unit_label?: string | null
          unit_title?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          order_index?: number
          original_id?: string
          unit_label?: string | null
          unit_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "originals_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "learning_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "originals_courses_original_id_fkey"
            columns: ["original_id"]
            isOneToOne: false
            referencedRelation: "originals"
            referencedColumns: ["id"]
          },
        ]
      }
      page_previews: {
        Row: {
          created_at: string
          description: string | null
          hls_url: string | null
          id: string
          is_active: boolean
          max_width_px: number
          page_key: string
          poster_url: string | null
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          hls_url?: string | null
          id?: string
          is_active?: boolean
          max_width_px?: number
          page_key: string
          poster_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          hls_url?: string | null
          id?: string
          is_active?: boolean
          max_width_px?: number
          page_key?: string
          poster_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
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
          podcast_id: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          youtube_video_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          podcast_id: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          youtube_video_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          order_index?: number
          podcast_id?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "podcast_episodes_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
        ]
      }
      podcasts: {
        Row: {
          audio_url: string | null
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration: string | null
          id: string
          is_published: boolean
          language: string | null
          subtitle_text: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          audio_url?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_published?: boolean
          language?: string | null
          subtitle_text?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          audio_url?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_published?: boolean
          language?: string | null
          subtitle_text?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      portfolio_achievements: {
        Row: {
          certificate_url: string | null
          created_at: string
          date_received: string | null
          description: string | null
          id: string
          order_index: number
          organization: string | null
          portfolio_id: string
          title: string
        }
        Insert: {
          certificate_url?: string | null
          created_at?: string
          date_received?: string | null
          description?: string | null
          id?: string
          order_index?: number
          organization?: string | null
          portfolio_id: string
          title: string
        }
        Update: {
          certificate_url?: string | null
          created_at?: string
          date_received?: string | null
          description?: string | null
          id?: string
          order_index?: number
          organization?: string | null
          portfolio_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_achievements_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_education: {
        Row: {
          achievements: string | null
          created_at: string
          degree: string | null
          end_year: number | null
          field: string | null
          gpa: string | null
          id: string
          is_current: boolean | null
          order_index: number
          portfolio_id: string
          school_name: string
          start_year: number | null
        }
        Insert: {
          achievements?: string | null
          created_at?: string
          degree?: string | null
          end_year?: number | null
          field?: string | null
          gpa?: string | null
          id?: string
          is_current?: boolean | null
          order_index?: number
          portfolio_id: string
          school_name: string
          start_year?: number | null
        }
        Update: {
          achievements?: string | null
          created_at?: string
          degree?: string | null
          end_year?: number | null
          field?: string | null
          gpa?: string | null
          id?: string
          is_current?: boolean | null
          order_index?: number
          portfolio_id?: string
          school_name?: string
          start_year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_education_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_projects: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          github_url: string | null
          id: string
          image_url: string | null
          impact_metrics: string | null
          is_ongoing: boolean | null
          order_index: number
          portfolio_id: string
          project_url: string | null
          role: string | null
          start_date: string | null
          tags: string[] | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          github_url?: string | null
          id?: string
          image_url?: string | null
          impact_metrics?: string | null
          is_ongoing?: boolean | null
          order_index?: number
          portfolio_id: string
          project_url?: string | null
          role?: string | null
          start_date?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          github_url?: string | null
          id?: string
          image_url?: string | null
          impact_metrics?: string | null
          is_ongoing?: boolean | null
          order_index?: number
          portfolio_id?: string
          project_url?: string | null
          role?: string | null
          start_date?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_projects_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_skills: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string
          order_index: number
          portfolio_id: string
          proficiency: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          name: string
          order_index?: number
          portfolio_id: string
          proficiency?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string
          order_index?: number
          portfolio_id?: string
          proficiency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_skills_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolios: {
        Row: {
          avatar_url: string | null
          bio: string | null
          cover_image_url: string | null
          created_at: string
          display_name: string
          email_public: string | null
          github_url: string | null
          graduation_year: number | null
          headline: string | null
          id: string
          ielts_score: number | null
          intended_major: string | null
          is_published: boolean
          linkedin_url: string | null
          location: string | null
          sat_score: number | null
          target_universities: string[] | null
          telegram_url: string | null
          theme_color: string | null
          toefl_score: number | null
          updated_at: string
          user_id: string
          username: string
          website_url: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          cover_image_url?: string | null
          created_at?: string
          display_name?: string
          email_public?: string | null
          github_url?: string | null
          graduation_year?: number | null
          headline?: string | null
          id?: string
          ielts_score?: number | null
          intended_major?: string | null
          is_published?: boolean
          linkedin_url?: string | null
          location?: string | null
          sat_score?: number | null
          target_universities?: string[] | null
          telegram_url?: string | null
          theme_color?: string | null
          toefl_score?: number | null
          updated_at?: string
          user_id: string
          username: string
          website_url?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          cover_image_url?: string | null
          created_at?: string
          display_name?: string
          email_public?: string | null
          github_url?: string | null
          graduation_year?: number | null
          headline?: string | null
          id?: string
          ielts_score?: number | null
          intended_major?: string | null
          is_published?: boolean
          linkedin_url?: string | null
          location?: string | null
          sat_score?: number | null
          target_universities?: string[] | null
          telegram_url?: string | null
          theme_color?: string | null
          toefl_score?: number | null
          updated_at?: string
          user_id?: string
          username?: string
          website_url?: string | null
        }
        Relationships: []
      }
      prep_categories: {
        Row: {
          created_at: string
          description: string | null
          exam_type: string
          icon: string | null
          id: string
          is_active: boolean
          name: string
          order_index: number
          parent_id: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          exam_type: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          order_index?: number
          parent_id?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          exam_type?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          order_index?: number
          parent_id?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prep_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "prep_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      prep_lessons: {
        Row: {
          category_id: string
          content_text: string | null
          content_type: string
          created_at: string
          difficulty: string | null
          duration_minutes: number | null
          id: string
          is_active: boolean
          is_free: boolean
          order_index: number
          title: string
          updated_at: string
          video_id: string | null
          video_url: string | null
        }
        Insert: {
          category_id: string
          content_text?: string | null
          content_type?: string
          created_at?: string
          difficulty?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          is_free?: boolean
          order_index?: number
          title: string
          updated_at?: string
          video_id?: string | null
          video_url?: string | null
        }
        Update: {
          category_id?: string
          content_text?: string | null
          content_type?: string
          created_at?: string
          difficulty?: string | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          is_free?: boolean
          order_index?: number
          title?: string
          updated_at?: string
          video_id?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prep_lessons_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "prep_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      prep_user_progress: {
        Row: {
          created_at: string
          id: string
          is_completed: boolean
          last_accessed_at: string | null
          lesson_id: string
          score: number | null
          time_spent_seconds: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_completed?: boolean
          last_accessed_at?: string | null
          lesson_id: string
          score?: number | null
          time_spent_seconds?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_completed?: boolean
          last_accessed_at?: string | null
          lesson_id?: string
          score?: number | null
          time_spent_seconds?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prep_user_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "prep_lessons"
            referencedColumns: ["id"]
          },
        ]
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
          goal_university_ids: string[]
          grade: string | null
          has_tests: boolean | null
          id: string
          ielts_score: number | null
          onboarding_completed: boolean | null
          referral_code: string | null
          sat_score: number | null
          target_countries: string[] | null
          tarmoq_consent_at: string | null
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
          goal_university_ids?: string[]
          grade?: string | null
          has_tests?: boolean | null
          id?: string
          ielts_score?: number | null
          onboarding_completed?: boolean | null
          referral_code?: string | null
          sat_score?: number | null
          target_countries?: string[] | null
          tarmoq_consent_at?: string | null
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
          goal_university_ids?: string[]
          grade?: string | null
          has_tests?: boolean | null
          id?: string
          ielts_score?: number | null
          onboarding_completed?: boolean | null
          referral_code?: string | null
          sat_score?: number | null
          target_countries?: string[] | null
          tarmoq_consent_at?: string | null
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
      promocode_attempts: {
        Row: {
          attempted_code: string
          created_at: string
          id: string
          success: boolean
          user_id: string
        }
        Insert: {
          attempted_code: string
          created_at?: string
          id?: string
          success?: boolean
          user_id: string
        }
        Update: {
          attempted_code?: string
          created_at?: string
          id?: string
          success?: boolean
          user_id?: string
        }
        Relationships: []
      }
      promocodes: {
        Row: {
          code: string
          created_at: string
          current_activations: number | null
          discount_percent: number | null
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
          discount_percent?: number | null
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
          discount_percent?: number | null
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
      question_reports: {
        Row: {
          admin_notes: string | null
          created_at: string
          domain: string | null
          exam_type: string
          id: string
          question_id: string
          question_snapshot: Json
          reason: string | null
          rendered_html: string | null
          resolved_at: string | null
          resolved_by: string | null
          screenshot_path: string | null
          skill: string | null
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          domain?: string | null
          exam_type?: string
          id?: string
          question_id: string
          question_snapshot?: Json
          reason?: string | null
          rendered_html?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_path?: string | null
          skill?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          domain?: string | null
          exam_type?: string
          id?: string
          question_id?: string
          question_snapshot?: Json
          reason?: string | null
          rendered_html?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_path?: string | null
          skill?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recommendation_reports: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          intake: Json
          model: string | null
          report: Json | null
          stage_log: Json | null
          started_at: string
          status: string
          summary: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          intake?: Json
          model?: string | null
          report?: Json | null
          stage_log?: Json | null
          started_at?: string
          status?: string
          summary?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          intake?: Json
          model?: string | null
          report?: Json | null
          stage_log?: Json | null
          started_at?: string
          status?: string
          summary?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reels: {
        Row: {
          captions: Json
          created_at: string
          created_by: string | null
          description: string | null
          duration_seconds: number | null
          id: string
          is_published: boolean
          language: string
          level: string
          source_url: string | null
          theme: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          view_count: number
          youtube_video_id: string
        }
        Insert: {
          captions?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string
          is_published?: boolean
          language?: string
          level?: string
          source_url?: string | null
          theme?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          view_count?: number
          youtube_video_id: string
        }
        Update: {
          captions?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string
          is_published?: boolean
          language?: string
          level?: string
          source_url?: string | null
          theme?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          view_count?: number
          youtube_video_id?: string
        }
        Relationships: []
      }
      referral_credits: {
        Row: {
          capability: string
          created_at: string
          credits_remaining: number
          expires_at: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          capability: string
          created_at?: string
          credits_remaining?: number
          expires_at?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          capability?: string
          created_at?: string
          credits_remaining?: number
          expires_at?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          referred_user_id: string
          referrer_id: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          referred_user_id: string
          referrer_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          referred_user_id?: string
          referrer_id?: string
          status?: string
        }
        Relationships: []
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
      sat_battle_answers: {
        Row: {
          answered_at: string
          battle_id: string
          id: string
          is_correct: boolean
          question_index: number
          selected_index: number | null
          user_id: string
        }
        Insert: {
          answered_at?: string
          battle_id: string
          id?: string
          is_correct?: boolean
          question_index: number
          selected_index?: number | null
          user_id: string
        }
        Update: {
          answered_at?: string
          battle_id?: string
          id?: string
          is_correct?: boolean
          question_index?: number
          selected_index?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sat_battle_answers_battle_id_fkey"
            columns: ["battle_id"]
            isOneToOne: false
            referencedRelation: "sat_battles"
            referencedColumns: ["id"]
          },
        ]
      }
      sat_battles: {
        Row: {
          created_at: string
          domain: string | null
          finished_at: string | null
          host_id: string
          host_name: string | null
          id: string
          is_public: boolean
          num_questions: number
          opponent_id: string | null
          opponent_name: string | null
          question_ids: Json
          result: string | null
          room_code: string
          section: string
          started_at: string | null
          status: string
          time_limit_seconds: number
          updated_at: string
          winner_id: string | null
        }
        Insert: {
          created_at?: string
          domain?: string | null
          finished_at?: string | null
          host_id: string
          host_name?: string | null
          id?: string
          is_public?: boolean
          num_questions?: number
          opponent_id?: string | null
          opponent_name?: string | null
          question_ids?: Json
          result?: string | null
          room_code: string
          section: string
          started_at?: string | null
          status?: string
          time_limit_seconds?: number
          updated_at?: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string
          domain?: string | null
          finished_at?: string | null
          host_id?: string
          host_name?: string | null
          id?: string
          is_public?: boolean
          num_questions?: number
          opponent_id?: string | null
          opponent_name?: string | null
          question_ids?: Json
          result?: string | null
          room_code?: string
          section?: string
          started_at?: string | null
          status?: string
          time_limit_seconds?: number
          updated_at?: string
          winner_id?: string | null
        }
        Relationships: []
      }
      sat_question_attempts: {
        Row: {
          attempts_count: number
          correct_answer: number
          created_at: string
          domain: string | null
          exam_type: string
          id: string
          is_correct: boolean
          is_marked: boolean
          question_id: string
          selected_answer: number
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts_count?: number
          correct_answer: number
          created_at?: string
          domain?: string | null
          exam_type: string
          id?: string
          is_correct: boolean
          is_marked?: boolean
          question_id: string
          selected_answer: number
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts_count?: number
          correct_answer?: number
          created_at?: string
          domain?: string | null
          exam_type?: string
          id?: string
          is_correct?: boolean
          is_marked?: boolean
          question_id?: string
          selected_answer?: number
          updated_at?: string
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
          logo_url: string | null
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
          logo_url?: string | null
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
          logo_url?: string | null
          majors?: string[] | null
          name?: string
          provider?: string
        }
        Relationships: []
      }
      study_drawings: {
        Row: {
          data: Json
          item_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          item_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          item_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tarmoq_profiles: {
        Row: {
          admin_notes: string | null
          avatar_url: string | null
          created_at: string
          display_name: string
          experience: string | null
          goals: string | null
          grade: string | null
          id: string
          interests: string[]
          skills: string[]
          status: Database["public"]["Enums"]["tarmoq_status"]
          telegram_username: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_notes?: string | null
          avatar_url?: string | null
          created_at?: string
          display_name: string
          experience?: string | null
          goals?: string | null
          grade?: string | null
          id?: string
          interests?: string[]
          skills?: string[]
          status?: Database["public"]["Enums"]["tarmoq_status"]
          telegram_username: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          experience?: string | null
          goals?: string | null
          grade?: string | null
          id?: string
          interests?: string[]
          skills?: string[]
          status?: Database["public"]["Enums"]["tarmoq_status"]
          telegram_username?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tarmoq_projects: {
        Row: {
          admin_notes: string | null
          category: string | null
          contact_telegram: string
          cover_emoji: string | null
          created_at: string
          description: string
          id: string
          needed_roles: string[]
          status: Database["public"]["Enums"]["tarmoq_status"]
          submitter_user_id: string
          title: string
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          category?: string | null
          contact_telegram: string
          cover_emoji?: string | null
          created_at?: string
          description: string
          id?: string
          needed_roles?: string[]
          status?: Database["public"]["Enums"]["tarmoq_status"]
          submitter_user_id: string
          title: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          category?: string | null
          contact_telegram?: string
          cover_emoji?: string | null
          created_at?: string
          description?: string
          id?: string
          needed_roles?: string[]
          status?: Database["public"]["Enums"]["tarmoq_status"]
          submitter_user_id?: string
          title?: string
          updated_at?: string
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
          recurrence: string
          series_id: string | null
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
          recurrence?: string
          series_id?: string | null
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
          recurrence?: string
          series_id?: string | null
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
      user_deadlines: {
        Row: {
          created_at: string
          deadline_date: string
          expected_result: string | null
          expected_score: string | null
          id: string
          kind: string
          note: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deadline_date: string
          expected_result?: string | null
          expected_score?: string | null
          id?: string
          kind?: string
          note?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deadline_date?: string
          expected_result?: string | null
          expected_score?: string | null
          id?: string
          kind?: string
          note?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_feedback: {
        Row: {
          admin_note: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          user_email: string | null
          user_id: string
          user_name: string | null
        }
        Insert: {
          admin_note?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          user_email?: string | null
          user_id: string
          user_name?: string | null
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          user_email?: string | null
          user_id?: string
          user_name?: string | null
        }
        Relationships: []
      }
      user_kv: {
        Row: {
          key: string
          updated_at: string
          user_id: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          user_id: string
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          user_id?: string
          value?: Json
        }
        Relationships: []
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
      user_vocab_folder_words: {
        Row: {
          created_at: string
          folder_id: string
          id: string
          user_id: string
          user_vocab_word_id: string
        }
        Insert: {
          created_at?: string
          folder_id: string
          id?: string
          user_id: string
          user_vocab_word_id: string
        }
        Update: {
          created_at?: string
          folder_id?: string
          id?: string
          user_id?: string
          user_vocab_word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_vocab_folder_words_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "vocab_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_vocab_folder_words_user_vocab_word_id_fkey"
            columns: ["user_vocab_word_id"]
            isOneToOne: false
            referencedRelation: "user_vocab_words"
            referencedColumns: ["id"]
          },
        ]
      }
      user_vocab_progress: {
        Row: {
          created_at: string
          ease_factor: number
          id: string
          interval_days: number
          last_reviewed_at: string | null
          next_review_at: string
          repetitions: number
          times_correct: number
          times_reviewed: number
          updated_at: string
          user_id: string
          user_vocab_word_id: string | null
          vocab_word_id: string | null
        }
        Insert: {
          created_at?: string
          ease_factor?: number
          id?: string
          interval_days?: number
          last_reviewed_at?: string | null
          next_review_at?: string
          repetitions?: number
          times_correct?: number
          times_reviewed?: number
          updated_at?: string
          user_id: string
          user_vocab_word_id?: string | null
          vocab_word_id?: string | null
        }
        Update: {
          created_at?: string
          ease_factor?: number
          id?: string
          interval_days?: number
          last_reviewed_at?: string | null
          next_review_at?: string
          repetitions?: number
          times_correct?: number
          times_reviewed?: number
          updated_at?: string
          user_id?: string
          user_vocab_word_id?: string | null
          vocab_word_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_vocab_progress_user_vocab_word_id_fkey"
            columns: ["user_vocab_word_id"]
            isOneToOne: false
            referencedRelation: "user_vocab_words"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_vocab_progress_vocab_word_id_fkey"
            columns: ["vocab_word_id"]
            isOneToOne: false
            referencedRelation: "vocab_words"
            referencedColumns: ["id"]
          },
        ]
      }
      user_vocab_words: {
        Row: {
          audio_url: string | null
          created_at: string
          definition: string | null
          difficulty: string | null
          exam_type: string | null
          example_sentence: string | null
          id: string
          is_learned: boolean
          part_of_speech: string | null
          pronunciation: string | null
          source: string
          source_context: string | null
          updated_at: string
          user_id: string
          uzbek_translation: string | null
          vocab_word_id: string | null
          word: string
        }
        Insert: {
          audio_url?: string | null
          created_at?: string
          definition?: string | null
          difficulty?: string | null
          exam_type?: string | null
          example_sentence?: string | null
          id?: string
          is_learned?: boolean
          part_of_speech?: string | null
          pronunciation?: string | null
          source?: string
          source_context?: string | null
          updated_at?: string
          user_id: string
          uzbek_translation?: string | null
          vocab_word_id?: string | null
          word: string
        }
        Update: {
          audio_url?: string | null
          created_at?: string
          definition?: string | null
          difficulty?: string | null
          exam_type?: string | null
          example_sentence?: string | null
          id?: string
          is_learned?: boolean
          part_of_speech?: string | null
          pronunciation?: string | null
          source?: string
          source_context?: string | null
          updated_at?: string
          user_id?: string
          uzbek_translation?: string | null
          vocab_word_id?: string | null
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_vocab_words_vocab_word_id_fkey"
            columns: ["vocab_word_id"]
            isOneToOne: false
            referencedRelation: "vocab_words"
            referencedColumns: ["id"]
          },
        ]
      }
      video_notes: {
        Row: {
          content: string
          item_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          item_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          item_id?: string
          updated_at?: string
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
      vocab_folders: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          order_index: number
          updated_at: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          order_index?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          order_index?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vocab_sets: {
        Row: {
          category: string
          created_at: string
          description: string | null
          exam_type: string
          id: string
          is_active: boolean
          name: string
          order_index: number
          updated_at: string
          word_count: number
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          exam_type?: string
          id?: string
          is_active?: boolean
          name: string
          order_index?: number
          updated_at?: string
          word_count?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          exam_type?: string
          id?: string
          is_active?: boolean
          name?: string
          order_index?: number
          updated_at?: string
          word_count?: number
        }
        Relationships: []
      }
      vocab_words: {
        Row: {
          created_at: string
          definition: string
          difficulty: string
          example_sentence: string | null
          id: string
          order_index: number
          part_of_speech: string | null
          pronunciation: string | null
          set_id: string
          uzbek_translation: string | null
          word: string
        }
        Insert: {
          created_at?: string
          definition: string
          difficulty?: string
          example_sentence?: string | null
          id?: string
          order_index?: number
          part_of_speech?: string | null
          pronunciation?: string | null
          set_id: string
          uzbek_translation?: string | null
          word: string
        }
        Update: {
          created_at?: string
          definition?: string
          difficulty?: string
          example_sentence?: string | null
          id?: string
          order_index?: number
          part_of_speech?: string | null
          pronunciation?: string | null
          set_id?: string
          uzbek_translation?: string | null
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "vocab_words_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "vocab_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      vocabulary_image_locks: {
        Row: {
          definition_fingerprint: string
          locked_at: string
          word: string
        }
        Insert: {
          definition_fingerprint: string
          locked_at?: string
          word: string
        }
        Update: {
          definition_fingerprint?: string
          locked_at?: string
          word?: string
        }
        Relationships: []
      }
      vocabulary_images: {
        Row: {
          attempts: number
          created_at: string
          definition_fingerprint: string
          id: string
          image_url: string | null
          source: string
          updated_at: string
          word: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          definition_fingerprint?: string
          id?: string
          image_url?: string | null
          source?: string
          updated_at?: string
          word: string
        }
        Update: {
          attempts?: number
          created_at?: string
          definition_fingerprint?: string
          id?: string
          image_url?: string | null
          source?: string
          updated_at?: string
          word?: string
        }
        Relationships: []
      }
      wiki_articles: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          hashtags: string[]
          id: string
          image_url: string | null
          is_published: boolean
          language: string
          source_url: string | null
          summary: string | null
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          hashtags?: string[]
          id?: string
          image_url?: string | null
          is_published?: boolean
          language?: string
          source_url?: string | null
          summary?: string | null
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          hashtags?: string[]
          id?: string
          image_url?: string | null
          is_published?: boolean
          language?: string
          source_url?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_promocode: { Args: { promo_code: string }; Returns: Json }
      award_badge: {
        Args: { _badge_id: string; _user_id: string }
        Returns: boolean
      }
      check_usage_limit: {
        Args: { limit_type: string; target_user_id: string }
        Returns: boolean
      }
      cleanup_audit_data: { Args: never; Returns: Json }
      cleanup_old_board_documents: { Args: never; Returns: number }
      cleanup_stale_chess_games: { Args: never; Returns: number }
      cleanup_stale_sat_battles: { Args: never; Returns: number }
      get_all_usage: {
        Args: { target_user_id: string }
        Returns: {
          bonus: number
          capability: string
          max_limit: number
          reset_at: string
          used: number
        }[]
      }
      get_my_monthly_feedback_count: { Args: never; Returns: number }
      get_productivity_limits: {
        Args: { target_user_id: string }
        Returns: {
          max_habits: number
          max_tasks_per_day: number
        }[]
      }
      get_referral_count: { Args: { target_user_id: string }; Returns: number }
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
      http_cache_get: { Args: { p_key: string }; Returns: Json }
      import_ai_stories: { Args: { stories: Json }; Returns: Json }
      increment_meme_view: {
        Args: { target_meme_id: string }
        Returns: undefined
      }
      increment_reel_view: {
        Args: { target_reel_id: string }
        Returns: undefined
      }
      increment_story_view: {
        Args: { target_story_id: string }
        Returns: undefined
      }
      increment_usage: {
        Args: { limit_type: string; target_user_id: string }
        Returns: boolean
      }
      increment_wiki_article_view: {
        Args: { target_article_id: string }
        Returns: undefined
      }
      is_admin: { Args: never; Returns: boolean }
      is_allowed_email_domain: {
        Args: { email_input: string }
        Returns: boolean
      }
      process_referral: {
        Args: { new_user_id: string; referral_code_input: string }
        Returns: Json
      }
      sync_hydrate_delta: {
        Args: { since_ts: string }
        Returns: {
          item_key: string
          payload: Json
          source: string
          updated_at: string
        }[]
      }
      sync_upsert_drawing: {
        Args: { p_base_updated_at: string; p_data: Json; p_item_id: string }
        Returns: {
          conflict: boolean
          data: Json
          updated_at: string
        }[]
      }
      sync_upsert_note: {
        Args: {
          p_base_updated_at: string
          p_content: string
          p_item_id: string
        }
        Returns: {
          conflict: boolean
          content: string
          updated_at: string
        }[]
      }
      unaccent_safe: { Args: { s: string }; Returns: string }
    }
    Enums: {
      app_role: "user" | "admin"
      subscription_tier: "free" | "premium" | "elite"
      tarmoq_status: "pending" | "approved" | "rejected"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      tarmoq_status: ["pending", "approved", "rejected"],
    },
  },
} as const
