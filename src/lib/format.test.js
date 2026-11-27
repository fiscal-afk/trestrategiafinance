import { describe, test, expect } from "bun:test";
import { competenciaLabel, cnpjFormat } from "./format.ts";

describe("PDF competence from document dates", () => {
  for (const [input, expected] of [
    ["01/01/2026 a 31/01/2026", "Janeiro/2026"],
    ["01/02/2026 a 28/02/2026", "Fevereiro/2026"],
    ["01/03/2026 a 31/03/2026", "Março/2026"],
    ["01/10/2026 a 31/10/2026", "Outubro/2026"],
    ["01/11/2026 a 30/11/2026", "Novembro/2026"],
    ["2026-10-01", "Outubro/2026"],
    ["2026-11", "Novembro/2026"],
    ["2024-02-01", "Fevereiro/2024"],
  ]) {
    test(`${input} retains its actual month and year`, () => {
      expect(competenciaLabel(input)).toBe(expected);
    });
  }
  test("missing competence does not use the current date", () => {
    expect(competenciaLabel("")).toBe("");
  });
});

test("CNPJ receives Brazilian punctuation without changing its digits", () => {
  const original = "22341468000182";
  expect(cnpjFormat(original)).toBe("22.341.468/0001-82");
  expect(cnpjFormat(original).replace(/\D/g, "")).toBe(original);
  expect(cnpjFormat("22.341.468/0001-82")).toBe("22.341.468/0001-82");
});