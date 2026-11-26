import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  activeFilterCount,
  AnalyticsFilterState,
  buildAnalyticsFilterChips,
  defaultFilters,
  filterAnalyticalConsumptions,
} from "@/lib/analytics-filters-utils";
import { makeConsumption } from "@/test/factories";

function filters(patch: Partial<AnalyticsFilterState> = {}): AnalyticsFilterState {
  return { ...defaultFilters, ...patch };
}

describe("activeFilterCount", () => {
  it("retorna 0 para os filtros padrão", () => {
    expect(activeFilterCount(defaultFilters)).toBe(0);
  });

  it("conta os 5 filtros quando todos estão ativos", () => {
    expect(
      activeFilterCount(
        filters({ type: "PRODUCT", category: "cat-1", period: "1y", reasonId: "1", influenceId: "2" })
      )
    ).toBe(5);
  });
});

describe("filterAnalyticalConsumptions", () => {
  it("retorna todos os consumos com os filtros padrão", () => {
    const data = [makeConsumption(), makeConsumption()];
    expect(filterAnalyticalConsumptions(data, defaultFilters)).toEqual(data);
  });

  describe("período", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 5, 15, 10, 0));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("mantém apenas consumos a partir do início do período", () => {
      const recent = makeConsumption({ date: new Date(2026, 5, 1) });
      const old = makeConsumption({ date: new Date(2026, 3, 1) });

      expect(filterAnalyticalConsumptions([recent, old], filters({ period: "30d" }))).toEqual([recent]);
    });

    describe("período personalizado", () => {
      const before = makeConsumption({ date: new Date(2026, 2, 9, 23, 59) });
      const firstMinute = makeConsumption({ date: new Date(2026, 2, 10, 0, 0) });
      const lastMinute = makeConsumption({ date: new Date(2026, 2, 20, 23, 59) });
      const after = makeConsumption({ date: new Date(2026, 2, 21, 0, 0) });
      const data = [before, firstMinute, lastMinute, after];

      it("inclui o dia inteiro de from e de to", () => {
        const result = filterAnalyticalConsumptions(
          data,
          filters({
            period: "custom",
            from: new Date(2026, 2, 10, 15, 0),
            to: new Date(2026, 2, 20, 8, 0),
          })
        );
        expect(result).toEqual([firstMinute, lastMinute]);
      });

      it("aceita apenas a data inicial", () => {
        const result = filterAnalyticalConsumptions(
          data,
          filters({ period: "custom", from: new Date(2026, 2, 21) })
        );
        expect(result).toEqual([after]);
      });

      it("aceita apenas a data final", () => {
        const result = filterAnalyticalConsumptions(
          data,
          filters({ period: "custom", to: new Date(2026, 2, 9) })
        );
        expect(result).toEqual([before]);
      });

      it("não filtra nada quando nenhuma data foi informada", () => {
        expect(filterAnalyticalConsumptions(data, filters({ period: "custom" }))).toEqual(data);
      });

      it("ignora from/to quando o período não é 'custom'", () => {
        const result = filterAnalyticalConsumptions(
          data,
          filters({ period: "all", from: new Date(2030, 0, 1), to: new Date(2030, 0, 2) })
        );
        expect(result).toEqual(data);
      });
    });
  });

  it("filtra por tipo", () => {
    const product = makeConsumption({ item: { type: "PRODUCT" } });
    const service = makeConsumption({ item: { type: "SERVICE" } });
    expect(filterAnalyticalConsumptions([product, service], filters({ type: "SERVICE" }))).toEqual([service]);
  });

  it("filtra por categoria", () => {
    const a = makeConsumption({ item: { categoryId: "cat-1" } });
    const b = makeConsumption({ item: { categoryId: "cat-2" } });
    expect(filterAnalyticalConsumptions([a, b], filters({ category: "cat-1" }))).toEqual([a]);
  });

  it("filtra por motivo e influência", () => {
    const a = makeConsumption({
      reason: { id: 1, friendlyName: "Necessidade" },
      influence: { id: 1, friendlyName: "Redes sociais" },
    });
    const b = makeConsumption({
      reason: { id: 2, friendlyName: "Impulso" },
      influence: { id: 2, friendlyName: "Indicação" },
    });

    expect(filterAnalyticalConsumptions([a, b], filters({ reasonId: "2" }))).toEqual([b]);
    expect(filterAnalyticalConsumptions([a, b], filters({ influenceId: "1" }))).toEqual([a]);
    expect(filterAnalyticalConsumptions([a, b], filters({ reasonId: "1", influenceId: "2" }))).toEqual([]);
  });
});

describe("buildAnalyticsFilterChips", () => {
  const params = {
    categories: [{ id: "cat-1", name: "Alimentação", type: "PRODUCT" as const }],
    consumptionInfluences: [{ id: 2, friendlyName: "Indicação" }],
    consumptionReasons: [{ id: 1, friendlyName: "Necessidade" }],
  };

  it("não gera chips sem filtros ativos", () => {
    expect(
      buildAnalyticsFilterChips({ ...params, filters: defaultFilters, patchFilters: vi.fn() })
    ).toEqual([]);
  });

  it("gera os chips na ordem tipo, categoria, período, influência, motivo", () => {
    const patchFilters = vi.fn();
    const chips = buildAnalyticsFilterChips({
      ...params,
      filters: filters({ type: "PRODUCT", category: "cat-1", period: "6m", influenceId: "2", reasonId: "1" }),
      patchFilters,
    });

    expect(chips.map((c) => c.label)).toEqual([
      "Produtos",
      "Categoria: Alimentação",
      "Últimos 6 meses",
      "Influência: Indicação",
      "Motivo: Necessidade",
    ]);

    chips.forEach((chip) => chip.clear());
    expect(patchFilters.mock.calls).toEqual([
      [{ type: "ALL" }],
      [{ category: "all" }],
      [{ period: "all", from: undefined, to: undefined }],
      [{ influenceId: "all" }],
      [{ reasonId: "all" }],
    ]);
  });
});
