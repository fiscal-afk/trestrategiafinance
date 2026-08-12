import { Document, Page, View, Text, Image, StyleSheet, Font } from "@react-pdf/renderer";
import { brl, pct, ptDate, competenciaRange } from "@/lib/format";
import { buildInsights, type ReportInput } from "@/lib/report-insights";
import logoWhite from "@/assets/tr-logo-white.jpeg.asset.json";
import logoBlack from "@/assets/tr-logo.asset.json";

/**
 * Relatório gerencial premium — preto e branco, A4, 1 página.
 * Somente primitivas do @react-pdf/renderer (sem HTML/Recharts).
 */

Font.register({
  family: "Inter",
  fonts: [
    { src: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMa1ZL7.ttf", fontWeight: 400 },
    { src: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMa1Zl7SUc.ttf", fontWeight: 500 },
    { src: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMa1ZL7W0Q5nw.ttf", fontWeight: 600 },
    { src: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMa1ZL7SUc.ttf", fontWeight: 700 },
  ],
});

const BLACK = "#000000";
const WHITE = "#ffffff";
const GREY = "#6b6b6b";
const GREY_SOFT = "#d9d9d9";
const GREY_BG = "#f4f4f4";

/** Página A4 em pontos */
export const PAGE_W = 595.28;
export const PAGE_H = 841.89;
/** Retângulo do botão "ACESSAR GUIA DAS" (coordenadas PDF, origem inferior-esquerda) */
export const DAS_BUTTON_RECT = { x1: 36, y1: 92, x2: 36 + 196, y2: 92 + 34 };

const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 9.5, color: BLACK, backgroundColor: WHITE },

  hero: { backgroundColor: BLACK, paddingHorizontal: 36, paddingTop: 30, paddingBottom: 28, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  heroEyebrow: { fontSize: 7.5, letterSpacing: 2.4, color: "#b3b3b3", textTransform: "uppercase", fontWeight: 600 },
  heroTitle: { fontSize: 22, color: WHITE, marginTop: 12, fontWeight: 700, lineHeight: 1.15 },
  heroMeta: { fontSize: 9, color: "#cccccc", marginTop: 10 },
  heroLogo: { width: 108, height: 42, objectFit: "contain" },

  body: { paddingHorizontal: 36, paddingTop: 22, paddingBottom: 150 },

  sectionTitle: { fontSize: 8, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700, color: BLACK },
  rule: { height: 1, backgroundColor: BLACK, marginTop: 6, marginBottom: 12 },
  section: { marginBottom: 20 },

  cards: { flexDirection: "row", gap: 8 },
  card: { flex: 1, borderWidth: 1, borderColor: GREY_SOFT, padding: 10, minHeight: 66 },
  cardDark: { backgroundColor: BLACK, borderColor: BLACK },
  cardLabel: { fontSize: 6.5, letterSpacing: 1.2, textTransform: "uppercase", color: GREY, fontWeight: 600 },
  cardLabelDark: { color: "#b3b3b3" },
  cardValue: { fontSize: 14, fontWeight: 700, marginTop: 8, color: BLACK },
  cardValueDark: { color: WHITE },
  cardHint: { fontSize: 7.5, color: GREY, marginTop: 5 },
  cardHintDark: { color: "#cccccc" },

  kpiRow: { flexDirection: "row", gap: 8 },
  kpi: { flex: 1, backgroundColor: GREY_BG, padding: 10 },
  kpiLabel: { fontSize: 6.5, letterSpacing: 1.2, textTransform: "uppercase", color: GREY, fontWeight: 600 },
  kpiValue: { fontSize: 13, fontWeight: 700, marginTop: 6 },

  note: { fontSize: 8.5, color: "#333333", lineHeight: 1.5, marginTop: 10 },

  barsWrap: { flexDirection: "row", alignItems: "flex-end", height: 92, gap: 26, paddingLeft: 4 },
  barCol: { width: 96, alignItems: "center" },
  barValue: { fontSize: 8.5, fontWeight: 700, marginBottom: 4 },
  barLabel: { fontSize: 8, color: GREY, marginTop: 6, textTransform: "uppercase", letterSpacing: 0.8 },

  dasBox: { borderWidth: 1, borderColor: BLACK, padding: 14 },
  dasRow: { flexDirection: "row", gap: 24, marginTop: 4 },
  dasKey: { fontSize: 6.5, letterSpacing: 1.2, textTransform: "uppercase", color: GREY, fontWeight: 600 },
  dasVal: { fontSize: 10.5, fontWeight: 700, marginTop: 4 },

  button: { position: "absolute", left: 36, bottom: 92, width: 196, height: 34, backgroundColor: BLACK, alignItems: "center", justifyContent: "center" },
  buttonText: { color: WHITE, fontSize: 9, fontWeight: 700, letterSpacing: 1.6 },
  noButton: { position: "absolute", left: 36, bottom: 96, right: 36 },
  noButtonText: { fontSize: 8.5, color: GREY },

  footer: { position: "absolute", left: 36, right: 36, bottom: 30, borderTopWidth: 1, borderTopColor: GREY_SOFT, paddingTop: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footerLogo: { width: 84, height: 30, objectFit: "contain" },
  footerText: { fontSize: 7.5, color: GREY, letterSpacing: 0.8 },
});

export type ReportPDFProps = {
  rel: ReportInput & {
    empresas: { razao_social: string; nome_fantasia?: string | null; cnpj?: string | null };
  };
  hasDas: boolean;
  origin: string;
};

function abs(origin: string, url: string) {
  return url.startsWith("http") ? url : `${origin}${url}`;
}

export function ReportPDF({ rel, hasDas, origin }: ReportPDFProps) {
  const i = buildInsights(rel);
  const razao = rel.empresas.razao_social;
  const fm = Number(rel.faturamento_mensal ?? 0);
  const fa = rel.faturamento_anual == null ? null : Number(rel.faturamento_anual);
  const fant = rel.faturamento_mes_anterior == null ? null : Number(rel.faturamento_mes_anterior);
  const maxBar = Math.max(fm, fant ?? 0, 1);
  const h = (v: number) => Math.max(3, Math.round((v / maxBar) * 62));

  return (
    <Document title={`Relatório Gerencial — ${razao} — ${rel.competencia}`} author="TR Estratégia Empresarial">
      <Page size="A4" style={s.page}>
        {/* HERO */}
        <View style={s.hero}>
          <View style={{ flex: 1, paddingRight: 16 }}>
            <Text style={s.heroEyebrow}>Relatório Gerencial · Simples Nacional</Text>
            <Text style={s.heroTitle}>{razao}</Text>
            <Text style={s.heroMeta}>Competência: {competenciaRange(rel.competencia)}</Text>
            {rel.empresas.cnpj ? <Text style={s.heroMeta}>CNPJ: {rel.empresas.cnpj}</Text> : null}
          </View>
          <Image style={s.heroLogo} src={abs(origin, logoWhite.url)} />
        </View>

        <View style={s.body}>
          {/* INDICADORES */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Indicadores Financeiros</Text>
            <View style={s.rule} />
            <View style={s.cards}>
              <View style={s.card}>
                <Text style={s.cardLabel}>Faturamento Mensal</Text>
                <Text style={s.cardValue}>{brl(fm)}</Text>
              </View>
              <View style={s.card}>
                <Text style={s.cardLabel}>DAS Simples Nacional</Text>
                <Text style={s.cardValue}>{rel.imposto == null ? "Não informado" : brl(rel.imposto)}</Text>
              </View>
              <View style={s.card}>
                <Text style={s.cardLabel}>{i.vencimento.label}</Text>
                <Text style={s.cardValue}>{rel.vencimento ? ptDate(rel.vencimento) : "Não informado"}</Text>
                <Text style={s.cardHint}>{i.vencimento.detalhe}</Text>
              </View>
              <View style={[s.card, s.cardDark]}>
                <Text style={[s.cardLabel, s.cardLabelDark]}>Alíquota Efetiva</Text>
                <Text style={[s.cardValue, s.cardValueDark]}>{rel.aliquota == null ? "Não informado" : pct(rel.aliquota)}</Text>
                {i.faixaTexto ? <Text style={[s.cardHint, s.cardHintDark]}>{i.faixaTexto}</Text> : null}
              </View>
            </View>
          </View>

          {/* RBT12 */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Faturamento Acumulado · RBT12</Text>
            <View style={s.rule} />
            <View style={s.kpiRow}>
              <View style={s.kpi}>
                <Text style={s.kpiLabel}>Receita do mês</Text>
                <Text style={s.kpiValue}>{brl(fm)}</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.kpiLabel}>Receita acumulada 12 meses</Text>
                <Text style={s.kpiValue}>{fa == null ? "Não informado" : brl(fa)}</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.kpiLabel}>Participação na base de cálculo</Text>
                <Text style={s.kpiValue}>{i.participacao == null ? "Não informado" : pct(i.participacao)}</Text>
              </View>
            </View>
            <Text style={s.note}>{i.rbt12Texto}</Text>
          </View>

          {/* COMPARAÇÃO MENSAL */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Comparação Mensal</Text>
            <View style={s.rule} />
            <View style={s.barsWrap}>
              {fant != null ? (
                <View style={s.barCol}>
                  <Text style={s.barValue}>{brl(fant)}</Text>
                  <View style={{ width: 78, height: h(fant), backgroundColor: GREY_SOFT }} />
                  <Text style={s.barLabel}>{i.mesAnterior ?? "Anterior"}</Text>
                </View>
              ) : null}
              <View style={s.barCol}>
                <Text style={s.barValue}>{brl(fm)}</Text>
                <View style={{ width: 78, height: h(fm), backgroundColor: BLACK }} />
                <Text style={s.barLabel}>{i.mesAtual}</Text>
              </View>
            </View>
            <Text style={s.note}>{i.comparacaoTexto}</Text>
          </View>

          {/* GUIA DAS */}
          <View style={s.section}>
            <Text style={s.sectionTitle}>Guia DAS · Situação</Text>
            <View style={s.rule} />
            <View style={s.dasBox}>
              <View style={s.dasRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.dasKey}>Competência</Text>
                  <Text style={s.dasVal}>{i.mesAtual}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.dasKey}>Valor</Text>
                  <Text style={s.dasVal}>{rel.imposto == null ? "Não informado" : brl(rel.imposto)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.dasKey}>Vencimento</Text>
                  <Text style={s.dasVal}>{rel.vencimento ? ptDate(rel.vencimento) : "Não informado"}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.dasKey}>Situação</Text>
                  <Text style={s.dasVal}>{i.vencimento.detalhe}</Text>
                </View>
              </View>
              <Text style={s.note}>{i.dasTexto}</Text>
            </View>
          </View>
        </View>

        {/* BOTÃO / AVISO */}
        {hasDas ? (
          <View style={s.button}>
            <Text style={s.buttonText}>ACESSAR GUIA DAS</Text>
          </View>
        ) : (
          <View style={s.noButton}>
            <Text style={s.noButtonText}>A guia DAS não foi disponibilizada nos documentos enviados.</Text>
          </View>
        )}

        {/* RODAPÉ */}
        <View style={s.footer}>
          <Image style={s.footerLogo} src={abs(origin, logoBlack.url)} />
          <Text style={s.footerText}>Relatório gerencial · uso interno do cliente</Text>
        </View>
      </Page>
    </Document>
  );
}

export default ReportPDF;
