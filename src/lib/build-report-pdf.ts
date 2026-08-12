import { pdf } from "@react-pdf/renderer";
import { PDFDocument, PDFName, PDFNumber, PDFArray } from "pdf-lib";
import { ReportPDF, DAS_BUTTON_RECT, type ReportPDFProps } from "@/components/pdf/ReportPDF";
import { createElement } from "react";

/**
 * Gera o PDF final: página 1 = relatório gerencial, páginas seguintes = guia DAS original.
 * O botão "ACESSAR GUIA DAS" recebe um link INTERNO (destino = 1ª página do DAS),
 * portanto funciona depois de baixado, sem depender de URL externa.
 */
export async function buildReportPdf(opts: {
  rel: ReportPDFProps["rel"];
  dasBytes?: ArrayBuffer | null;
}): Promise<Blob> {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const hasDas = !!opts.dasBytes;

  const element = createElement(ReportPDF, { rel: opts.rel, hasDas, origin });
  const reportBlob = await pdf(element as any).toBlob();
  const reportBytes = await reportBlob.arrayBuffer();

  const out = await PDFDocument.load(reportBytes);

  if (opts.dasBytes) {
    const das = await PDFDocument.load(opts.dasBytes);
    const pages = await out.copyPages(das, das.getPageIndices());
    pages.forEach((p) => out.addPage(p));

    const first = out.getPage(0);
    const target = out.getPage(1);

    const dest = out.context.obj([target.ref, PDFName.of("XYZ"), PDFNumber.of(0), PDFNumber.of(target.getHeight()), PDFNumber.of(0)]);
    const annot = out.context.register(
      out.context.obj({
        Type: PDFName.of("Annot"),
        Subtype: PDFName.of("Link"),
        Rect: [DAS_BUTTON_RECT.x1, DAS_BUTTON_RECT.y1, DAS_BUTTON_RECT.x2, DAS_BUTTON_RECT.y2],
        Border: [0, 0, 0],
        F: 4,
        Dest: dest,
      }),
    );

    const existing = first.node.lookup(PDFName.of("Annots"), PDFArray);
    if (existing) existing.push(annot);
    else first.node.set(PDFName.of("Annots"), out.context.obj([annot]));
  }

  const bytes = await out.save();
  return new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
}
