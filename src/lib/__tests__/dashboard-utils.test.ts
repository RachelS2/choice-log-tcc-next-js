import { describe, expect, it } from "vitest";
import {
  calculateAverageRating,
  calculateRepurchaseRate,
  calculateTotalSpent,
} from "@/lib/dashboard-utils";
import { makeConsumption } from "@/test/factories";

describe("calculateAverageRating", () => {
  it("retorna 0 para lista vazia", () => {
    expect(calculateAverageRating([])).toBe(0);
  });

  it("calcula a média das notas", () => {
    const consumptions = [
      makeConsumption({ rating: 5 }),
      makeConsumption({ rating: 4 }),
      makeConsumption({ rating: 2 }),
    ];
    expect(calculateAverageRating(consumptions)).toBeCloseTo(11 / 3);
  });
});

describe("calculateTotalSpent", () => {
  it("retorna 0 para lista vazia", () => {
    expect(calculateTotalSpent([])).toBe(0);
  });

  it("soma os preços", () => {
    const consumptions = [
      makeConsumption({ price: 10.5 }),
      makeConsumption({ price: 20 }),
      makeConsumption({ price: 0 }),
    ];
    expect(calculateTotalSpent(consumptions)).toBe(30.5);
  });
});

describe("calculateRepurchaseRate", () => {
  it("retorna 0 para lista vazia", () => {
    expect(calculateRepurchaseRate([])).toBe(0);
  });

  it("retorna o percentual de consumos com intenção de recompra", () => {
    const consumptions = [
      makeConsumption({ wouldBuyAgain: true }),
      makeConsumption({ wouldBuyAgain: false }),
      makeConsumption({ wouldBuyAgain: true }),
      makeConsumption({ wouldBuyAgain: true }),
    ];
    expect(calculateRepurchaseRate(consumptions)).toBe(75);
  });

  it("retorna 0 quando ninguém compraria novamente e 100 quando todos comprariam", () => {
    expect(calculateRepurchaseRate([makeConsumption({ wouldBuyAgain: false })])).toBe(0);
    expect(calculateRepurchaseRate([makeConsumption({ wouldBuyAgain: true })])).toBe(100);
  });
});
