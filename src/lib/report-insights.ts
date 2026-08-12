import { brl, pct, ptDate, monthLabel } from "@/lib/format";

/**
 * Motor de interpretação do relatório gerencial.
 * DADOS → VALIDAÇÃO → CÁLCULOS → SITUAÇÃO → NARRATIVA
 * Nunca inventa informação: campos ausentes viram `null` / "Não informado".
 */

export type ReportInput = {
  competencia: string;
  competencia_anterior: string | null;
  faturamento_mensal: number | null;
  faturamento_anual: number | null;
  imposto: number | null;
  aliquota: number | null;
  vencimento: string | null;
  faturamento_mes_anterior: number | null;
  faixa?: string | null;
  anexo?: string | null;
  pago_em?: string | null;
};

export type VencimentoSituacao =
  | { tipo: "pago"; label: string; detalhe: string }
  | { tipo: "hoje"; label: string; detalhe: string }
  | { tipo: "a_vencer"; label: string; detalhe: string; dias: number }
  | { tipo: "vencido"; label: string; detalhe: string; dias: number }
  | { tipo: "sem_info"; label: string; detalhe: string };

export type Insights = {
  mesAtual: string;
  mesAnterior: string | null;
  participacao: number | null;
  vencimento: VencimentoSituacao;
  rbt12Texto: string;
  comparacaoTexto: string;
  crescimento: number | null;
  dasTexto: string;
  faixaTexto: string | null;
};

const DAY = 86400000;

function toDate(d: string | null | undefined) {
  if (!d) return null;
  const dt = new Date(d.length === 10 ? `${d}T00:00:00` : d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function diffDays(target: Date, today = new Date()) {
  const a = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const b = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.round((a - b) / DAY);
}

export function buildInsights(r: ReportInput, today = new Date()): Insights {
  const fm = r.faturamento_mensal == null ? null : Number(r.faturamento_mensal);
  const fa = r.faturamento_anual == null ? null : Number(r.faturamento_anual);
  const imp = r.imposto == null ? null : Number(r.imposto);
  const fant = r.faturamento_mes_anterior == null ? null : Number(r.faturamento_mes_anterior);

  const mesAtual = monthLabel(r.competencia);
  const mesAnterior = r.competencia_anterior ? monthLabel(r.competencia_anterior) : null;

  const participacao = fa != null && fa > 0 && fm != null ? (fm / fa) * 100 : null;

  // ── Situação do vencimento ──────────────────────────────
  let vencimento: VencimentoSituacao;
  const venc = toDate(r.vencimento);
  const pago = toDate(r.pago_em ?? null);
  if (pago) {
    vencimento = { tipo: "pago", label: "DAS pago", detalhe: `Pagamento em ${ptDate(pago)}` };
  } else if (!venc) {
    vencimento = { tipo: "sem_info", label: "Vencimento DAS", detalhe: "Não informado" };
  } else {
    const d = diffDays(venc, today);
    if (d === 0) vencimento = { tipo: "hoje", label: "Vencimento DAS", detalhe: "Vence hoje" };
    else if (d > 0)
      vencimento = { tipo: "a_vencer", label: "Vencimento DAS", detalhe: d === 1 ? "Falta 1 dia" : `Faltam ${d} dias`, dias: d };
    else
      vencimento = {
        tipo: "vencido",
        label: "Vencimento DAS",
        detalhe: -d === 1 ? "Vencido há 1 dia" : `Vencido há ${-d} dias`,
        dias: -d,
      };
  }

  if (imp != null && imp <= 0 && vencimento.tipo !== "pago") {
    vencimento = { tipo: "sem_info", label: "Vencimento DAS", detalhe: "Sem DAS a recolher" };
  }

  // ── RBT12 ───────────────────────────────────────────────
  let rbt12Texto: string;
  if (fa == null || fa <= 0) {
    rbt12Texto = "A receita bruta acumulada dos últimos 12 meses não foi identificada nos documentos enviados.";
  } else if (fm == null || fm <= 0) {
    rbt12Texto = `Não houve receita em ${mesAtual}. O acumulado de ${brl(fa)} refere-se aos períodos anteriores.`;
  } else if (participacao != null && participacao >= 99.5) {
    rbt12Texto =
      "O RBT12 ainda reflete apenas o primeiro mês de atividade com faturamento. A alíquota efetiva tende a ser recalculada conforme novos meses forem incorporados ao acumulado.";
  } else {
    rbt12Texto = `A receita de ${mesAtual} representa ${pct(participacao ?? 0)} da base de cálculo acumulada (RBT12) de ${brl(fa)}, que define a alíquota efetiva do período.`;
  }

  // ── Comparação mensal ───────────────────────────────────
  let crescimento: number | null = null;
  let comparacaoTexto: string;
  if (fant == null) {
    comparacaoTexto = "Não há competência anterior identificada para comparação.";
  } else if (fant > 0 && fm != null && fm > 0) {
    crescimento = ((fm - fant) / fant) * 100;
    if (Math.abs(crescimento) < 1)
      comparacaoTexto = `O faturamento permaneceu estável em relação a ${mesAnterior ?? "competência anterior"} (${pct(Math.abs(crescimento))}).`;
    else if (crescimento > 0)
      comparacaoTexto = `O faturamento apresentou crescimento de ${pct(crescimento)} em relação a ${mesAnterior ?? "competência anterior"}.`;
    else
      comparacaoTexto = `O faturamento apresentou redução de ${pct(Math.abs(crescimento))} em relação a ${mesAnterior ?? "competência anterior"}.`;
  } else if (fant === 0 && fm != null && fm > 0) {
    comparacaoTexto =
      "O período anterior não registrou faturamento. A receita atual representa o início do faturamento identificado.";
  } else if (fant === 0 && (fm == null || fm === 0)) {
    comparacaoTexto = "Não houve faturamento nos dois períodos analisados.";
  } else {
    crescimento = -100;
    comparacaoTexto = "O faturamento apresentou redução de 100% em relação à competência anterior.";
  }

  // ── Guia DAS ────────────────────────────────────────────
  let dasTexto: string;
  if (imp == null || imp <= 0) {
    dasTexto = "Não há DAS a recolher para a competência analisada com base nos documentos enviados.";
  } else if (vencimento.tipo === "pago") {
    dasTexto = `A guia DAS de ${mesAtual} consta como paga.`;
  } else if (vencimento.tipo === "vencido") {
    dasTexto = "A guia DAS encontra-se vencida. Recomenda-se regularizar o pagamento para evitar incidência de encargos.";
  } else if (vencimento.tipo === "sem_info") {
    dasTexto = `A guia DAS de ${mesAtual} está disponível para pagamento. A data de vencimento não foi identificada nos documentos.`;
  } else {
    dasTexto = `A guia DAS referente à competência ${mesAtual} está disponível para pagamento. O vencimento ocorre em ${ptDate(r.vencimento)}.`;
  }

  // ── Faixa / Anexo ───────────────────────────────────────
  let faixaTexto: string | null = null;
  if (r.anexo && r.faixa) faixaTexto = `${r.anexo} — ${r.faixa}`;
  else if (r.faixa) faixaTexto = r.faixa;

  return { mesAtual, mesAnterior, participacao, vencimento, rbt12Texto, comparacaoTexto, crescimento, dasTexto, faixaTexto };
}
