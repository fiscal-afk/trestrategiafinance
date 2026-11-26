import { describe, expect, it } from "vitest";
import { computeApuracaoStatus } from "./apuracao-rules";

describe("computeApuracaoStatus", () => {
  it("marca vermelho quando nenhuma etapa foi iniciada e não há documentos", () => {
    const res = computeApuracaoStatus({
      tem_pgdas: false,
      tem_recibo: false,
      tem_das: false,
      valor_debito: null,
      etapa_importacao_dominio: false,
      etapa_envio_cliente: false,
    });
    expect(res.resultado).toBe("pendente");
    expect(res.documentacao_completa).toBe(false);
    expect(res.status_cor).toBe("vermelho");
  });

  it("Cenário A: COM IMPOSTO com os 3 documentos prontos e aguardando envio -> azul", () => {
    const res = computeApuracaoStatus({
      tem_pgdas: true,
      tem_recibo: true,
      tem_das: true,
      valor_debito: 1250.5,
      etapa_importacao_dominio: true,
      etapa_envio_cliente: false,
    });
    expect(res.resultado).toBe("com_imposto");
    expect(res.documentacao_completa).toBe(true);
    expect(res.etapa_apuracao_realizada).toBe(true);
    expect(res.etapa_documentos_baixados).toBe(true);
    expect(res.status_cor).toBe("azul");
  });

  it("Cenário A: COM IMPOSTO concluído e enviado ao cliente -> verde_claro", () => {
    const res = computeApuracaoStatus({
      tem_pgdas: true,
      tem_recibo: true,
      tem_das: true,
      valor_debito: 850,
      etapa_importacao_dominio: true,
      etapa_envio_cliente: true,
    });
    expect(res.resultado).toBe("com_imposto");
    expect(res.status_cor).toBe("verde_claro");
  });

  it("Cenário B: SEM IMPOSTO (débito 0 na PGDAS-D) com PGDAS + Recibo e enviado -> verde_escuro", () => {
    const res = computeApuracaoStatus({
      tem_pgdas: true,
      tem_recibo: true,
      tem_das: false,
      valor_debito: 0,
      etapa_importacao_dominio: false,
      etapa_envio_cliente: true,
    });
    expect(res.resultado).toBe("sem_imposto");
    expect(res.documentacao_completa).toBe(true);
    expect(res.status_cor).toBe("verde_escuro");
  });

  it("Débito declarado na PGDAS-D sem guia DAS marca documentação incompleta (amarelo) e nunca sem_imposto", () => {
    const res = computeApuracaoStatus({
      tem_pgdas: true,
      tem_recibo: true,
      tem_das: false,
      valor_debito: 420.0,
      etapa_importacao_dominio: true,
      etapa_envio_cliente: false,
    });
    expect(res.resultado).toBe("com_imposto");
    expect(res.documentacao_completa).toBe(false);
    expect(res.documentacao_incompleta_motivo).toContain("sem guia DAS");
    expect(res.status_cor).toBe("amarelo");
  });
});