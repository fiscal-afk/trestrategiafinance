import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, Circle, AlertTriangle, Send, Bell, History, Upload, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { brl, ptDate } from "@/lib/format";
import { formatCnpj } from "@/lib/pgdas-parser";
import { currentCompetencia } from "@/lib/ensure-tarefas";
import {
  CANAL_LABEL,
  STATUS_COR_META,
  computeApuracaoStatus,
  ensureApuracoesCompetencia,
  type ApuracaoStatusCor,
  type CanalEnvio,
} from "@/lib/apuracao-rules";

export const Route = createFileRoute("/_app/apuracoes")({
  head: () => ({
    meta: [
      { title: "Apurações Fiscais — TR Estratégia Empresarial" },
      { name: "description", content: "Controle mensal automático de apurações fiscais e checkpoints operacionais." },
    ],
  }),
  component: ApuracoesPage,
});

type ApuracaoRow = {
  id: string;
  empresa_id: string;
  competencia: string;
  relatorio_id: string | null;
  tem_pgdas: boolean;
  tem_recibo: boolean;
  tem_das: boolean;
  valor_debito: number | null;
  vencimento: string | null;
  resultado: string;
  documentacao_completa: boolean;
  documentacao_incompleta_motivo: string | null;
  status_cor: ApuracaoStatusCor;
  etapa_importacao_dominio: boolean;
  etapa_importacao_dominio_em: string | null;
  etapa_apuracao_realizada: boolean;
  etapa_apuracao_realizada_em: string | null;
  etapa_documentos_baixados: boolean;
  etapa_documentos_baixados_em: string | null;
  etapa_envio_cliente: boolean;
  etapa_envio_cliente_em: string | null;
  canal_envio: CanalEnvio | null;
  etapa_lembrete_enviado: boolean;
  etapa_lembrete_enviado_em: string | null;
  empresas: { id: string; razao_social: string; nome_fantasia: string | null; cnpj: string; numero_interno: number | null } | null;
};

function fmtDateTime(iso: string | null) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function ApuracoesPage() {
  const qc = useQueryClient();
  const [competencia, setCompetencia] = useState(() => currentCompetencia().slice(0, 7));
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [envioTarget, setEnvioTarget] = useState<ApuracaoRow | null>(null);
  const [canalSelecionado, setCanalSelecionado] = useState<CanalEnvio>("whatsapp");
  const [historicoTarget, setHistoricoTarget] = useState<ApuracaoRow | null>(null);

  const compDate = `${competencia}-01`;

  const { data: apuracoes = [], isLoading } = useQuery({
    queryKey: ["apuracoes_fiscais", compDate],
    queryFn: async () => {
      await ensureApuracoesCompetencia(compDate);
      const { data, error } = await supabase
        .from("apuracoes_fiscais")
        .select("*, empresas(id, razao_social, nome_fantasia, cnpj, numero_interno)")
        .eq("competencia", compDate)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as ApuracaoRow[];
    },
  });

  const { data: historico = [] } = useQuery({
    queryKey: ["apuracoes_historico", historicoTarget?.id],
    enabled: !!historicoTarget,
    queryFn: async () => {
      const { data } = await supabase
        .from("apuracoes_historico")
        .select("*")
        .eq("apuracao_id", historicoTarget!.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const updateCheckpoint = useMutation({
    mutationFn: async (params: {
      row: ApuracaoRow;
      patch: Partial<{
        etapa_importacao_dominio: boolean;
        etapa_importacao_dominio_em: string | null;
        etapa_envio_cliente: boolean;
        etapa_envio_cliente_em: string | null;
        canal_envio: CanalEnvio | null;
        etapa_lembrete_enviado: boolean;
        etapa_lembrete_enviado_em: string | null;
      }>;
      acao: string;
      detalhes?: Record<string, unknown>;
    }) => {
      const nextDominio = params.patch.etapa_importacao_dominio ?? params.row.etapa_importacao_dominio;
      const nextEnvio = params.patch.etapa_envio_cliente ?? params.row.etapa_envio_cliente;
      const computed = computeApuracaoStatus({
        tem_pgdas: params.row.tem_pgdas,
        tem_recibo: params.row.tem_recibo,
        tem_das: params.row.tem_das,
        valor_debito: params.row.valor_debito !== null ? Number(params.row.valor_debito) : null,
        etapa_importacao_dominio: nextDominio,
        etapa_envio_cliente: nextEnvio,
      });

      const { error } = await supabase
        .from("apuracoes_fiscais")
        .update({
          ...params.patch,
          resultado: computed.resultado,
          documentacao_completa: computed.documentacao_completa,
          documentacao_incompleta_motivo: computed.documentacao_incompleta_motivo,
          status_cor: computed.status_cor,
        })
        .eq("id", params.row.id);
      if (error) throw error;

      await supabase.from("apuracoes_historico").insert({
        apuracao_id: params.row.id,
        empresa_id: params.row.empresa_id,
        competencia: params.row.competencia,
        acao: params.acao,
        detalhes: (params.detalhes ?? {}) as any,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["apuracoes_fiscais"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Checkpoint atualizado.");
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apuracoes
      .filter((a) => {
        if (q) {
          const nome = (a.empresas?.nome_fantasia || a.empresas?.razao_social || "").toLowerCase();
          const cnpj = (a.empresas?.cnpj || "").replace(/\D/g, "");
          if (!nome.includes(q) && !cnpj.includes(q.replace(/\D/g, ""))) return false;
        }
        if (statusFilter === "incompleta") return !a.documentacao_completa && (a.tem_pgdas || a.tem_recibo || a.tem_das);
        if (statusFilter === "envio_pendente") return a.documentacao_completa && !a.etapa_envio_cliente;
        if (statusFilter === "lembrete_pendente") return a.resultado === "com_imposto" && !a.etapa_lembrete_enviado;
        if (statusFilter !== "todos") return a.status_cor === statusFilter;
        return true;
      })
      .sort((a, b) => (a.empresas?.razao_social ?? "").localeCompare(b.empresas?.razao_social ?? ""));
  }, [apuracoes, search, statusFilter]);

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Controle fiscal mensal</p>
          <h1 className="font-display text-4xl text-primary mt-1">Apurações Fiscais</h1>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="month"
            value={competencia}
            onChange={(e) => setCompetencia(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          />
          <Link to="/upload">
            <Button>
              <Upload className="h-4 w-4 mr-2" /> Enviar documentos
            </Button>
          </Link>
        </div>
      </header>

      {/* Legenda de cores */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(Object.keys(STATUS_COR_META) as ApuracaoStatusCor[]).map((cor) => (
          <button
            key={cor}
            type="button"
            onClick={() => setStatusFilter(statusFilter === cor ? "todos" : cor)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition ${
              statusFilter === cor ? "ring-2 ring-primary" : ""
            } ${STATUS_COR_META[cor].badge}`}
          >
            <span className={`h-2 w-2 rounded-full ${STATUS_COR_META[cor].dot}`} />
            {STATUS_COR_META[cor].label}
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 items-center">
        <Input
          placeholder="Buscar por empresa ou CNPJ..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="todos">Todos os status</option>
          <option value="verde_claro">Verde claro · Concluída com imposto</option>
          <option value="verde_escuro">Verde escuro · Concluída sem imposto</option>
          <option value="azul">Azul · Pronto, aguardando envio</option>
          <option value="amarelo">Amarelo · Em andamento / Incompleta</option>
          <option value="vermelho">Vermelho · Não realizada</option>
          <option value="incompleta">Documentação incompleta</option>
          <option value="envio_pendente">Envios pendentes</option>
          <option value="lembrete_pendente">Lembretes pendentes</option>
        </select>
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} empresa(s)</span>
      </div>

      {/* Lista de apurações */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Carregando apurações...</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => {
            const meta = STATUS_COR_META[row.status_cor] ?? STATUS_COR_META.vermelho;
            const empNome = row.empresas?.nome_fantasia || row.empresas?.razao_social || "Empresa";
            return (
              <Card key={row.id} className={`${meta.rowBorder} transition`}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between flex-wrap gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-primary">{empNome}</span>
                        {row.empresas?.numero_interno != null && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            #{row.empresas.numero_interno}
                          </span>
                        )}
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {row.empresas?.cnpj ? formatCnpj(row.empresas.cnpj) : "—"}
                        {row.valor_debito !== null && ` · Débito DAS: ${brl(Number(row.valor_debito))}`}
                        {row.vencimento && ` · Vencimento: ${ptDate(row.vencimento)}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <DocBadge label="PGDAS-D" ok={row.tem_pgdas} />
                      <DocBadge label="Recibo" ok={row.tem_recibo} />
                      <DocBadge
                        label="DAS"
                        ok={row.tem_das}
                        optional={row.resultado === "sem_imposto"}
                      />
                      {row.relatorio_id && (
                        <Link to="/relatorios/$id" params={{ id: row.relatorio_id }}>
                          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                            <ExternalLink className="h-3.5 w-3.5 mr-1" /> Relatório
                          </Button>
                        </Link>
                      )}
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setHistoricoTarget(row)}>
                        <History className="h-3.5 w-3.5 mr-1" /> Histórico
                      </Button>
                    </div>
                  </div>

                  {row.documentacao_incompleta_motivo && (
                    <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{row.documentacao_incompleta_motivo}</span>
                    </div>
                  )}

                  {/* 5 Checkpoints */}
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 pt-1">
                    {/* 1. Importação Domínio (manual) */}
                    <button
                      type="button"
                      onClick={() =>
                        updateCheckpoint.mutate({
                          row,
                          patch: {
                            etapa_importacao_dominio: !row.etapa_importacao_dominio,
                            etapa_importacao_dominio_em: !row.etapa_importacao_dominio ? new Date().toISOString() : null,
                          },
                          acao: !row.etapa_importacao_dominio ? "importacao_dominio_confirmada" : "importacao_dominio_desmarcada",
                        })
                      }
                      className={`text-left rounded-lg border p-2.5 text-xs transition ${
                        row.etapa_importacao_dominio ? "bg-emerald-50/70 border-emerald-200" : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        {row.etapa_importacao_dominio ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <span>1. Notas no Domínio</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {row.etapa_importacao_dominio_em ? fmtDateTime(row.etapa_importacao_dominio_em) : "Confirmar manual"}
                      </p>
                    </button>

                    {/* 2. Apuração fiscal realizada (automático) */}
                    <div
                      className={`rounded-lg border p-2.5 text-xs ${
                        row.etapa_apuracao_realizada ? "bg-emerald-50/70 border-emerald-200" : "bg-muted/20"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        {row.etapa_apuracao_realizada ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <span>2. Apuração realizada</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {row.etapa_apuracao_realizada_em ? `Auto · ${fmtDateTime(row.etapa_apuracao_realizada_em)}` : "Aguardando PGDAS-D"}
                      </p>
                    </div>

                    {/* 3. Documentos baixados (automático) */}
                    <div
                      className={`rounded-lg border p-2.5 text-xs ${
                        row.etapa_documentos_baixados ? "bg-emerald-50/70 border-emerald-200" : "bg-muted/20"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        {row.etapa_documentos_baixados ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <span>3. Docs validados</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {row.etapa_documentos_baixados_em ? `Auto · ${fmtDateTime(row.etapa_documentos_baixados_em)}` : "Pendente"}
                      </p>
                    </div>

                    {/* 4. Envio ao cliente (manual + canal) */}
                    <button
                      type="button"
                      onClick={() => {
                        setCanalSelecionado(row.canal_envio ?? "whatsapp");
                        setEnvioTarget(row);
                      }}
                      className={`text-left rounded-lg border p-2.5 text-xs transition ${
                        row.etapa_envio_cliente ? "bg-emerald-50/70 border-emerald-200" : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        {row.etapa_envio_cliente ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Send className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span>4. Envio ao cliente</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {row.etapa_envio_cliente && row.canal_envio
                          ? `${CANAL_LABEL[row.canal_envio]} · ${fmtDateTime(row.etapa_envio_cliente_em)}`
                          : "Selecionar canal"}
                      </p>
                    </button>

                    {/* 5. Lembrete de vencimento WhatsApp (manual) */}
                    <button
                      type="button"
                      onClick={() =>
                        updateCheckpoint.mutate({
                          row,
                          patch: {
                            etapa_lembrete_enviado: !row.etapa_lembrete_enviado,
                            etapa_lembrete_enviado_em: !row.etapa_lembrete_enviado ? new Date().toISOString() : null,
                          },
                          acao: !row.etapa_lembrete_enviado ? "lembrete_whatsapp_enviado" : "lembrete_whatsapp_desmarcado",
                        })
                      }
                      className={`text-left rounded-lg border p-2.5 text-xs transition ${
                        row.etapa_lembrete_enviado ? "bg-emerald-50/70 border-emerald-200" : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-medium">
                        {row.etapa_lembrete_enviado ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Bell className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span>5. Lembrete WhatsApp</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {row.etapa_lembrete_enviado_em ? fmtDateTime(row.etapa_lembrete_enviado_em) : "Confirmar envio"}
                      </p>
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialog Etapa 4 — Envio ao cliente */}
      <Dialog open={!!envioTarget} onOpenChange={(open) => !open && setEnvioTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar envio ao cliente</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Selecione o canal utilizado para enviar os documentos de{" "}
            <strong className="text-foreground">
              {envioTarget?.empresas?.nome_fantasia || envioTarget?.empresas?.razao_social}
            </strong>
            .
          </p>
          <div className="grid grid-cols-3 gap-2 py-2">
            {(["email", "onvio", "whatsapp"] as CanalEnvio[]).map((canal) => (
              <button
                key={canal}
                type="button"
                onClick={() => setCanalSelecionado(canal)}
                className={`rounded-lg border p-3 text-sm font-medium transition ${
                  canalSelecionado === canal ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                {CANAL_LABEL[canal]}
              </button>
            ))}
          </div>
          <div className="flex justify-between gap-2 pt-2">
            {envioTarget?.etapa_envio_cliente ? (
              <Button
                variant="outline"
                onClick={() => {
                  updateCheckpoint.mutate({
                    row: envioTarget,
                    patch: { etapa_envio_cliente: false, etapa_envio_cliente_em: null, canal_envio: null },
                    acao: "envio_cliente_desmarcado",
                  });
                  setEnvioTarget(null);
                }}
              >
                Desmarcar envio
              </Button>
            ) : (
              <span />
            )}
            <Button
              onClick={() => {
                if (!envioTarget) return;
                updateCheckpoint.mutate({
                  row: envioTarget,
                  patch: {
                    etapa_envio_cliente: true,
                    etapa_envio_cliente_em: new Date().toISOString(),
                    canal_envio: canalSelecionado,
                  },
                  acao: "envio_cliente_confirmado",
                  detalhes: { canal: canalSelecionado },
                });
                setEnvioTarget(null);
              }}
            >
              Confirmar envio
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Histórico */}
      <Dialog open={!!historicoTarget} onOpenChange={(open) => !open && setHistoricoTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Histórico de alterações</DialogTitle>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto divide-y text-sm">
            {historico.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">Nenhum registro de alteração ainda.</p>
            ) : (
              historico.map((h) => (
                <div key={h.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{h.acao.replace(/_/g, " ")}</span>
                    <span className="text-xs text-muted-foreground">{fmtDateTime(h.created_at)}</span>
                  </div>
                  {h.detalhes && (
                    <p className="text-xs text-muted-foreground mt-0.5 break-all">
                      {JSON.stringify(h.detalhes)}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DocBadge({ label, ok, optional }: { label: string; ok: boolean; optional?: boolean }) {
  return (
    <span
      className={`text-[11px] px-2 py-0.5 rounded-full border ${
        ok
          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
          : optional
            ? "bg-muted/40 text-muted-foreground border-border"
            : "bg-muted text-muted-foreground border-border"
      }`}
    >
      {ok ? "✓ " : optional ? "– " : "• "}
      {label}
    </span>
  );
}