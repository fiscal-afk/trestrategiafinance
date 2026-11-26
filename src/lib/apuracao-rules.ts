import { supabase } from "@/integrations/supabase/client";
import type { DocType } from "./pgdas-parser";

export type ApuracaoResultado = "pendente" | "com_imposto" | "sem_imposto";
export type ApuracaoStatusCor = "verde_claro" | "verde_escuro" | "amarelo" | "vermelho" | "azul";
export type CanalEnvio = "email" | "onvio" | "whatsapp";

export type ApuracaoRuleInput = {
  tem_pgdas: boolean;
  tem_recibo: boolean;
  tem_das: boolean;
  valor_debito: number | null;
  etapa_importacao_dominio: boolean;
  etapa_envio_cliente: boolean;
};

export type ApuracaoRuleResult = {
  resultado: ApuracaoResultado;
  documentacao_completa: boolean;
  documentacao_incompleta_motivo: string | null;
  etapa_apuracao_realizada: boolean;
  etapa_documentos_baixados: boolean;
  status_cor: ApuracaoStatusCor;
};

/**
 * Calcula resultado, completude documental, etapas automáticas (2 e 3) e cor do status.
 * Regra crítica: a ausência do DAS isoladamente NUNCA classifica como SEM IMPOSTO.
 * A classificação depende exclusivamente do valor total do débito declarado na PGDAS-D.
 */
export function computeApuracaoStatus(input: ApuracaoRuleInput): ApuracaoRuleResult {
  const { tem_pgdas, tem_recibo, tem_das, valor_debito, etapa_importacao_dominio, etapa_envio_cliente } = input;

  const pgdasValidada = tem_pgdas && valor_debito !== null && Number.isFinite(valor_debito);
  let resultado: ApuracaoResultado = "pendente";
  if (pgdasValidada) {
    resultado = Number(valor_debito) > 0 ? "com_imposto" : "sem_imposto";
  }

  let documentacao_completa = false;
  let documentacao_incompleta_motivo: string | null = null;

  if (resultado === "com_imposto") {
    if (tem_pgdas && tem_recibo && tem_das) {
      documentacao_completa = true;
    } else if (!tem_das) {
      documentacao_incompleta_motivo = "Débito declarado na PGDAS-D sem guia DAS correspondente — conferir.";
    } else if (!tem_recibo) {
      documentacao_incompleta_motivo = "Falta o Recibo de transmissão da PGDAS-D.";
    }
  } else if (resultado === "sem_imposto") {
    if (tem_pgdas && tem_recibo) {
      documentacao_completa = true;
    } else if (!tem_recibo) {
      documentacao_incompleta_motivo = "Falta o Recibo de transmissão da PGDAS-D.";
    }
  } else if (tem_das || tem_recibo || tem_pgdas) {
    documentacao_incompleta_motivo = "Falta a Declaração PGDAS-D validada para apurar o débito.";
  }

  const etapa_apuracao_realizada = pgdasValidada;
  const etapa_documentos_baixados = documentacao_completa;

  let status_cor: ApuracaoStatusCor;
  if (documentacao_completa && etapa_envio_cliente) {
    status_cor = resultado === "com_imposto" ? "verde_claro" : "verde_escuro";
  } else if (documentacao_completa && !etapa_envio_cliente) {
    status_cor = "azul";
  } else if (etapa_importacao_dominio || tem_pgdas || tem_recibo || tem_das) {
    status_cor = "amarelo";
  } else {
    status_cor = "vermelho";
  }

  return {
    resultado,
    documentacao_completa,
    documentacao_incompleta_motivo,
    etapa_apuracao_realizada,
    etapa_documentos_baixados,
    status_cor,
  };
}

export const STATUS_COR_META: Record<
  ApuracaoStatusCor,
  { label: string; dot: string; badge: string; rowBorder: string }
> = {
  verde_claro: {
    label: "Concluída · Com imposto",
    dot: "bg-emerald-400",
    badge: "bg-emerald-100 text-emerald-900 border-emerald-300",
    rowBorder: "border-l-4 border-l-emerald-400",
  },
  verde_escuro: {
    label: "Concluída · Sem imposto",
    dot: "bg-emerald-800",
    badge: "bg-emerald-800 text-emerald-50 border-emerald-900",
    rowBorder: "border-l-4 border-l-emerald-800",
  },
  azul: {
    label: "Pronto · Aguardando envio",
    dot: "bg-blue-500",
    badge: "bg-blue-100 text-blue-900 border-blue-300",
    rowBorder: "border-l-4 border-l-blue-500",
  },
  amarelo: {
    label: "Em andamento / Incompleta",
    dot: "bg-amber-400",
    badge: "bg-amber-100 text-amber-900 border-amber-300",
    rowBorder: "border-l-4 border-l-amber-400",
  },
  vermelho: {
    label: "Não realizada",
    dot: "bg-red-500",
    badge: "bg-red-100 text-red-900 border-red-300",
    rowBorder: "border-l-4 border-l-red-500",
  },
};

export const CANAL_LABEL: Record<CanalEnvio, string> = {
  email: "E-mail",
  onvio: "Onvio",
  whatsapp: "WhatsApp",
};

export async function computeFileHash(file: File | Blob): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function normalizeCompetencia(comp: string): string {
  return comp.length === 7 ? `${comp}-01` : comp;
}

export async function ensureApuracoesCompetencia(competencia: string): Promise<void> {
  const comp = normalizeCompetencia(competencia);
  const [empRes, apRes] = await Promise.all([
    supabase.from("empresas").select("id").eq("status", "ativa"),
    supabase.from("apuracoes_fiscais").select("empresa_id").eq("competencia", comp),
  ]);
  const existing = new Set((apRes.data ?? []).map((a) => a.empresa_id));
  const missing = (empRes.data ?? [])
    .filter((e) => !existing.has(e.id))
    .map((e) => ({
      empresa_id: e.id,
      competencia: comp,
      resultado: "pendente",
      status_cor: "vermelho",
    }));
  if (missing.length > 0) {
    await supabase.from("apuracoes_fiscais").upsert(missing, { onConflict: "empresa_id,competencia", ignoreDuplicates: true });
  }
}

export type UploadedDocInput = {
  tipo: DocType;
  path: string;
  nome: string;
  fileHash: string;
  extraido?: Record<string, unknown> | null;
};

/**
 * Salva documentos sem duplicidade (via hash), registra substituições mantendo histórico
 * e atualiza automaticamente o registro mensal em apuracoes_fiscais.
 */
export async function syncApuracaoFromUpload(params: {
  empresaId: string;
  competencia: string;
  relatorioId: string | null;
  valorDebito: number | null;
  vencimento: string | null;
  uploads: UploadedDocInput[];
}): Promise<{ apuracaoId: string; skippedDuplicates: string[]; replacedDocs: string[]; status: ApuracaoRuleResult }> {
  const comp = normalizeCompetencia(params.competencia);
  const skippedDuplicates: string[] = [];
  const replacedDocs: string[] = [];

  // Buscar documentos ativos existentes para esta empresa + competência
  const { data: existingDocs } = await supabase
    .from("documentos")
    .select("id, tipo, file_hash, nome_arquivo")
    .eq("empresa_id", params.empresaId)
    .eq("competencia", comp)
    .eq("ativo", true);

  const activeByType = new Map<string, { id: string; file_hash: string | null; nome_arquivo: string | null }>();
  for (const d of existingDocs ?? []) {
    activeByType.set(d.tipo, { id: d.id, file_hash: d.file_hash, nome_arquivo: d.nome_arquivo });
  }

  const docsToInsert: Array<{
    empresa_id: string;
    relatorio_id: string | null;
    competencia: string;
    tipo: string;
    arquivo: string;
    nome_arquivo: string;
    file_hash: string;
    ativo: boolean;
    extraido: any;
  }> = [];

  for (const u of params.uploads) {
    const prev = activeByType.get(u.tipo);
    if (prev && prev.file_hash === u.fileHash) {
      skippedDuplicates.push(u.nome);
      continue;
    }
    if (prev) {
      await supabase
        .from("documentos")
        .update({ ativo: false, substituido_em: new Date().toISOString() })
        .eq("id", prev.id);
      replacedDocs.push(`${u.tipo.toUpperCase()} (${prev.nome_arquivo ?? "anterior"} → ${u.nome})`);
    }
    docsToInsert.push({
      empresa_id: params.empresaId,
      relatorio_id: params.relatorioId,
      competencia: comp,
      tipo: u.tipo,
      arquivo: u.path,
      nome_arquivo: u.nome,
      file_hash: u.fileHash,
      ativo: true,
      extraido: u.extraido ?? null,
    });
  }

  if (docsToInsert.length > 0) {
    await supabase.from("documentos").insert(docsToInsert);
  }

  // Recarregar tipos ativos após inserção/substituição
  const { data: activeAfter } = await supabase
    .from("documentos")
    .select("tipo")
    .eq("empresa_id", params.empresaId)
    .eq("competencia", comp)
    .eq("ativo", true);

  const activeTypes = new Set((activeAfter ?? []).map((d) => d.tipo));
  const tem_pgdas = activeTypes.has("pgdas");
  const tem_recibo = activeTypes.has("recibo");
  const tem_das = activeTypes.has("das");

  // Buscar apuração existente para preservar checkpoints manuais (etapas 1, 4, 5)
  const { data: currentAp } = await supabase
    .from("apuracoes_fiscais")
    .select("*")
    .eq("empresa_id", params.empresaId)
    .eq("competencia", comp)
    .maybeSingle();

  const valorDebitoFinal = params.valorDebito !== null ? params.valorDebito : (currentAp?.valor_debito ?? null);
  const vencimentoFinal = params.vencimento ?? currentAp?.vencimento ?? null;

  const computed = computeApuracaoStatus({
    tem_pgdas,
    tem_recibo,
    tem_das,
    valor_debito: valorDebitoFinal !== null ? Number(valorDebitoFinal) : null,
    etapa_importacao_dominio: currentAp?.etapa_importacao_dominio ?? false,
    etapa_envio_cliente: currentAp?.etapa_envio_cliente ?? false,
  });

  const nowIso = new Date().toISOString();
  const { data: saved, error: saveErr } = await supabase
    .from("apuracoes_fiscais")
    .upsert(
      {
        empresa_id: params.empresaId,
        competencia: comp,
        relatorio_id: params.relatorioId ?? currentAp?.relatorio_id ?? null,
        tem_pgdas,
        tem_recibo,
        tem_das,
        valor_debito: valorDebitoFinal,
        vencimento: vencimentoFinal,
        resultado: computed.resultado,
        documentacao_completa: computed.documentacao_completa,
        documentacao_incompleta_motivo: computed.documentacao_incompleta_motivo,
        status_cor: computed.status_cor,
        etapa_apuracao_realizada: computed.etapa_apuracao_realizada,
        etapa_apuracao_realizada_em: computed.etapa_apuracao_realizada
          ? (currentAp?.etapa_apuracao_realizada_em ?? nowIso)
          : null,
        etapa_documentos_baixados: computed.etapa_documentos_baixados,
        etapa_documentos_baixados_em: computed.etapa_documentos_baixados
          ? (currentAp?.etapa_documentos_baixados_em ?? nowIso)
          : null,
      },
      { onConflict: "empresa_id,competencia" },
    )
    .select("id")
    .single();

  if (saveErr) throw saveErr;

  await supabase.from("apuracoes_historico").insert({
    apuracao_id: saved.id,
    empresa_id: params.empresaId,
    competencia: comp,
    acao: replacedDocs.length > 0 ? "documentos_substituidos" : "documentos_enviados",
    detalhes: {
      arquivos: params.uploads.map((u) => ({ tipo: u.tipo, nome: u.nome })),
      duplicados_ignorados: skippedDuplicates,
      substituidos: replacedDocs,
      resultado: computed.resultado,
      documentacao_completa: computed.documentacao_completa,
      status_cor: computed.status_cor,
    },
  });

  return { apuracaoId: saved.id, skippedDuplicates, replacedDocs, status: computed };
}