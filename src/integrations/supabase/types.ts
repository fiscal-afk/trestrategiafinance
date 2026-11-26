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
      apuracoes_fiscais: {
        Row: {
          canal_envio: string | null
          competencia: string
          created_at: string
          documentacao_completa: boolean
          documentacao_incompleta_motivo: string | null
          empresa_id: string
          etapa_apuracao_realizada: boolean
          etapa_apuracao_realizada_em: string | null
          etapa_documentos_baixados: boolean
          etapa_documentos_baixados_em: string | null
          etapa_envio_cliente: boolean
          etapa_envio_cliente_em: string | null
          etapa_importacao_dominio: boolean
          etapa_importacao_dominio_em: string | null
          etapa_lembrete_enviado: boolean
          etapa_lembrete_enviado_em: string | null
          id: string
          relatorio_id: string | null
          resultado: string
          status_cor: string
          tem_das: boolean
          tem_pgdas: boolean
          tem_recibo: boolean
          updated_at: string
          valor_debito: number | null
          vencimento: string | null
        }
        Insert: {
          canal_envio?: string | null
          competencia: string
          created_at?: string
          documentacao_completa?: boolean
          documentacao_incompleta_motivo?: string | null
          empresa_id: string
          etapa_apuracao_realizada?: boolean
          etapa_apuracao_realizada_em?: string | null
          etapa_documentos_baixados?: boolean
          etapa_documentos_baixados_em?: string | null
          etapa_envio_cliente?: boolean
          etapa_envio_cliente_em?: string | null
          etapa_importacao_dominio?: boolean
          etapa_importacao_dominio_em?: string | null
          etapa_lembrete_enviado?: boolean
          etapa_lembrete_enviado_em?: string | null
          id?: string
          relatorio_id?: string | null
          resultado?: string
          status_cor?: string
          tem_das?: boolean
          tem_pgdas?: boolean
          tem_recibo?: boolean
          updated_at?: string
          valor_debito?: number | null
          vencimento?: string | null
        }
        Update: {
          canal_envio?: string | null
          competencia?: string
          created_at?: string
          documentacao_completa?: boolean
          documentacao_incompleta_motivo?: string | null
          empresa_id?: string
          etapa_apuracao_realizada?: boolean
          etapa_apuracao_realizada_em?: string | null
          etapa_documentos_baixados?: boolean
          etapa_documentos_baixados_em?: string | null
          etapa_envio_cliente?: boolean
          etapa_envio_cliente_em?: string | null
          etapa_importacao_dominio?: boolean
          etapa_importacao_dominio_em?: string | null
          etapa_lembrete_enviado?: boolean
          etapa_lembrete_enviado_em?: string | null
          id?: string
          relatorio_id?: string | null
          resultado?: string
          status_cor?: string
          tem_das?: boolean
          tem_pgdas?: boolean
          tem_recibo?: boolean
          updated_at?: string
          valor_debito?: number | null
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apuracoes_fiscais_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apuracoes_fiscais_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      apuracoes_historico: {
        Row: {
          acao: string
          apuracao_id: string
          competencia: string
          created_at: string
          detalhes: Json | null
          empresa_id: string
          id: string
        }
        Insert: {
          acao: string
          apuracao_id: string
          competencia: string
          created_at?: string
          detalhes?: Json | null
          empresa_id: string
          id?: string
        }
        Update: {
          acao?: string
          apuracao_id?: string
          competencia?: string
          created_at?: string
          detalhes?: Json | null
          empresa_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "apuracoes_historico_apuracao_id_fkey"
            columns: ["apuracao_id"]
            isOneToOne: false
            referencedRelation: "apuracoes_fiscais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apuracoes_historico_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_tarefa: {
        Row: {
          arquivo_url: string | null
          concluido: boolean
          created_at: string
          id: string
          tarefa_id: string
          tipo: string
          updated_at: string
        }
        Insert: {
          arquivo_url?: string | null
          concluido?: boolean
          created_at?: string
          id?: string
          tarefa_id: string
          tipo: string
          updated_at?: string
        }
        Update: {
          arquivo_url?: string | null
          concluido?: boolean
          created_at?: string
          id?: string
          tarefa_id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_tarefa_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "tarefas"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracoes: {
        Row: {
          area_cliente_tr: string | null
          frase_mes: string
          id: number
          logo_tr: string | null
          updated_at: string
          whatsapp_tr: string | null
        }
        Insert: {
          area_cliente_tr?: string | null
          frase_mes?: string
          id?: number
          logo_tr?: string | null
          updated_at?: string
          whatsapp_tr?: string | null
        }
        Update: {
          area_cliente_tr?: string | null
          frase_mes?: string
          id?: number
          logo_tr?: string | null
          updated_at?: string
          whatsapp_tr?: string | null
        }
        Relationships: []
      }
      documentos: {
        Row: {
          arquivo: string
          ativo: boolean
          competencia: string | null
          created_at: string
          empresa_id: string
          extraido: Json | null
          file_hash: string | null
          id: string
          nome_arquivo: string | null
          relatorio_id: string | null
          substituido_em: string | null
          tipo: string
        }
        Insert: {
          arquivo: string
          ativo?: boolean
          competencia?: string | null
          created_at?: string
          empresa_id: string
          extraido?: Json | null
          file_hash?: string | null
          id?: string
          nome_arquivo?: string | null
          relatorio_id?: string | null
          substituido_em?: string | null
          tipo: string
        }
        Update: {
          arquivo?: string
          ativo?: boolean
          competencia?: string | null
          created_at?: string
          empresa_id?: string
          extraido?: Json | null
          file_hash?: string | null
          id?: string
          nome_arquivo?: string | null
          relatorio_id?: string | null
          substituido_em?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          area_cliente: string | null
          cnpj: string
          created_at: string
          email: string | null
          id: string
          nome_fantasia: string | null
          numero_interno: number | null
          razao_social: string
          status: string
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          area_cliente?: string | null
          cnpj: string
          created_at?: string
          email?: string | null
          id?: string
          nome_fantasia?: string | null
          numero_interno?: number | null
          razao_social: string
          status?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          area_cliente?: string | null
          cnpj?: string
          created_at?: string
          email?: string | null
          id?: string
          nome_fantasia?: string | null
          numero_interno?: number | null
          razao_social?: string
          status?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      relatorios: {
        Row: {
          aliquota: number
          aliquota_anterior: number | null
          competencia: string
          competencia_anterior: string | null
          created_at: string
          crescimento: number | null
          empresa_id: string
          faturamento_anual: number
          faturamento_mensal: number
          faturamento_mes_anterior: number | null
          id: string
          imposto: number
          pdf_url: string | null
          status: string
          updated_at: string
          vencimento: string | null
        }
        Insert: {
          aliquota?: number
          aliquota_anterior?: number | null
          competencia: string
          competencia_anterior?: string | null
          created_at?: string
          crescimento?: number | null
          empresa_id: string
          faturamento_anual?: number
          faturamento_mensal?: number
          faturamento_mes_anterior?: number | null
          id?: string
          imposto?: number
          pdf_url?: string | null
          status?: string
          updated_at?: string
          vencimento?: string | null
        }
        Update: {
          aliquota?: number
          aliquota_anterior?: number | null
          competencia?: string
          competencia_anterior?: string | null
          created_at?: string
          crescimento?: number | null
          empresa_id?: string
          faturamento_anual?: number
          faturamento_mensal?: number
          faturamento_mes_anterior?: number | null
          id?: string
          imposto?: number
          pdf_url?: string | null
          status?: string
          updated_at?: string
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "relatorios_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      tarefas: {
        Row: {
          categoria: string | null
          classificacao: string
          competencia: string
          concluida_automaticamente: boolean
          concluido_em: string | null
          created_at: string
          empresa_id: string
          enviado_ao_cliente: boolean
          enviado_em: string | null
          faturamento: number | null
          id: string
          possui_imposto: boolean | null
          recorrente: boolean
          relatorio_id: string | null
          status: string
          titulo: string
          ultimo_lembrete_em: string | null
          updated_at: string
          valor_imposto: number | null
          vencimento: string | null
        }
        Insert: {
          categoria?: string | null
          classificacao?: string
          competencia: string
          concluida_automaticamente?: boolean
          concluido_em?: string | null
          created_at?: string
          empresa_id: string
          enviado_ao_cliente?: boolean
          enviado_em?: string | null
          faturamento?: number | null
          id?: string
          possui_imposto?: boolean | null
          recorrente?: boolean
          relatorio_id?: string | null
          status?: string
          titulo: string
          ultimo_lembrete_em?: string | null
          updated_at?: string
          valor_imposto?: number | null
          vencimento?: string | null
        }
        Update: {
          categoria?: string | null
          classificacao?: string
          competencia?: string
          concluida_automaticamente?: boolean
          concluido_em?: string | null
          created_at?: string
          empresa_id?: string
          enviado_ao_cliente?: boolean
          enviado_em?: string | null
          faturamento?: number | null
          id?: string
          possui_imposto?: boolean | null
          recorrente?: boolean
          relatorio_id?: string | null
          status?: string
          titulo?: string
          ultimo_lembrete_em?: string | null
          updated_at?: string
          valor_imposto?: number | null
          vencimento?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      has_any_role: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "staff"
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
      app_role: ["admin", "staff"],
    },
  },
} as const
