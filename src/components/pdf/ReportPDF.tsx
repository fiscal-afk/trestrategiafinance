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
    { src: "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfMZg.ttf", fontWeight: 400 },
    { src: "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuGKYMZg.ttf", fontWeight: 600 },
    { src: "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuFuYMZg.ttf", fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((word) => [word]);

const BLACK = "#000000";
const WHITE = "#ffffff";
const GREY = "#6b6b6b";
const GREY_SOFT = "#d9d9d9";
const GREY_BG = "#f4f4f4";

const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 9.5, color: BLACK, backgroundColor: WHITE },

  hero: { backgroundColor: BLACK, paddingHorizontal: 36, paddingTop: 30, paddingBottom: 28, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  heroEyebrow: { fontSize: 7.5, letterSpacing: 2.4, color: "#b3b3b3", textTransform: "uppercase", fontWeight: 600 },
  heroTitle: { fontSize: 24, color: WHITE, marginTop: 12, fontWeight: 700, lineHeight: 1.15 },
  heroMeta: { fontSize: 9, color: "#cccccc", marginTop: 10 },
  heroLogo: { width: 108, height: 42, objectFit: "contain" },

  body: { paddingHorizontal: 36, paddingTop: 28, paddingBottom: 0 },

  sectionTitle: { fontSize: 8, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700, color: BLACK },
  rule: { height: 1, backgroundColor: BLACK, marginTop: 7, marginBottom: 14 },
  section: { marginBottom: 28 },

  cards: { flexDirection: "row", gap: 8 },
  card: { flex: 1, borderWidth: 1, borderColor: GREY_SOFT, padding: 12, minHeight: 88 },
  cardDark: { backgroundColor: BLACK, borderColor: BLACK },
  cardLabel: { fontSize: 6.5, letterSpacing: 1.2, textTransform: "uppercase", color: GREY, fontWeight: 600 },
  cardLabelDark: { color: "#b3b3b3" },
  cardValue: { fontSize: 15, fontWeight: 700, marginTop: 10, color: BLACK },
  cardValueDark: { color: WHITE },
  cardHint: { fontSize: 7.5, color: GREY, marginTop: 7 },
  cardHintDark: { color: "#cccccc" },

  kpiRow: { flexDirection: "row", gap: 10 },
  kpi: { flex: 1, backgroundColor: GREY_BG, padding: 16, minHeight: 72 },
  kpiLabel: { fontSize: 7, letterSpacing: 1.2, textTransform: "uppercase", color: GREY, fontWeight: 600 },
  kpiValue: { fontSize: 16, fontWeight: 700, marginTop: 10 },

  note: { fontSize: 9, color: "#333333", lineHeight: 1.5, marginTop: 14 },

  barsWrap: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", height: 172, gap: 56, paddingTop: 8 },
  barCol: { width: 128, alignItems: "center" },
  barValue: { fontSize: 10, fontWeight: 700, marginBottom: 7 },
  barLabel: { fontSize: 8, color: GREY, marginTop: 9, textTransform: "uppercase", letterSpacing: 0.8 },

  footer: { position: "absolute", left: 36, right: 36, bottom: 30, borderTopWidth: 1, borderTopColor: GREY_SOFT, paddingTop: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footerLogo: { width: 84, height: 30, objectFit: "contain" },
  footerText: { fontSize: 7.5, color: GREY, letterSpacing: 0.8 },
});

export type ReportPDFProps = {
  rel: ReportInput & {
    empresas: { razao_social: string; nome_fantasia?: string | null; cnpj?: string | null };
  };
  origin: string;
};

type Indicador = {
  label: string;
  value: string;
  hint?: string;
  dark?: boolean;
};

function abs(origin: string, url: string) {
  return url.startsWith("http") ? url : `${origin}${url}`;
}

export function ReportPDF({ rel, origin }: ReportPDFProps) {
  const i = buildInsights(rel);
  const razao = rel.empresas.razao_social;
  const fm = rel.faturamento_mensal == null ? null : Number(rel.faturamento_mensal);
  const fa = rel.faturamento_anual == null ? null : Number(rel.faturamento_anual);
  const fant = rel.faturamento_mes_anterior == null ? null : Number(rel.faturamento_mes_anterior);
  const imposto = rel.imposto == null ? null : Number(rel.imposto);
  const aliquota = rel.aliquota == null ? null : Number(rel.aliquota);
  const maxBar = Math.max(fm ?? 0, fant ?? 0, 1);
  const h = (v: number) => Math.max(4, Math.round((v / maxBar) * 122));

  const indicadores: Indicador[] = [];
  if (fm != null) indicadores.push({ label: "Faturamento Mensal", value: brl(fm) });
  if (imposto != null) indicadores.push({ label: "DAS Simples Nacional", value: brl(imposto) });
  if (rel.vencimento) {
    indicadores.push({ label: i.vencimento.label, value: ptDate(rel.vencimento), hint: i.vencimento.detalhe });
  }
  if (aliquota != null) {
    indicadores.push({
      label: "Alíquota Efetiva",
      value: pct(aliquota),
      ...(i.faixaTexto ? { hint: i.faixaTexto } : {}),
      dark: true,
    });
  }

  const temRbt12 = fm != null || fa != null;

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
          {indicadores.length > 0 ? (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Indicadores Financeiros</Text>
              <View style={s.rule} />
              <View style={s.cards}>
                {indicadores.map((indicador) => (
                  <View key={indicador.label} style={[s.card, indicador.dark ? s.cardDark : {}]}>
                    <Text style={[s.cardLabel, indicador.dark ? s.cardLabelDark : {}]}>{indicador.label}</Text>
                    <Text style={[s.cardValue, indicador.dark ? s.cardValueDark : {}]}>{indicador.value}</Text>
                    {indicador.hint ? (
                      <Text style={[s.cardHint, indicador.dark ? s.cardHintDark : {}]}>{indicador.hint}</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* RBT12 */}
          {temRbt12 ? (
            <View style={s.section}>
              <Text style={s.sectionTitle}>Faturamento Acumulado · RBT12</Text>
              <View style={s.rule} />
              <View style={s.kpiRow}>
                {fm != null ? (
                  <View style={s.kpi}>
                    <Text style={s.kpiLabel}>Receita do mês</Text>
                    <Text style={s.kpiValue}>{brl(fm)}</Text>
                  </View>
                ) : null}
                {fa != null ? (
                  <View style={s.kpi}>
                    <Text style={s.kpiLabel}>Receita acumulada 12 meses (RBT12)</Text>
                    <Text style={s.kpiValue}>{brl(fa)}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* COMPARAÇÃO MENSAL */}
          {fm != null && fant != null ? (
            <View style={[s.section, { marginBottom: 0 }]}>
              <Text style={s.sectionTitle}>Comparação Mensal</Text>
              <View style={s.rule} />
              <View style={s.barsWrap}>
                <View style={s.barCol}>
                  <Text style={s.barValue}>{brl(fant)}</Text>
                  <View style={{ width: 94, height: h(fant), backgroundColor: GREY_SOFT }} />
                  <Text style={s.barLabel}>{i.mesAnterior ?? "Anterior"}</Text>
                </View>
                <View style={s.barCol}>
                  <Text style={s.barValue}>{brl(fm)}</Text>
                  <View style={{ width: 94, height: h(fm), backgroundColor: BLACK }} />
                  <Text style={s.barLabel}>{i.mesAtual}</Text>
                </View>
              </View>
              <Text style={s.note}>{i.comparacaoTexto}</Text>
            </View>
          ) : null}
        </View>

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
