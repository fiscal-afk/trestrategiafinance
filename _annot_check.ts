import { PDFDocument, PDFName } from "pdf-lib";
const b = await Bun.file("/tmp/pdftest/out.pdf").arrayBuffer();
const d = await PDFDocument.load(b);
const annots = d.getPage(0).node.lookup(PDFName.of("Annots"));
console.log(annots?.toString());
