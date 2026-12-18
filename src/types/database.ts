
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
            "categories": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"locations": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "active": boolean,"created_at": string,"full_name": string,"id": string,"must_change_password": boolean,"role": Database["public"]['Enums']["app_role"],"sector_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"full_name": string,"id": string,"must_change_password"?: boolean,"role": Database["public"]['Enums']["app_role"],"sector_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"full_name"?: string,"id"?: string,"must_change_password"?: boolean,"role"?: Database["public"]['Enums']["app_role"],"sector_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_sector_id_fkey"
      columns: ["sector_id"]
isOneToOne: false
      referencedRelation: "sectors"
      referencedColumns: ["id"]
    }
                  ]
                },"sectors": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"work_order_events": {
                  Row: {
                    "actor_id": string,"created_at": string,"id": number,"note": string | null,"type": Database["public"]['Enums']["wo_event_type"],"work_order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id": string,"created_at"?: string,"id"?: never,"note"?: string | null,"type": Database["public"]['Enums']["wo_event_type"],"work_order_id": string
                  }
                  Update: {
                    "actor_id"?: string,"created_at"?: string,"id"?: never,"note"?: string | null,"type"?: Database["public"]['Enums']["wo_event_type"],"work_order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_order_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_order_events_work_order_id_fkey"
      columns: ["work_order_id"]
isOneToOne: false
      referencedRelation: "work_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"work_orders": {
                  Row: {
                    "cancel_reason": string | null,"canceled_at": string | null,"canceled_by": string | null,"category_id": string,"code": string,"created_at": string,"created_by": string,"description": string,"id": string,"location_detail": string | null,"location_id": string,"priority": Database["public"]['Enums']["wo_priority"],"requires_safety": boolean,"sector_id": string,"status": Database["public"]['Enums']["wo_status"],"title": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"canceled_at"?: string | null,"canceled_by"?: string | null,"category_id": string,"code": string,"created_at"?: string,"created_by": string,"description": string,"id": string,"location_detail"?: string | null,"location_id": string,"priority"?: Database["public"]['Enums']["wo_priority"],"requires_safety"?: boolean,"sector_id": string,"status"?: Database["public"]['Enums']["wo_status"],"title": string,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "cancel_reason"?: string | null,"canceled_at"?: string | null,"canceled_by"?: string | null,"category_id"?: string,"code"?: string,"created_at"?: string,"created_by"?: string,"description"?: string,"id"?: string,"location_detail"?: string | null,"location_id"?: string,"priority"?: Database["public"]['Enums']["wo_priority"],"requires_safety"?: boolean,"sector_id"?: string,"status"?: Database["public"]['Enums']["wo_status"],"title"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "work_orders_canceled_by_fkey"
      columns: ["canceled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "work_orders_sector_id_fkey"
      columns: ["sector_id"]
isOneToOne: false
      referencedRelation: "sectors"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_abort_password_reset":
{ Args: { "p_actor": string,"p_user_id": string }; Returns: undefined
                           },
"admin_begin_password_reset":
{ Args: { "p_actor": string,"p_user_id": string }; Returns: undefined
                           },
"admin_create_profile":
{ Args: { "p_actor": string,"p_full_name": string,"p_role": Database["public"]['Enums']["app_role"],"p_sector_id": string,"p_user_id": string }; Returns: {
              "active": boolean,
"created_at": string,
"full_name": string,
"id": string,
"must_change_password": boolean,
"role": Database["public"]['Enums']["app_role"],
"sector_id": string | null,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_set_active":
{ Args: { "p_active": boolean,"p_actor": string,"p_user_id": string }; Returns: {
              "active": boolean,
"created_at": string,
"full_name": string,
"id": string,
"must_change_password": boolean,
"role": Database["public"]['Enums']["app_role"],
"sector_id": string | null,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_update_profile":
{ Args: { "p_actor": string,"p_full_name": string,"p_role": Database["public"]['Enums']["app_role"],"p_sector_id": string,"p_user_id": string }; Returns: {
              "active": boolean,
"created_at": string,
"full_name": string,
"id": string,
"must_change_password": boolean,
"role": Database["public"]['Enums']["app_role"],
"sector_id": string | null,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"bootstrap_first_manager":
{ Args: { "p_full_name": string,"p_user_id": string }; Returns: {
              "active": boolean,
"created_at": string,
"full_name": string,
"id": string,
"must_change_password": boolean,
"role": Database["public"]['Enums']["app_role"],
"sector_id": string | null,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"wo_actor_names":
{ Args: { "p_work_order_id": string }; Returns: {
              "full_name": string,"id": string
            }[]
                           },
"wo_cancel":
{ Args: { "p_expected_version": number,"p_id": string,"p_reason": string }; Returns: {
              "code": string,"id": string,"version": number
            }[]
                           },
"wo_create":
{ Args: { "p_category_id": string,"p_description": string,"p_id": string,"p_location_detail"?: string,"p_location_id": string,"p_priority"?: Database["public"]['Enums']["wo_priority"],"p_requires_safety"?: boolean,"p_sector_id": string,"p_title": string }; Returns: {
              "code": string,"id": string,"version": number
            }[]
                           },
"wo_update":
{ Args: { "p_category_id": string,"p_description": string,"p_expected_version": number,"p_id": string,"p_location_detail": string,"p_location_id": string,"p_priority": Database["public"]['Enums']["wo_priority"],"p_requires_safety": boolean,"p_sector_id": string,"p_title": string }; Returns: {
              "code": string,"id": string,"version": number
            }[]
                           }
          }
          Enums: {
            "app_role": "gestor"|"funcionario","wo_event_type": "criada"|"iniciada"|"pausada"|"retomada"|"concluida"|"cancelada"|"reaberta"|"setor_alterado","wo_priority": "baixa"|"normal"|"alta"|"urgente","wo_status": "aberta"|"em_andamento"|"pausada"|"concluida"|"cancelada"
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
            "app_role": ["gestor", "funcionario"],"wo_event_type": ["criada", "iniciada", "pausada", "retomada", "concluida", "cancelada", "reaberta", "setor_alterado"],"wo_priority": ["baixa", "normal", "alta", "urgente"],"wo_status": ["aberta", "em_andamento", "pausada", "concluida", "cancelada"]
          }
        }
} as const
