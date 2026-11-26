import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  activeFilterCount,
  buildConsumptionFilterChips,
  ConsumptionFilterState,
  defaultFilters,
  filterConsumptions,
  periodStart,
  sortConsumptions,
  sortLabels,
  summarize,
} from "@/lib/consumption-filters-utils";
import { makeConsumption } from "@/test/factories";

// "Hoje" fixo para os testes que dependem de período: 15/06/2026 10:30 (horário local)
const NOW = new Date(2026, 5, 15, 10, 30, 0);

function filters(patch: Partial<ConsumptionFilterState> = {}): ConsumptionFilterState {
  return { ...defaultFilters, ...patch };
}

describe("defaultFilters / sortLabels", () => {
  it("não possui nenhum filtro ativo por padrão", () => {
    expect(activeFilterCount(defaultFilters)).toBe(0);
  });

  it("possui rótulo para todas as opções de ordenação", () => {
    expect(Object.keys(sortLabels).sort()).toEqual(
      ["least_spent", "most_spent", "oldest", "rating_asc", "rating_desc", "recent"]
    );
  });
});

describe("activeFilterCount", () => {
  it("ignora busca composta apenas por espaços", () => {
    expect(activeFilterCount(filters({ search: "   " }))).toBe(0);
  });

  it("conta cada filtro ativo uma vez", () => {
    expect(activeFilterCount(filters({ search: "café", rating: "4" }))).toBe(2);
  });

  it("conta todos os 8 filtros quando todos estão ativos", () => {
    const all = filters({
      search: "x",
      type: "PRODUCT",
      category: "cat-1",
      rating: "5",
      period: "7d",
      buyAgain: "yes",
      reasonId: "1",
      influenceId: "1",
    });
    expect(activeFilterCount(all)).toBe(8);
  });

  it("não conta as datas from/to separadamente do período", () => {
    const f = filters({ period: "custom", from: new Date(), to: new Date() });
    expect(activeFilterCount(f)).toBe(1);
  });
});

describe("periodStart", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["7d", new Date(2026, 5, 8)],
    ["30d", new Date(2026, 4, 16)],
    ["6m", new Date(2025, 11, 15)],
    ["1y", new Date(2025, 5, 15)],
  ] as const)("período %s começa à meia-noite da data correta", (period, expected) => {
    expect(periodStart(period)).toEqual(expected);
  });

  it("retorna null para 'all' e 'custom'", () => {
    expect(periodStart("all")).toBeNull();
    expect(periodStart("custom")).toBeNull();
  });
});

describe("filterConsumptions", () => {
  it("retorna todos os consumos com os filtros padrão", () => {
    const data = [makeConsumption(), makeConsumption()];
    expect(filterConsumptions(data, defaultFilters)).toEqual(data);
  });

  it("não altera o array original", () => {
    const data = [makeConsumption({ rating: 1 }), makeConsumption({ rating: 5 })];
    const copy = [...data];
    filterConsumptions(data, filters({ rating: "5" }));
    expect(data).toEqual(copy);
  });

  describe("busca", () => {
    const cafe = makeConsumption({ item: { friendlyName: "Café Torrado", brand: "Pilão" } });
    const corte = makeConsumption({ item: { friendlyName: "Corte de cabelo", brand: "Barbearia X" } });

    it("busca pelo nome do item sem diferenciar maiúsculas", () => {
      expect(filterConsumptions([cafe, corte], filters({ search: "CAFÉ" }))).toEqual([cafe]);
    });

    it("busca pela marca", () => {
      expect(filterConsumptions([cafe, corte], filters({ search: "barbearia" }))).toEqual([corte]);
    });

    it("ignora espaços nas pontas do termo", () => {
      expect(filterConsumptions([cafe, corte], filters({ search: "  pilão  " }))).toEqual([cafe]);
    });

    it("retorna vazio quando nada corresponde", () => {
      expect(filterConsumptions([cafe, corte], filters({ search: "inexistente" }))).toEqual([]);
    });
  });

  it("filtra por tipo, comparando sem diferenciar maiúsculas", () => {
    const product = makeConsumption({ item: { type: "PRODUCT" } });
    const service = makeConsumption({ item: { type: "service" as "SERVICE" } });

    expect(filterConsumptions([product, service], filters({ type: "SERVICE" }))).toEqual([service]);
    expect(filterConsumptions([product, service], filters({ type: "PRODUCT" }))).toEqual([product]);
  });

  it("filtra por categoria", () => {
    const a = makeConsumption({ item: { categoryId: "cat-1" } });
    const b = makeConsumption({ item: { categoryId: "cat-2" } });
    expect(filterConsumptions([a, b], filters({ category: "cat-2" }))).toEqual([b]);
  });

  it("filtra por nota mínima (maior ou igual)", () => {
    const data = [1, 2, 3, 4, 5].map((rating) => makeConsumption({ rating }));
    const result = filterConsumptions(data, filters({ rating: "4" }));
    expect(result.map((c) => c.rating)).toEqual([4, 5]);
  });

  describe("período", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(NOW);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("mantém apenas consumos dentro dos últimos 7 dias (início do dia incluso)", () => {
      const inicio = makeConsumption({ date: new Date(2026, 5, 8, 0, 0, 0) });
      const antes = makeConsumption({ date: new Date(2026, 5, 7, 23, 59, 59) });
      const hoje = makeConsumption({ date: new Date(2026, 5, 15, 9, 0) });

      const result = filterConsumptions([inicio, antes, hoje], filters({ period: "7d" }));
      expect(result).toEqual([inicio, hoje]);
    });

    it("no período personalizado inclui o dia inteiro de from e de to", () => {
      const before = makeConsumption({ date: new Date(2026, 2, 9, 23, 59) });
      const firstMinute = makeConsumption({ date: new Date(2026, 2, 10, 0, 0) });
      const lastMinute = makeConsumption({ date: new Date(2026, 2, 20, 23, 59) });
      const after = makeConsumption({ date: new Date(2026, 2, 21, 0, 0) });

      const result = filterConsumptions(
        [before, firstMinute, lastMinute, after],
        filters({
          period: "custom",
          from: new Date(2026, 2, 10, 15, 0),
          to: new Date(2026, 2, 20, 8, 0),
        })
      );

      expect(result).toEqual([firstMinute, lastMinute]);
    });

    it("no período personalizado aceita apenas a data inicial", () => {
      const old = makeConsumption({ date: new Date(2025, 0, 1) });
      const recent = makeConsumption({ date: new Date(2026, 5, 1) });

      const result = filterConsumptions(
        [old, recent],
        filters({ period: "custom", from: new Date(2026, 0, 1) })
      );
      expect(result).toEqual([recent]);
    });

    it("ignora from/to quando o período não é 'custom'", () => {
      const old = makeConsumption({ date: new Date(2020, 0, 1) });
      const result = filterConsumptions(
        [old],
        filters({ period: "all", from: new Date(2026, 0, 1), to: new Date(2026, 0, 2) })
      );
      expect(result).toEqual([old]);
    });

    it("aceita datas no formato string", () => {
      const c = makeConsumption({
        date: new Date(2026, 5, 14).toISOString() as unknown as Date,
      });
      expect(filterConsumptions([c], filters({ period: "7d" }))).toEqual([c]);
    });
  });

  it("filtra por intenção de recompra", () => {
    const yes = makeConsumption({ wouldBuyAgain: true });
    const no = makeConsumption({ wouldBuyAgain: false });

    expect(filterConsumptions([yes, no], filters({ buyAgain: "yes" }))).toEqual([yes]);
    expect(filterConsumptions([yes, no], filters({ buyAgain: "no" }))).toEqual([no]);
  });

  it("filtra por motivo e por influência", () => {
    const a = makeConsumption({
      reason: { id: 1, friendlyName: "Necessidade" },
      influence: { id: 10, friendlyName: "Redes sociais" },
    });
    const b = makeConsumption({
      reason: { id: 2, friendlyName: "Impulso" },
      influence: { id: 20, friendlyName: "Indicação" },
    });

    expect(filterConsumptions([a, b], filters({ reasonId: "2" }))).toEqual([b]);
    expect(filterConsumptions([a, b], filters({ influenceId: "10" }))).toEqual([a]);
  });

  it("combina vários filtros (todos precisam ser satisfeitos)", () => {
    const match = makeConsumption({ rating: 5, wouldBuyAgain: true, item: { brand: "Nike" } });
    const lowRating = makeConsumption({ rating: 2, wouldBuyAgain: true, item: { brand: "Nike" } });
    const noRepurchase = makeConsumption({ rating: 5, wouldBuyAgain: false, item: { brand: "Nike" } });
    const otherBrand = makeConsumption({ rating: 5, wouldBuyAgain: true, item: { brand: "Adidas" } });

    const result = filterConsumptions(
      [match, lowRating, noRepurchase, otherBrand],
      filters({ search: "nike", rating: "4", buyAgain: "yes" })
    );
    expect(result).toEqual([match]);
  });
});

describe("sortConsumptions", () => {
  const a = makeConsumption({ id: "a", rating: 3, price: 50, date: new Date(2026, 0, 10) });
  const b = makeConsumption({ id: "b", rating: 5, price: 10, date: new Date(2026, 0, 20) });
  const c = makeConsumption({ id: "c", rating: 1, price: 99, date: new Date(2026, 0, 1) });
  const data = [a, b, c];
  const ids = (list: typeof data) => list.map((x) => x.id);

  it.each([
    ["recent", ["b", "a", "c"]],
    ["oldest", ["c", "a", "b"]],
    ["rating_desc", ["b", "a", "c"]],
    ["rating_asc", ["c", "a", "b"]],
    ["most_spent", ["c", "a", "b"]],
    ["least_spent", ["b", "a", "c"]],
  ] as const)("ordena por %s", (sort, expected) => {
    expect(ids(sortConsumptions(data, sort))).toEqual(expected);
  });

  it("não altera o array original", () => {
    sortConsumptions(data, "rating_desc");
    expect(ids(data)).toEqual(["a", "b", "c"]);
  });
});

describe("summarize", () => {
  it("retorna valores zerados e buyAgainPct nulo para lista vazia", () => {
    expect(summarize([])).toEqual({ total: 0, avg: 0, totalSpent: 0, buyAgainPct: null });
  });

  it("calcula total, média, gasto total e % de recompra arredondado", () => {
    const data = [
      makeConsumption({ rating: 5, price: 10, wouldBuyAgain: true }),
      makeConsumption({ rating: 4, price: 20, wouldBuyAgain: true }),
      makeConsumption({ rating: 1, price: 30.5, wouldBuyAgain: false }),
    ];

    expect(summarize(data)).toEqual({
      total: 3,
      avg: 10 / 3,
      totalSpent: 60.5,
      buyAgainPct: 67,
    });
  });

  it("desconsidera respostas nulas no cálculo da recompra", () => {
    const data = [
      makeConsumption({ wouldBuyAgain: true }),
      makeConsumption({ wouldBuyAgain: null as unknown as boolean }),
    ];
    expect(summarize(data).buyAgainPct).toBe(100);
  });
});

describe("buildConsumptionFilterChips", () => {
  const categories = [{ id: "cat-1", name: "Alimentação", type: "PRODUCT" as const }];
  const consumptionReasons = [{ id: 1, friendlyName: "Necessidade" }];
  const consumptionInfluences = [{ id: 2, friendlyName: "Indicação" }];

  it("não gera chips quando não há filtros ativos", () => {
    const chips = buildConsumptionFilterChips({
      filters: defaultFilters,
      patchFilters: vi.fn(),
      categories,
      consumptionReasons,
      consumptionInfluences,
    });
    expect(chips).toEqual([]);
  });

  it("gera um chip por filtro ativo, na ordem esperada, com os rótulos corretos", () => {
    const chips = buildConsumptionFilterChips({
      filters: filters({
        search: " café ",
        type: "PRODUCT",
        category: "cat-1",
        rating: "4",
        period: "30d",
        buyAgain: "yes",
        reasonId: "1",
        influenceId: "2",
      }),
      patchFilters: vi.fn(),
      categories,
      consumptionReasons,
      consumptionInfluences,
    });

    expect(chips.map((chip) => chip.label)).toEqual([
      'Busca: "café"',
      "Produtos",
      "Categoria: Alimentação",
      "4 estrelas ou mais",
      "Últimos 30 dias",
      "Compraria novamente: Sim",
      "Motivo: Necessidade",
      "Influência: Indicação",
    ]);
  });

  it("cada chip limpa somente o seu próprio filtro", () => {
    const patchFilters = vi.fn();
    const chips = buildConsumptionFilterChips({
      filters: filters({ search: "x", period: "custom", buyAgain: "no", rating: "5", type: "SERVICE" }),
      patchFilters,
      categories,
      consumptionReasons,
      consumptionInfluences,
    });

    expect(chips.map((c) => c.label)).toEqual([
      'Busca: "x"',
      "Serviços",
      "5 estrelas",
      "Período personalizado",
      "Compraria novamente: Não",
    ]);

    chips.forEach((chip) => chip.clear());

    expect(patchFilters.mock.calls).toEqual([
      [{ search: "" }],
      [{ type: "ALL" }],
      [{ rating: "all" }],
      [{ period: "all", from: undefined, to: undefined }],
      [{ buyAgain: "all" }],
    ]);
  });
});
