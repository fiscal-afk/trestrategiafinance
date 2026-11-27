import { pdf } from "@react-pdf/renderer";
import { PDFDocument } from "pdf-lib";
import { ReportPDF, type ReportPDFProps } from "@/components/pdf/ReportPDF";
import { createElement } from "react";

/**
 * Gera o PDF final: página 1 = relatório gerencial, páginas seguintes = guia DAS original.
 * O relatório não contém botão ou link para a guia; o anexo original é preservado.
 */
export async function buildReportPdf(opts: {
  rel: ReportPDFProps["rel"];
  dasBytes?: ArrayBuffer | null;
}): Promise<Blob> {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const element = createElement(ReportPDF, { rel: opts.rel, origin });
  const reportBlob = await pdf(element as any).toBlob();
  const reportBytes = await reportBlob.arrayBuffer();

  const out = await PDFDocument.load(reportBytes);

  if (opts.dasBytes) {
    const das = await PDFDocument.load(opts.dasBytes);
    const pages = await out.copyPages(das, das.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }

  const bytes = await out.save();
  return new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
}
