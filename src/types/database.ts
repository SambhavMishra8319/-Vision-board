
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
            "board_assets": {
                  Row: {
                    "board_id": string,"created_at": string,"height": number,"id": string,"mime_type": string,"size_bytes": number,"storage_path": string,"updated_at": string,"user_id": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"created_at"?: string,"height": number,"id"?: string,"mime_type": string,"size_bytes": number,"storage_path": string,"updated_at"?: string,"user_id"?: string,"width": number
                  }
                  Update: {
                    "board_id"?: string,"created_at"?: string,"height"?: number,"id"?: string,"mime_type"?: string,"size_bytes"?: number,"storage_path"?: string,"updated_at"?: string,"user_id"?: string,"width"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_assets_board_id_user_id_fkey"
      columns: ["board_id","user_id"]
isOneToOne: false
      referencedRelation: "vision_boards"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"goals": {
                  Row: {
                    "auto_progress": boolean,"category": string,"completed_at": string | null,"created_at": string,"description": string,"id": string,"priority": Database["public"]['Enums']["priority_level"],"progress": number,"start_date": string | null,"status": Database["public"]['Enums']["goal_status"],"target_date": string | null,"title": string,"updated_at": string,"user_id": string,"vision_board_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_progress"?: boolean,"category"?: string,"completed_at"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"priority"?: Database["public"]['Enums']["priority_level"],"progress"?: number,"start_date"?: string | null,"status"?: Database["public"]['Enums']["goal_status"],"target_date"?: string | null,"title": string,"updated_at"?: string,"user_id"?: string,"vision_board_id"?: string | null
                  }
                  Update: {
                    "auto_progress"?: boolean,"category"?: string,"completed_at"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"priority"?: Database["public"]['Enums']["priority_level"],"progress"?: number,"start_date"?: string | null,"status"?: Database["public"]['Enums']["goal_status"],"target_date"?: string | null,"title"?: string,"updated_at"?: string,"user_id"?: string,"vision_board_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "goals_vision_board_id_user_id_fkey"
      columns: ["vision_board_id","user_id"]
isOneToOne: false
      referencedRelation: "vision_boards"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"habit_logs": {
                  Row: {
                    "created_at": string,"habit_id": string,"id": string,"log_date": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"habit_id": string,"id"?: string,"log_date": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"habit_id"?: string,"id"?: string,"log_date"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "habit_logs_habit_id_user_id_fkey"
      columns: ["habit_id","user_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"habits": {
                  Row: {
                    "color": string,"created_at": string,"description": string,"id": string,"is_active": boolean,"name": string,"schedule": (number)[],"start_date": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"created_at"?: string,"description"?: string,"id"?: string,"is_active"?: boolean,"name": string,"schedule"?: (number)[],"start_date"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"description"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"schedule"?: (number)[],"start_date"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"journal_entries": {
                  Row: {
                    "content": string,"created_at": string,"entry_date": string,"id": string,"mood": Database["public"]['Enums']["mood_kind"] | null,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"entry_date": string,"id"?: string,"mood"?: Database["public"]['Enums']["mood_kind"] | null,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"entry_date"?: string,"id"?: string,"mood"?: Database["public"]['Enums']["mood_kind"] | null,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"milestones": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"description": string,"due_date": string | null,"goal_id": string,"id": string,"is_completed": boolean,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string,"due_date"?: string | null,"goal_id": string,"id"?: string,"is_completed"?: boolean,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string,"due_date"?: string | null,"goal_id"?: string,"id"?: string,"is_completed"?: boolean,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "milestones_goal_id_user_id_fkey"
      columns: ["goal_id","user_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "aspirations": (string)[],"avatar_path": string | null,"bio": string,"created_at": string,"full_name": string,"id": string,"life_categories": (string)[],"notification_prefs": NonNullable<Json>,"onboarded_at": string | null,"theme": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aspirations"?: (string)[],"avatar_path"?: string | null,"bio"?: string,"created_at"?: string,"full_name"?: string,"id": string,"life_categories"?: (string)[],"notification_prefs"?: NonNullable<Json>,"onboarded_at"?: string | null,"theme"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "aspirations"?: (string)[],"avatar_path"?: string | null,"bio"?: string,"created_at"?: string,"full_name"?: string,"id"?: string,"life_categories"?: (string)[],"notification_prefs"?: NonNullable<Json>,"onboarded_at"?: string | null,"theme"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "created_at": string,"current_period_end": string | null,"id": string,"plan": string,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_period_end"?: string | null,"id"?: string,"plan"?: string,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"current_period_end"?: string | null,"id"?: string,"plan"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tasks": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"description": string,"due_date": string | null,"goal_id": string | null,"id": string,"priority": Database["public"]['Enums']["priority_level"],"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string,"due_date"?: string | null,"goal_id"?: string | null,"id"?: string,"priority"?: Database["public"]['Enums']["priority_level"],"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string,"due_date"?: string | null,"goal_id"?: string | null,"id"?: string,"priority"?: Database["public"]['Enums']["priority_level"],"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_goal_id_user_id_fkey"
      columns: ["goal_id","user_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"vision_boards": {
                  Row: {
                    "canvas": NonNullable<Json>,"category": string,"created_at": string,"id": string,"title": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "canvas": NonNullable<Json>,"category"?: string,"created_at"?: string,"id"?: string,"title": string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Update: {
                    "canvas"?: NonNullable<Json>,"category"?: string,"created_at"?: string,"id"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "delete_own_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"milestone_progress":
{ Args: { "p_goal_id": string }; Returns: number
                           }
          }
          Enums: {
            "goal_status": "not_started"|"in_progress"|"completed"|"paused","mood_kind": "great"|"good"|"okay"|"low"|"rough","priority_level": "low"|"medium"|"high"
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
            "goal_status": ["not_started", "in_progress", "completed", "paused"],"mood_kind": ["great", "good", "okay", "low", "rough"],"priority_level": ["low", "medium", "high"]
          }
        }
} as const
