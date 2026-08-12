import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Loader2, FileText } from "lucide-react";
import { toast } from "sonner";
import { brl, pct, ptDate, competenciaRange } from "@/lib/format";
import { TrLogo } from "@/components/TrLogo";
import { buildInsights } from "@/lib/report-insights";
import { buildReportPdf } from "@/lib/build-report-pdf";

export const Route = createFileRoute("/_app/relatorios/$id")({
  head: () => ({
    meta: [
      { title: "Relatório Gerencial — TR Estratégia Empresarial" },
      { name: "description", content: "Relatório gerencial do Simples Nacional com indicadores, RBT12, comparação mensal e situação da guia DAS." },
      { property: "og:title", content: "Relatório Gerencial — TR Estratégia Empresarial" },
      { property: "og:description", content: "Relatório gerencial do Simples Nacional gerado automaticamente a partir dos documentos enviados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [gerando, setGerando] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["relatorio", id],
    queryFn: async () => {
      const [rel, docs] = await Promise.all([
        supabase.from("relatorios").select("*, empresas(*)").eq("id", id).single(),
        (supabase as any).from("documentos").select("tipo, arquivo, nome_arquivo").eq("relatorio_id", id),
      ]);
      if (rel.error) throw rel.error;
      return { rel: rel.data as any, docs: (docs.data ?? []) as Array<{ tipo: string; arquivo: string; nome_arquivo: string }> };
    },
  });

  if (isLoading || !data) return <p className="text-center py-12 text-muted-foreground">Carregando…</p>;

  const relatorio = data.rel;
  const dasDoc = data.docs.find((d) => d.tipo === "das");
  const empresa = relatorio.empresas as { razao_social: string; nome_fantasia: string | null; cnpj?: string };

  const insights = buildInsights(relatorio);
  const fm = Number(relatorio.faturamento_mensal ?? 0);
  const fa = relatorio.faturamento_anual == null ? null : Number(relatorio.faturamento_anual);
  const fant = relatorio.faturamento_mes_anterior == null ? null : Number(relatorio.faturamento_mes_anterior);
  const maxBar = Math.max(fm, fant ?? 0, 1);

  async function gerarPdf() {
    setGerando(true);
    try {
      let dasBytes: ArrayBuffer | null = null;
      if (dasDoc) {
        const { data: file, error } = await supabase.storage.from("documentos").download(dasDoc.arquivo);
        if (error) toast.warning("Guia DAS não pôde ser anexada ao PDF.");
        else dasBytes = await file.arrayBuffer();
      }
      const blob = await buildReportPdf({ rel: relatorio, dasBytes });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Relatorio-TR-${(empresa.nome_fantasia || empresa.razao_social).replace(/[^\w]+/g, "-")}-${relatorio.competencia}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF gerado com sucesso.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 no-print">
        <Button variant="ghost" onClick={() => navigate({ to: "/dashboard" })}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Voltar
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>Imprimir</Button>
          <Button onClick={gerarPdf} disabled={gerando}>
            {gerando ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Gerar PDF {dasDoc ? "(com guia DAS)" : ""}
          </Button>
        </div>
      </div>

      <article id="relatorio-print" className="bg-card border overflow-hidden">
        {/* HERO */}
        <header className="bg-foreground text-background px-8 py-9 lg:px-12 flex items-start justify-between gap-8">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[0.28em] text-background/60 font-semibold">
              Relatório Gerencial · Simples Nacional
            </p>
            <h1 className="text-2xl lg:text-4xl font-semibold mt-3 leading-tight">{empresa.razao_social}</h1>
            <p className="mt-3 text-sm text-background/70">Competência: {competenciaRange(relatorio.competencia)}</p>
            {empresa.cnpj ? <p className="text-sm text-background/70">CNPJ: {empresa.cnpj}</p> : null}
          </div>
          <TrLogo className="shrink-0" invert />
        </header>

        <div className="px-8 lg:px-12 py-8 space-y-9">
          {/* INDICADORES */}
          <section>
            <SectionTitle>Indicadores Financeiros</SectionTitle>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Metric label="Faturamento Mensal" value={brl(fm)} />
              <Metric label="DAS Simples Nacional" value={relatorio.imposto == null ? "Não informado" : brl(relatorio.imposto)} />
              <Metric
                label={insights.vencimento.label}
                value={relatorio.vencimento ? ptDate(relatorio.vencimento) : "Não informado"}
                hint={insights.vencimento.detalhe}
              />
              <Metric
                label="Alíquota Efetiva"
                value={relatorio.aliquota == null ? "Não informado" : pct(relatorio.aliquota)}
                hint={insights.faixaTexto ?? undefined}
                dark
              />
            </div>
          </section>

          {/* RBT12 */}
          <section>
            <SectionTitle>Faturamento Acumulado · RBT12</SectionTitle>
            <div className="grid sm:grid-cols-3 gap-3">
              <Kpi label="Receita do mês" value={brl(fm)} />
              <Kpi label="Receita acumulada 12 meses" value={fa == null ? "Não informado" : brl(fa)} />
              <Kpi label="Participação na base de cálculo" value={insights.participacao == null ? "Não informado" : pct(insights.participacao)} />
            </div>
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{insights.rbt12Texto}</p>
          </section>

          {/* COMPARAÇÃO MENSAL */}
          <section>
            <SectionTitle>Comparação Mensal</SectionTitle>
            <div className="flex items-end gap-10 h-40 pl-1">
              {fant != null && (
                <BarCol label={insights.mesAnterior ?? "Anterior"} value={fant} max={maxBar} />
              )}
              <BarCol label={insights.mesAtual} value={fm} max={maxBar} dark />
            </div>
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{insights.comparacaoTexto}</p>
          </section>

          {/* GUIA DAS */}
          <section>
            <SectionTitle>Guia DAS · Situação</SectionTitle>
            <div className="border border-foreground p-5">
              <div className="grid sm:grid-cols-4 gap-4">
                <Kv k="Competência" v={insights.mesAtual} />
                <Kv k="Valor" v={relatorio.imposto == null ? "Não informado" : brl(relatorio.imposto)} />
                <Kv k="Vencimento" v={relatorio.vencimento ? ptDate(relatorio.vencimento) : "Não informado"} />
                <Kv k="Situação" v={insights.vencimento.detalhe} />
              </div>
              <p className="text-sm text-muted-foreground mt-4 leading-relaxed">{insights.dasTexto}</p>
              {dasDoc ? (
                <div className="mt-5 inline-flex items-center gap-2 bg-foreground text-background text-xs font-semibold tracking-[0.15em] px-5 py-3">
                  <FileText className="h-4 w-4" /> ACESSAR GUIA DAS
                </div>
              ) : (
                <p className="text-xs text-muted-foreground mt-5">A guia DAS não foi disponibilizada nos documentos enviados.</p>
              )}
            </div>
            {dasDoc ? (
              <p className="text-xs text-muted-foreground mt-2 no-print">
                No PDF final, este botão leva diretamente à página da guia DAS anexada.
              </p>
            ) : null}
          </section>
        </div>

        <footer className="px-8 lg:px-12 py-5 border-t flex items-center justify-between gap-4">
          <TrLogo className="opacity-90" invert={false} />
          <p className="text-xs text-muted-foreground tracking-wide">Relatório gerencial · uso interno do cliente</p>
        </footer>
      </article>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="text-[11px] uppercase tracking-[0.2em] font-bold text-foreground">{children}</h2>
      <div className="h-px bg-foreground mt-2" />
    </div>
  );
}

function Metric({ label, value, hint, dark }: { label: string; value: string; hint?: string; dark?: boolean }) {
  return (
    <div className={`p-4 border ${dark ? "bg-foreground border-foreground text-background" : "border-border"}`}>
      <p className={`text-[10px] uppercase tracking-wider font-semibold ${dark ? "text-background/60" : "text-muted-foreground"}`}>{label}</p>
      <p className="text-xl font-semibold mt-2">{value}</p>
      {hint ? <p className={`text-[11px] mt-1 ${dark ? "text-background/70" : "text-muted-foreground"}`}>{hint}</p> : null}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted p-4">
      <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold mt-2">{value}</p>
    </div>
  );
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{k}</p>
      <p className="text-base font-semibold mt-1">{v}</p>
    </div>
  );
}

function BarCol({ label, value, max, dark }: { label: string; value: number; max: number; dark?: boolean }) {
  const h = Math.max(4, Math.round((value / max) * 110));
  return (
    <div className="flex flex-col items-center">
      <span className="text-sm font-semibold mb-2">{brl(value)}</span>
      <div style={{ height: h }} className={`w-24 ${dark ? "bg-foreground" : "bg-muted-foreground/30"}`} />
      <span className="text-xs uppercase tracking-wide text-muted-foreground mt-2">{label}</span>
    </div>
  );
}
