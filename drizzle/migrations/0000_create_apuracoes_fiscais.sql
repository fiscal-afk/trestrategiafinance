CREATE TABLE public.apuracoes_fiscais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  competencia date NOT NULL,
  relatorio_id uuid REFERENCES public.relatorios(id) ON DELETE SET NULL,
  tem_pgdas boolean NOT NULL DEFAULT false,
  tem_recibo boolean NOT NULL DEFAULT false,
  tem_das boolean NOT NULL DEFAULT false,
  valor_debito numeric(15,2),
  vencimento date,
  resultado text NOT NULL DEFAULT 'pendente',
  documentacao_completa boolean NOT NULL DEFAULT false,
  documentacao_incompleta_motivo text,
  status_cor text NOT NULL DEFAULT 'vermelho',
  etapa_importacao_dominio boolean NOT NULL DEFAULT false,
  etapa_importacao_dominio_em timestamptz,
  etapa_apuracao_realizada boolean NOT NULL DEFAULT false,
  etapa_apuracao_realizada_em timestamptz,
  etapa_documentos_baixados boolean NOT NULL DEFAULT false,
  etapa_documentos_baixados_em timestamptz,
  etapa_envio_cliente boolean NOT NULL DEFAULT false,
  etapa_envio_cliente_em timestamptz,
  canal_envio text,
  etapa_lembrete_enviado boolean NOT NULL DEFAULT false,
  etapa_lembrete_enviado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (empresa_id, competencia)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.apuracoes_fiscais TO authenticated;
GRANT ALL ON public.apuracoes_fiscais TO service_role;

ALTER TABLE public.apuracoes_fiscais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff read apuracoes_fiscais"
  ON public.apuracoes_fiscais FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid()));

CREATE POLICY "staff insert apuracoes_fiscais"
  ON public.apuracoes_fiscais FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(auth.uid()));

CREATE POLICY "staff update apuracoes_fiscais"
  ON public.apuracoes_fiscais FOR UPDATE TO authenticated
  USING (public.has_any_role(auth.uid()))
  WITH CHECK (public.has_any_role(auth.uid()));

CREATE POLICY "admin delete apuracoes_fiscais"
  ON public.apuracoes_fiscais FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TRIGGER tg_apuracoes_fiscais_updated
  BEFORE UPDATE ON public.apuracoes_fiscais
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.apuracoes_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  apuracao_id uuid NOT NULL REFERENCES public.apuracoes_fiscais(id) ON DELETE CASCADE,
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  competencia date NOT NULL,
  acao text NOT NULL,
  detalhes jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.apuracoes_historico TO authenticated;
GRANT ALL ON public.apuracoes_historico TO service_role;

ALTER TABLE public.apuracoes_historico ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff read apuracoes_historico"
  ON public.apuracoes_historico FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid()));

CREATE POLICY "staff insert apuracoes_historico"
  ON public.apuracoes_historico FOR INSERT TO authenticated
  WITH CHECK (public.has_any_role(auth.uid()));

CREATE POLICY "admin delete apuracoes_historico"
  ON public.apuracoes_historico FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

ALTER TABLE public.documentos
  ADD COLUMN IF NOT EXISTS competencia date,
  ADD COLUMN IF NOT EXISTS file_hash text,
  ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS substituido_em timestamptz;

CREATE INDEX IF NOT EXISTS idx_apuracoes_fiscais_comp ON public.apuracoes_fiscais (competencia);
CREATE INDEX IF NOT EXISTS idx_documentos_emp_comp_tipo ON public.documentos (empresa_id, competencia, tipo) WHERE ativo = true;