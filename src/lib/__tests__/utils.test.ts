import { describe, expect, it } from "vitest";
import {
  brlDigitsToNumber,
  cn,
  formatBRLFromDigits,
  formatDate,
  formatDateTime,
  formatItemTypeLabel,
  getAvatarColor,
  getDateTime,
  getInfluenceName,
  getInitials,
  getNegativeAspectsNames,
  getReasonName,
  MINIMUM_WAGE,
  toSystemName,
} from "@/lib/utils";

describe("cn", () => {
  it("junta classes e ignora valores falsy", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("resolve conflitos do Tailwind mantendo a última classe", () => {
    expect(cn("p-2 text-sm", "p-4")).toBe("text-sm p-4");
  });

  it("aceita objetos condicionais", () => {
    expect(cn("base", { ativo: true, inativo: false })).toBe("base ativo");
  });
});

describe("getDateTime", () => {
  it("retorna 0 quando a data é nula", () => {
    expect(getDateTime(null)).toBe(0);
  });

  it("retorna o timestamp da data informada", () => {
    expect(getDateTime("2026-01-15T00:00:00.000Z")).toBe(Date.UTC(2026, 0, 15));
  });
});

describe("toSystemName", () => {
  it("remove acentos, coloca em maiúsculas e troca espaços por _", () => {
    expect(toSystemName("Café com Leite")).toBe("CAFE_COM_LEITE");
  });

  it("remove caracteres especiais e colapsa espaços", () => {
    expect(toSystemName("  Pão   &  Cia!  ")).toBe("PAO_CIA");
  });

  it("mantém números", () => {
    expect(toSystemName("iPhone 15 Pro")).toBe("IPHONE_15_PRO");
  });

  it("limita o resultado a 30 caracteres", () => {
    const result = toSystemName("a".repeat(50));
    expect(result).toHaveLength(30);
    expect(result).toBe("A".repeat(30));
  });
});

describe("getInitials", () => {
  it("retorna as iniciais das duas primeiras palavras", () => {
    expect(getInitials("Rachel Silva")).toBe("RS");
    expect(getInitials("Ana Maria Souza")).toBe("AM");
  });

  it("funciona com uma única palavra e letras minúsculas", () => {
    expect(getInitials("rachel")).toBe("R");
  });

  it("ignora espaços repetidos", () => {
    expect(getInitials("  ana   souza ")).toBe("AS");
  });

  it("retorna string vazia para nome vazio", () => {
    expect(getInitials("")).toBe("");
  });
});

describe("getAvatarColor", () => {
  it("é determinístico para o mesmo nome", () => {
    expect(getAvatarColor("Rachel")).toBe(getAvatarColor("Rachel"));
  });

  it("escolhe a cor pela soma dos códigos dos caracteres (mod 8)", () => {
    // "A" = 65 -> 65 % 8 = 1
    expect(getAvatarColor("A")).toBe("from-sky-600 to-sky-700");
    // "" -> soma 0 -> índice 0
    expect(getAvatarColor("")).toBe("from-blue-600 to-blue-700");
  });
});

describe("formatDate / formatDateTime", () => {
  it("formata a data no padrão brasileiro", () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe("05/01/2026");
  });

  it("aceita string ISO", () => {
    const date = new Date(2026, 11, 31, 10, 0);
    expect(formatDate(date.toISOString())).toBe("31/12/2026");
  });

  it("inclui hora e minuto em formatDateTime", () => {
    const result = formatDateTime(new Date(2026, 0, 5, 14, 30));
    expect(result).toContain("05/01/2026");
    expect(result).toContain("14:30");
  });
});

describe("formatBRLFromDigits", () => {
  it.each([
    ["4990", "49,90"],
    ["5", "0,05"],
    ["007", "0,07"],
    ["100", "1,00"],
    ["123456", "1.234,56"],
    ["100000000", "1.000.000,00"],
  ])("formata %s como %s", (digits, expected) => {
    expect(formatBRLFromDigits(digits)).toBe(expected);
  });

  it("ignora caracteres que não são dígitos", () => {
    expect(formatBRLFromDigits("R$ 12,34")).toBe("12,34");
  });

  it("retorna string vazia quando não há dígitos", () => {
    expect(formatBRLFromDigits("")).toBe("");
    expect(formatBRLFromDigits("abc")).toBe("");
  });

  it("limita a entrada a 11 dígitos", () => {
    expect(formatBRLFromDigits("123456789012")).toBe("123.456.789,01");
  });
});

describe("brlDigitsToNumber", () => {
  it("converte centavos para reais", () => {
    expect(brlDigitsToNumber("4990")).toBe(49.9);
    expect(brlDigitsToNumber("R$ 1.234,56")).toBe(1234.56);
  });

  it("retorna 0 quando não há dígitos", () => {
    expect(brlDigitsToNumber("")).toBe(0);
    expect(brlDigitsToNumber("abc")).toBe(0);
  });
});

describe("formatItemTypeLabel", () => {
  it("traduz PRODUCT e SERVICE, ignorando caixa e espaços", () => {
    expect(formatItemTypeLabel("PRODUCT")).toBe("Produto");
    expect(formatItemTypeLabel(" service ")).toBe("Serviço");
  });

  it("devolve o valor normalizado para tipos desconhecidos", () => {
    expect(formatItemTypeLabel("outro")).toBe("OUTRO");
  });

  it("devolve string vazia para null/undefined", () => {
    expect(formatItemTypeLabel(null)).toBe("");
    expect(formatItemTypeLabel()).toBe("");
  });
});

describe("getInfluenceName", () => {
  const influences = [
    { id: 1, friendlyName: "Redes sociais" },
    { id: 2, friendlyName: "Indicação" },
  ];

  it("retorna o nome da influência pelo id", () => {
    expect(getInfluenceName(2, influences)).toBe("Indicação");
  });

  it("lança erro quando o id não existe", () => {
    expect(() => getInfluenceName(99, influences)).toThrow(
      "Influência com ID 99 não encontrada."
    );
  });
});

describe("getReasonName", () => {
  const reasons = [
    { id: 1, friendlyName: "Necessidade" },
    { id: 2, friendlyName: "Impulso" },
  ];

  it("retorna o nome do motivo pelo id", () => {
    expect(getReasonName(1, reasons)).toBe("Necessidade");
  });

  it("lança erro quando o id não existe", () => {
    expect(() => getReasonName(3, reasons)).toThrow(
      "Razao de consumo com ID 3 não encontrada."
    );
  });
});

describe("getNegativeAspectsNames", () => {
  const aspects = [
    { id: 1, friendlyName: "Caro", typeId: 1 },
    { id: 2, friendlyName: "Demorado", typeId: 2 },
    { id: 3, friendlyName: "Baixa qualidade", typeId: 1 },
  ];

  it("retorna somente os aspectos cujos ids foram informados", () => {
    expect(getNegativeAspectsNames([3, 1], aspects)).toEqual([aspects[0], aspects[2]]);
  });

  it("retorna lista vazia quando nenhum id é informado ou encontrado", () => {
    expect(getNegativeAspectsNames([], aspects)).toEqual([]);
    expect(getNegativeAspectsNames([42], aspects)).toEqual([]);
  });
});

describe("MINIMUM_WAGE", () => {
  it("expõe o salário mínimo vigente usado nos insights", () => {
    expect(MINIMUM_WAGE).toEqual({ year: 2026, value: 1621 });
  });
});
