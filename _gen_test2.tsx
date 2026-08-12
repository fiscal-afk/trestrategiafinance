import { renderToBuffer } from "@react-pdf/renderer";
import { PDFDocument, PDFName, PDFArray, PDFNumber } from "pdf-lib";
import { createElement } from "react";
import { ReportPDF, DAS_BUTTON_RECT } from "@/components/pdf/ReportPDF";

const rel = {
  competencia: "2026-07-01",
  competencia_anterior: "2026-06-01",
  faturamento_mensal: 0,
  faturamento_anual: 1523456.78,
  imposto: 0,
  aliquota: 6,
  vencimento: "2026-07-20",
  faturamento_mes_anterior: 98765.43,
  empresas: { razao_social: "EMPRESA EXEMPLO COMERCIO E SERVICOS LTDA", cnpj: "12.345.678/0001-90" },
};
const buf = await renderToBuffer(createElement(ReportPDF, { rel: rel as any, hasDas: false, origin: "http://localhost:8080" }) as any);
// fake DAS pdf
const das = await PDFDocument.create();
das.addPage().drawText("GUIA DAS ORIGINAL");
das.addPage().drawText("DAS pagina 2");
const out = await PDFDocument.load(buf);
const pages = await out.copyPages(das, das.getPageIndices());
pages.forEach(p => out.addPage(p));
const target = out.getPage(1);
const dest = out.context.obj([target.ref, PDFName.of("XYZ"), PDFNumber.of(0), PDFNumber.of(target.getHeight()), PDFNumber.of(0)]);
const annot = out.context.register(out.context.obj({ Type: PDFName.of("Annot"), Subtype: PDFName.of("Link"), Rect: [DAS_BUTTON_RECT.x1, DAS_BUTTON_RECT.y1, DAS_BUTTON_RECT.x2, DAS_BUTTON_RECT.y2], Border: [0,0,0], F: 4, Dest: dest }));
out.getPage(0).node.set(PDFName.of("Annots"), out.context.obj([annot]));
await Bun.write("/tmp/pdftest/out2.pdf", await out.save());
console.log("ok", out.getPageCount());
