import { describe, expect, it } from "vitest";
import {
  buildAnalyticsInsights,
  calculateBrandEvaluationInsight,
} from "@/lib/analytics-insights-utils";
import { MINIMUM_WAGE } from "@/lib/utils";
import { makeConsumption } from "@/test/factories";

function brand(name: string, rating: number, wouldBuyAgain = true) {
  return makeConsumption({ rating, wouldBuyAgain, item: { brand: name } });
}

describe("calculateBrandEvaluationInsight", () => {
  it("retorna null quando há menos de duas marcas", () => {
    expect(calculateBrandEvaluationInsight([])).toBeNull();
    expect(calculateBrandEvaluationInsight([brand("Nike", 5), brand("Nike", 3)])).toBeNull();
  });

  it("identifica a melhor e a pior marca", () => {
    const result = calculateBrandEvaluationInsight([
      brand("Nike", 5),
      brand("Nike", 4),
      brand("Adidas", 3),
      brand("Puma", 1, false),
    ]);

    expect(result?.best).toEqual({
      status: "RESULT",
      brands: [{ brand: "Nike", averageRating: 4.5, repurchaseRate: 100, experiences: 2 }],
    });
    expect(result?.worst).toEqual({
      status: "RESULT",
      brands: [{ brand: "Puma", averageRating: 1, repurchaseRate: 0, experiences: 1 }],
    });
  });

  it("usa a taxa de recompra como critério de desempate", () => {
    const result = calculateBrandEvaluationInsight([
      brand("Nike", 4, true),
      brand("Adidas", 4, false),
    ]);

    expect(result?.best.brands.map((b) => b.brand)).toEqual(["Nike"]);
    expect(result?.worst.brands.map((b) => b.brand)).toEqual(["Adidas"]);
  });

  it("marca empate (TIE) quando nota e recompra são iguais", () => {
    const result = calculateBrandEvaluationInsight([
      brand("Nike", 5),
      brand("Adidas", 5),
      brand("Puma", 2, false),
    ]);

    expect(result?.best.status).toBe("TIE");
    expect(result?.best.brands.map((b) => b.brand).sort()).toEqual(["Adidas", "Nike"]);
    expect(result?.worst.status).toBe("RESULT");
  });

  it("quando todas as marcas empatam, melhor e pior são o mesmo empate", () => {
    const result = calculateBrandEvaluationInsight([brand("Nike", 3), brand("Adidas", 3)]);

    expect(result?.best.status).toBe("TIE");
    expect(result?.worst.status).toBe("TIE");
    expect(result?.best.brands).toHaveLength(2);
    expect(result?.worst.brands).toHaveLength(2);
  });
});

describe("buildAnalyticsInsights", () => {
  describe("mostReliableInfluence", () => {
    it("retorna null quando nenhuma influência tem ao menos 2 experiências", () => {
      const result = buildAnalyticsInsights([
        makeConsumption({ influence: { id: 1, friendlyName: "Redes sociais" } }),
        makeConsumption({ influence: { id: 2, friendlyName: "Indicação" } }),
      ]);
      expect(result.mostReliableInfluence).toBeNull();
    });

    it("escolhe a influência com maior nota média entre as que têm 2+ experiências", () => {
      const redes = { id: 1, friendlyName: "Redes sociais" };
      const indicacao = { id: 2, friendlyName: "Indicação" };
      const anuncio = { id: 3, friendlyName: "Anúncio" };

      const result = buildAnalyticsInsights([
        makeConsumption({ influence: redes, rating: 3 }),
        makeConsumption({ influence: redes, rating: 3 }),
        makeConsumption({ influence: indicacao, rating: 5, wouldBuyAgain: true }),
        makeConsumption({ influence: indicacao, rating: 4, wouldBuyAgain: false }),
        // nota maior, mas com apenas 1 experiência: deve ser ignorada
        makeConsumption({ influence: anuncio, rating: 5 }),
      ]);

      expect(result.mostReliableInfluence).toEqual({
        influence: "Indicação",
        averageRating: 4.5,
        repurchaseRate: 50,
        experiences: 2,
      });
    });

    it("desempata pela taxa de recompra", () => {
      const a = { id: 1, friendlyName: "A" };
      const b = { id: 2, friendlyName: "B" };

      const result = buildAnalyticsInsights([
        makeConsumption({ influence: a, rating: 4, wouldBuyAgain: false }),
        makeConsumption({ influence: a, rating: 4, wouldBuyAgain: true }),
        makeConsumption({ influence: b, rating: 4, wouldBuyAgain: true }),
        makeConsumption({ influence: b, rating: 4, wouldBuyAgain: true }),
      ]);

      expect(result.mostReliableInfluence?.influence).toBe("B");
    });
  });

  describe("mostConsumedItem", () => {
    it("retorna o item com mais experiências", () => {
      const result = buildAnalyticsInsights([
        makeConsumption({ price: 10, item: { id: "i1", friendlyName: "Café", brand: "Pilão" } }),
        makeConsumption({ price: 15, item: { id: "i1", friendlyName: "Café", brand: "Pilão" } }),
        makeConsumption({ price: 500, item: { id: "i2", friendlyName: "Tênis", brand: "Nike" } }),
      ]);

      expect(result.mostConsumedItem).toEqual({
        itemId: "i1",
        itemName: "Café",
        brand: "Pilão",
        experiences: 2,
        totalSpent: 25,
      });
    });

    it("desempata pelo total gasto", () => {
      const result = buildAnalyticsInsights([
        makeConsumption({ price: 10, item: { id: "i1" } }),
        makeConsumption({ price: 90, item: { id: "i2" } }),
      ]);
      expect(result.mostConsumedItem).toMatchObject({ itemId: "i2", totalSpent: 90 });
    });

    it("retorna null quando não há consumos", () => {
      expect(buildAnalyticsInsights([]).mostConsumedItem).toBeNull();
    });
  });

  describe("minimumWagesSpent", () => {
    it("converte o gasto total em salários mínimos", () => {
      const result = buildAnalyticsInsights([
        makeConsumption({ price: MINIMUM_WAGE.value }),
        makeConsumption({ price: MINIMUM_WAGE.value / 2 }),
      ]);

      expect(result.minimumWagesSpent.totalSpent).toBe(MINIMUM_WAGE.value * 1.5);
      expect(result.minimumWagesSpent.equivalentMinimumWages).toBeCloseTo(1.5);
    });

    it("retorna zero quando não há consumos", () => {
      expect(buildAnalyticsInsights([]).minimumWagesSpent).toEqual({
        totalSpent: 0,
        equivalentMinimumWages: 0,
      });
    });
  });

  it("inclui a avaliação de marcas", () => {
    const result = buildAnalyticsInsights([brand("Nike", 5), brand("Adidas", 1)]);
    expect(result.brandEvaluation?.best.brands[0].brand).toBe("Nike");
  });
});
