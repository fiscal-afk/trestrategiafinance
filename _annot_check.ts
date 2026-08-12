import { PDFDocument, PDFName, PDFArray } from "pdf-lib";
const b = await Bun.file("/tmp/pdftest/out.pdf").arrayBuffer();
const d = await PDFDocument.load(b);
const arr = d.getPage(0).node.lookup(PDFName.of("Annots"), PDFArray);
console.log(arr.lookup(0).toString());
