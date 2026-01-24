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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
