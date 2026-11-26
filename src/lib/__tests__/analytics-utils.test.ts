import { describe, expect, it } from "vitest";
import {
  buildAnalytics,
  calculateExperiencesByCategory,
  calculateSatisfactionByCategory,
  calculateSpendingSatisfactionOverTime,
  filterAnalyticsConsumptions,
} from "@/lib/analytics-utils";
import type { AnalyticsFiltersModel } from "@/models/dashboard/analytics";
import { makeConsumption } from "@/test/factories";

const alimentacao = { categoryId: "cat-1", categoryName: "Alimentação" };
const beleza = { categoryId: "cat-2", categoryName: "Beleza", type: "SERVICE" as const };

describe("calculateExperiencesByCategory", () => {
  it("retorna lista vazia sem consumos", () => {
    expect(calculateExperiencesByCategory([])).toEqual([]);
  });

  it("conta experiências por categoria em ordem decrescente", () => {
    const data = [
      makeConsumption({ item: beleza }),
      makeConsumption({ item: alimentacao }),
      makeConsumption({ item: alimentacao }),
    ];
    expect(calculateExperiencesByCategory(data)).toEqual([
      { category: "Alimentação", value: 2 },
      { category: "Beleza", value: 1 },
    ]);
  });
});

describe("calculateSatisfactionByCategory", () => {
  it("calcula a nota média por categoria em ordem decrescente", () => {
    const data = [
      makeConsumption({ rating: 2, item: alimentacao }),
      makeConsumption({ rating: 4, item: alimentacao }),
      makeConsumption({ rating: 5, item: beleza }),
    ];
    expect(calculateSatisfactionByCategory(data)).toEqual([
      { category: "Beleza", value: 5 },
      { category: "Alimentação", value: 3 },
    ]);
  });
});

describe("filterAnalyticsConsumptions", () => {
  const base: AnalyticsFiltersModel = {
    type: "ALL",
    categoryId: null,
    consumptionDate: { startDate: null, endDate: null },
  };
  const product = makeConsumption({ item: alimentacao });
  const service = makeConsumption({ item: beleza });

  it("não filtra nada com type ALL e categoria nula", () => {
    expect(filterAnalyticsConsumptions([product, service], base)).toEqual([product, service]);
  });

  it("filtra por tipo", () => {
    expect(filterAnalyticsConsumptions([product, service], { ...base, type: "SERVICE" })).toEqual([service]);
  });

  it("filtra por categoria", () => {
    expect(filterAnalyticsConsumptions([product, service], { ...base, categoryId: "cat-1" })).toEqual([product]);
  });
});

describe("calculateSpendingSatisfactionOverTime", () => {
  it("agrupa por dia, ordena cronologicamente e formata como dd/mm", () => {
    const data = [
      makeConsumption({ date: new Date(2026, 0, 20, 9), price: 30, rating: 2 }),
      makeConsumption({ date: new Date(2026, 0, 15, 8), price: 10, rating: 5 }),
      makeConsumption({ date: new Date(2026, 0, 15, 22), price: 20, rating: 3 }),
    ];

    expect(calculateSpendingSatisfactionOverTime(data, "day")).toEqual([
      { period: "15/01", totalSpent: 30, averageRating: 4, experiences: 2 },
      { period: "20/01", totalSpent: 30, averageRating: 2, experiences: 1 },
    ]);
  });

  it("agrupa por mês e ordena cronologicamente", () => {
    const data = [
      makeConsumption({ date: new Date(2026, 1, 3), price: 50, rating: 1 }),
      makeConsumption({ date: new Date(2026, 0, 31), price: 10, rating: 5 }),
      makeConsumption({ date: new Date(2026, 0, 1), price: 20, rating: 4 }),
    ];

    const result = calculateSpendingSatisfactionOverTime(data, "month");

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ totalSpent: 30, averageRating: 4.5, experiences: 2 });
    expect(result[1]).toMatchObject({ totalSpent: 50, averageRating: 1, experiences: 1 });
    expect(result[0].period).toBe(
      new Date(2026, 0, 1).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" })
    );
    expect(result[0].period.toLowerCase()).toContain("jan");
    expect(result[1].period.toLowerCase()).toContain("fev");
  });

  it("retorna lista vazia sem consumos", () => {
    expect(calculateSpendingSatisfactionOverTime([], "day")).toEqual([]);
  });
});

describe("buildAnalytics", () => {
  it("retorna null quando não há consumos", () => {
    expect(buildAnalytics([], "month")).toBeNull();
  });

  describe("com um conjunto de consumos", () => {
    const redes = { id: 1, friendlyName: "Redes sociais" };
    const indicacao = { id: 2, friendlyName: "Indicação" };
    const necessidade = { id: 1, friendlyName: "Necessidade" };
    const impulso = { id: 2, friendlyName: "Impulso" };
    const caro = { id: 1, friendlyName: "Caro", typeId: 1 };
    const demorado = { id: 2, friendlyName: "Demorado", typeId: 1 };

    const c1 = makeConsumption({
      id: "c1",
      price: 100,
      rating: 5,
      wouldBuyAgain: true,
      influence: redes,
      reason: necessidade,
      negativeAspects: [],
      date: new Date(2026, 0, 10),
      item: { ...alimentacao, friendlyName: "Café" },
    });
    const c2 = makeConsumption({
      id: "c2",
      price: 50,
      rating: 3,
      wouldBuyAgain: false,
      influence: redes,
      reason: impulso,
      negativeAspects: [caro],
      date: new Date(2026, 0, 20),
      item: { ...alimentacao, friendlyName: "Pão" },
    });
    const c3 = makeConsumption({
      id: "c3",
      price: 200,
      rating: 2,
      wouldBuyAgain: false,
      influence: indicacao,
      reason: necessidade,
      negativeAspects: [caro, demorado],
      date: new Date(2026, 1, 5),
      item: { ...beleza, friendlyName: "Corte" },
    });
    const c4 = makeConsumption({
      id: "c4",
      price: 50,
      rating: 4,
      wouldBuyAgain: true,
      influence: redes,
      reason: necessidade,
      negativeAspects: [],
      date: new Date(2026, 1, 6),
      item: { ...beleza, friendlyName: "Manicure" },
    });

    const result = buildAnalytics([c1, c2, c3, c4], "month")!;

    it("informa o total de experiências", () => {
      expect(result.totalExperiences).toBe(4);
    });

    it("calcula o percentual de cada influência em ordem decrescente", () => {
      expect(result.influences).toEqual([
        { name: "Redes sociais", value: 75 },
        { name: "Indicação", value: 25 },
      ]);
    });

    it("calcula a satisfação por influência ordenada pela nota", () => {
      expect(result.influenceSatisfaction).toEqual([
        { influence: "Redes sociais", experiences: 3, rating: 4, repurchase: (2 / 3) * 100 },
        { influence: "Indicação", experiences: 1, rating: 2, repurchase: 0 },
      ]);
    });

    it("soma gastos por aspecto negativo (um consumo conta em todos os seus aspectos)", () => {
      expect(result.negativeAspectSpending).toEqual([
        { aspect: "Caro", totalSpent: 250, averageSpent: 125, experiences: 2 },
        { aspect: "Demorado", totalSpent: 200, averageSpent: 200, experiences: 1 },
      ]);
    });

    it("combina gasto, satisfação, experiências e recompra por categoria", () => {
      expect(result.spendingSatisfactionByCategory).toEqual([
        {
          category: "Beleza",
          totalSpent: 250,
          averageRating: 3,
          experiences: 2,
          wouldBuyAgain: 50,
          wouldNotBuyAgain: 50,
        },
        {
          category: "Alimentação",
          totalSpent: 150,
          averageRating: 4,
          experiences: 2,
          wouldBuyAgain: 50,
          wouldNotBuyAgain: 50,
        },
      ]);
    });

    it("calcula o desempenho de cada motivo de consumo", () => {
      expect(result.consumptionReason).toEqual([
        {
          reason: "Necessidade",
          experiences: 3,
          percentage: 75,
          averageRating: 11 / 3,
          repurchaseRate: (2 / 3) * 100,
        },
        {
          reason: "Impulso",
          experiences: 1,
          percentage: 25,
          averageRating: 3,
          repurchaseRate: 0,
        },
      ]);
    });

    it("agrupa gasto e satisfação ao longo do tempo pela granularidade escolhida", () => {
      expect(result.satisfactionOverTime.map(({ totalSpent, averageRating, experiences }) => ({
        totalSpent,
        averageRating,
        experiences,
      }))).toEqual([
        { totalSpent: 150, averageRating: 4, experiences: 2 },
        { totalSpent: 250, averageRating: 3, experiences: 2 },
      ]);
    });

    it("gera um ponto de gasto x satisfação por consumo", () => {
      expect(result.spendingSatisfaction).toEqual([
        { id: "c1", itemName: "Café", category: "Alimentação", price: 100, rating: 5, date: c1.date },
        { id: "c2", itemName: "Pão", category: "Alimentação", price: 50, rating: 3, date: c2.date },
        { id: "c3", itemName: "Corte", category: "Beleza", price: 200, rating: 2, date: c3.date },
        { id: "c4", itemName: "Manicure", category: "Beleza", price: 50, rating: 4, date: c4.date },
      ]);
    });

    it("inclui os insights", () => {
      expect(result.insights.minimumWagesSpent.totalSpent).toBe(400);
      expect(result.insights.mostReliableInfluence?.influence).toBe("Redes sociais");
    });
  });

  it("converte preços em número nos pontos de gasto x satisfação", () => {
    const c = makeConsumption({ price: "19.90" as unknown as number });
    expect(buildAnalytics([c], "day")!.spendingSatisfaction[0].price).toBe(19.9);
  });
});
