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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      conferencias: {
        Row: {
          created_at: string
          data_conferencia: string
          id: string
          localizacao_id: string | null
          localizacao_nome: string | null
          observacoes: string | null
          patrimonio_id: string
          registrado_por: string | null
          status: Database["public"]["Enums"]["status_conferencia"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_conferencia: string
          id?: string
          localizacao_id?: string | null
          localizacao_nome?: string | null
          observacoes?: string | null
          patrimonio_id: string
          registrado_por?: string | null
          status: Database["public"]["Enums"]["status_conferencia"]
        }
        Update: {
          created_at?: string
          data_conferencia?: string
          id?: string
          localizacao_id?: string | null
          localizacao_nome?: string | null
          observacoes?: string | null
          patrimonio_id?: string
          registrado_por?: string | null
          status?: Database["public"]["Enums"]["status_conferencia"]
        }
        Relationships: [
          {
            foreignKeyName: "conferencias_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conferencias_patrimonio_id_fkey"
            columns: ["patrimonio_id"]
            isOneToOne: false
            referencedRelation: "patrimonios"
            referencedColumns: ["id"]
          },
        ]
      }
      localizacoes: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      patrimonios: {
        Row: {
          created_at: string
          descricao: string
          id: string
          is_teste: boolean
          localizacao_id: string
          numero: string
          observacoes: string | null
          responsavel_uso: string | null
          setor_id: string
          status: Database["public"]["Enums"]["status_conferencia"]
          ultima_conferencia: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          id?: string
          is_teste?: boolean
          localizacao_id: string
          numero: string
          observacoes?: string | null
          responsavel_uso?: string | null
          setor_id: string
          status?: Database["public"]["Enums"]["status_conferencia"]
          ultima_conferencia?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: string
          is_teste?: boolean
          localizacao_id?: string
          numero?: string
          observacoes?: string | null
          responsavel_uso?: string | null
          setor_id?: string
          status?: Database["public"]["Enums"]["status_conferencia"]
          ultima_conferencia?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patrimonios_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patrimonios_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nome: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          nome?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nome?: string | null
        }
        Relationships: []
      }
      setores: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      termos_cessao: {
        Row: {
          arquivo_nome: string | null
          arquivo_path: string | null
          created_at: string
          data_assinatura: string | null
          id: string
          localizacao_atual: string | null
          numero_termo: string
          observacoes: string | null
          orgao_cessionario: string
          processo_sei: string | null
          updated_at: string
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          created_at?: string
          data_assinatura?: string | null
          id?: string
          localizacao_atual?: string | null
          numero_termo: string
          observacoes?: string | null
          orgao_cessionario: string
          processo_sei?: string | null
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          arquivo_nome?: string | null
          arquivo_path?: string | null
          created_at?: string
          data_assinatura?: string | null
          id?: string
          localizacao_atual?: string | null
          numero_termo?: string
          observacoes?: string | null
          orgao_cessionario?: string
          processo_sei?: string | null
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: []
      }
      termos_cessao_patrimonios: {
        Row: {
          created_at: string
          id: string
          patrimonio_id: string
          termo_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          patrimonio_id: string
          termo_id: string
        }
        Update: {
          created_at?: string
          id?: string
          patrimonio_id?: string
          termo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "termos_cessao_patrimonios_patrimonio_id_fkey"
            columns: ["patrimonio_id"]
            isOneToOne: true
            referencedRelation: "patrimonios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "termos_cessao_patrimonios_termo_id_fkey"
            columns: ["termo_id"]
            isOneToOne: false
            referencedRelation: "termos_cessao"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      listar_termos_cessao: {
        Args: Record<PropertyKey, never>
        Returns: {
          arquivo_nome: string
          arquivo_path: string
          created_at: string
          data_assinatura: string
          id: string
          localizacao_atual: string
          numero_termo: string
          observacoes: string
          orgao_cessionario: string
          processo_sei: string
          vigencia_fim: string
          vigencia_inicio: string
        }[]
      }
      pode_conferir: { Args: { _user_id: string }; Returns: boolean }
      registrar_conferencia: {
        Args: {
          _data: string
          _localizacao_id: string
          _observacoes: string
          _patrimonio_id: string
          _status: Database["public"]["Enums"]["status_conferencia"]
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "conferente"
      status_conferencia: "pendente" | "encontrado" | "nao_encontrado"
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
      app_role: ["admin", "conferente"],
      status_conferencia: ["pendente", "encontrado", "nao_encontrado"],
    },
  },
} as const
