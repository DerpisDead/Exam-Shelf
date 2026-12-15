
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "answers": {
                  Row: {
                    "appeal_feedback": string | null,"appeal_reason": string | null,"appeal_status": string | null,"attempt_id": string,"feedback": string | null,"owner_id": string,"points_awarded": number | null,"question_id": string,"response": string,"updated_at": string,"verdict": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "appeal_feedback"?: string | null,"appeal_reason"?: string | null,"appeal_status"?: string | null,"attempt_id": string,"feedback"?: string | null,"owner_id"?: string,"points_awarded"?: number | null,"question_id": string,"response"?: string,"updated_at"?: string,"verdict"?: string | null
                  }
                  Update: {
                    "appeal_feedback"?: string | null,"appeal_reason"?: string | null,"appeal_status"?: string | null,"attempt_id"?: string,"feedback"?: string | null,"owner_id"?: string,"points_awarded"?: number | null,"question_id"?: string,"response"?: string,"updated_at"?: string,"verdict"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "answers_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: false
      referencedRelation: "attempt_topic_tallies"
      referencedColumns: ["attempt_id"]
    },{
      foreignKeyName: "answers_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: false
      referencedRelation: "attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "answers_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "practice_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"attempts": {
                  Row: {
                    "current_q": number,"graded_at": string | null,"id": string,"max_points": number | null,"owner_id": string,"percent": number | null,"points": number | null,"set_id": string,"started_at": string,"status": string,"submitted_at": string | null,"time_left_seconds": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "current_q"?: number,"graded_at"?: string | null,"id"?: string,"max_points"?: number | null,"owner_id"?: string,"percent"?: number | null,"points"?: number | null,"set_id": string,"started_at"?: string,"status"?: string,"submitted_at"?: string | null,"time_left_seconds"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "current_q"?: number,"graded_at"?: string | null,"id"?: string,"max_points"?: number | null,"owner_id"?: string,"percent"?: number | null,"points"?: number | null,"set_id"?: string,"started_at"?: string,"status"?: string,"submitted_at"?: string | null,"time_left_seconds"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attempts_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "practice_sets"
      referencedColumns: ["id"]
    }
                  ]
                },"classes": {
                  Row: {
                    "archived_at": string | null,"code": string,"color": string,"created_at": string,"id": string,"name": string,"owner_id": string,"period": string,"position": number,"teacher": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"code": string,"color": string,"created_at"?: string,"id"?: string,"name": string,"owner_id"?: string,"period"?: string,"position"?: number,"teacher"?: string,"updated_at"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"code"?: string,"color"?: string,"created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"period"?: string,"position"?: number,"teacher"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"practice_keys": {
                  Row: {
                    "answer": string,"explanation": string,"owner_id": string,"question_id": string,"rubric": string,"set_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"explanation"?: string,"owner_id": string,"question_id": string,"rubric"?: string,"set_id": string
                  }
                  Update: {
                    "answer"?: string,"explanation"?: string,"owner_id"?: string,"question_id"?: string,"rubric"?: string,"set_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_keys_question_id_fkey"
      columns: ["question_id"]
isOneToOne: true
      referencedRelation: "practice_questions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_keys_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "practice_sets"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_questions": {
                  Row: {
                    "id": string,"number": number,"options": NonNullable<Json>,"owner_id": string,"points": number,"set_id": string,"source_question_id": string | null,"stem": string,"topic": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"number": number,"options"?: NonNullable<Json>,"owner_id": string,"points"?: number,"set_id": string,"source_question_id"?: string | null,"stem": string,"topic"?: string | null,"type": string
                  }
                  Update: {
                    "id"?: string,"number"?: number,"options"?: NonNullable<Json>,"owner_id"?: string,"points"?: number,"set_id"?: string,"source_question_id"?: string | null,"stem"?: string,"topic"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_questions_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "practice_sets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_questions_source_question_id_fkey"
      columns: ["source_question_id"]
isOneToOne: false
      referencedRelation: "test_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"practice_sets": {
                  Row: {
                    "class_id": string | null,"created_at": string,"error": string | null,"focus_topics": (string)[],"id": string,"length": number,"mix": string,"owner_id": string,"progress": NonNullable<Json>,"ready_at": string | null,"source_test_ids": (string)[],"status": string,"time_limit_minutes": number | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "class_id"?: string | null,"created_at"?: string,"error"?: string | null,"focus_topics"?: (string)[],"id"?: string,"length": number,"mix"?: string,"owner_id"?: string,"progress"?: NonNullable<Json>,"ready_at"?: string | null,"source_test_ids": (string)[],"status"?: string,"time_limit_minutes"?: number | null,"title"?: string
                  }
                  Update: {
                    "class_id"?: string | null,"created_at"?: string,"error"?: string | null,"focus_topics"?: (string)[],"id"?: string,"length"?: number,"mix"?: string,"owner_id"?: string,"progress"?: NonNullable<Json>,"ready_at"?: string | null,"source_test_ids"?: (string)[],"status"?: string,"time_limit_minutes"?: number | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "practice_sets_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "class_test_counts"
      referencedColumns: ["class_id"]
    },{
      foreignKeyName: "practice_sets_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"first_name": string,"id": string,"last_name": string,"school_level": string | null,"school_year": string | null,"setup_done": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"first_name"?: string,"id": string,"last_name"?: string,"school_level"?: string | null,"school_year"?: string | null,"setup_done"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"first_name"?: string,"id"?: string,"last_name"?: string,"school_level"?: string | null,"school_year"?: string | null,"setup_done"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"test_pages": {
                  Row: {
                    "content_type": string,"created_at": string,"id": string,"ocr_text": string | null,"owner_id": string,"page_no": number,"storage_path": string,"test_id": string,"unreadable": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "content_type": string,"created_at"?: string,"id"?: string,"ocr_text"?: string | null,"owner_id"?: string,"page_no": number,"storage_path": string,"test_id": string,"unreadable"?: boolean
                  }
                  Update: {
                    "content_type"?: string,"created_at"?: string,"id"?: string,"ocr_text"?: string | null,"owner_id"?: string,"page_no"?: number,"storage_path"?: string,"test_id"?: string,"unreadable"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "test_pages_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "test_practice_stats"
      referencedColumns: ["test_id"]
    },{
      foreignKeyName: "test_pages_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                },"test_questions": {
                  Row: {
                    "id": string,"number": number,"options": NonNullable<Json>,"owner_id": string,"page_no": number | null,"points": number,"stem": string,"test_id": string,"topic": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"number": number,"options"?: NonNullable<Json>,"owner_id"?: string,"page_no"?: number | null,"points"?: number,"stem": string,"test_id": string,"topic"?: string | null,"type": string
                  }
                  Update: {
                    "id"?: string,"number"?: number,"options"?: NonNullable<Json>,"owner_id"?: string,"page_no"?: number | null,"points"?: number,"stem"?: string,"test_id"?: string,"topic"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "test_questions_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "test_practice_stats"
      referencedColumns: ["test_id"]
    },{
      foreignKeyName: "test_questions_test_id_fkey"
      columns: ["test_id"]
isOneToOne: false
      referencedRelation: "tests"
      referencedColumns: ["id"]
    }
                  ]
                },"tests": {
                  Row: {
                    "body_text": string,"class_id": string | null,"created_at": string,"detected": Json | null,"format": NonNullable<Json>,"id": string,"kind": string,"owner_id": string,"page_count": number,"question_count": number | null,"read_error": string | null,"saved": boolean,"search": unknown,"source": string,"status": string,"taken_on": string | null,"teacher": string,"title": string,"topics": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body_text"?: string,"class_id"?: string | null,"created_at"?: string,"detected"?: Json | null,"format"?: NonNullable<Json>,"id"?: string,"kind"?: string,"owner_id"?: string,"page_count"?: number,"question_count"?: number | null,"read_error"?: string | null,"saved"?: boolean,"search"?: unknown,"source": string,"status"?: string,"taken_on"?: string | null,"teacher"?: string,"title"?: string,"topics"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "body_text"?: string,"class_id"?: string | null,"created_at"?: string,"detected"?: Json | null,"format"?: NonNullable<Json>,"id"?: string,"kind"?: string,"owner_id"?: string,"page_count"?: number,"question_count"?: number | null,"read_error"?: string | null,"saved"?: boolean,"search"?: unknown,"source"?: string,"status"?: string,"taken_on"?: string | null,"teacher"?: string,"title"?: string,"topics"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tests_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "class_test_counts"
      referencedColumns: ["class_id"]
    },{
      foreignKeyName: "tests_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "attempt_topic_tallies": {
                  Row: {
                    "attempt_id": string,"class_id": string | null,"correct": number | null,"set_id": string,"submitted_at": string | null,"topic": string | null,"total": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "attempts_set_id_fkey"
      columns: ["set_id"]
isOneToOne: false
      referencedRelation: "practice_sets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "practice_sets_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "class_test_counts"
      referencedColumns: ["class_id"]
    },{
      foreignKeyName: "practice_sets_class_id_fkey"
      columns: ["class_id"]
isOneToOne: false
      referencedRelation: "classes"
      referencedColumns: ["id"]
    }
                  ]
                },"class_test_counts": {
                  Row: {
                    "class_id": string,"test_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"test_practice_stats": {
                  Row: {
                    "best_percent": number | null,"last_practiced": string | null,"set_count": number | null,"test_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "search_shelf":
{ Args: { "only_class"?: string,"q": string }; Returns: {
              "class_id": string,"question_number": number,"rank": number,"snippet": string,"taken_on": string,"teacher": string,"test_id": string,"title": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
