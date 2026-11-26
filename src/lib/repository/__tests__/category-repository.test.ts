import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    category: { findMany: vi.fn() },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { fetchCategoriesRepository } from "@/lib/repository/category-repository";

describe("fetchCategoriesRepository", () => {
  beforeEach(() => {
    prismaMock.category.findMany.mockResolvedValue([
      { id: "cat-1", name: "Alimentação", type: { id: 1, name: "PRODUCT" } },
      { id: "cat-2", name: "Beleza", type: { id: 2, name: "SERVICE" } },
    ]);
  });

  it("busca todas as categorias ordenadas por nome quando o tipo não é informado", async () => {
    await fetchCategoriesRepository();

    expect(prismaMock.category.findMany).toHaveBeenCalledWith({
      where: {},
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    });
  });

  it("filtra pelo nome do tipo quando informado", async () => {
    await fetchCategoriesRepository("SERVICE");

    expect(prismaMock.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { type: { name: "SERVICE" } } })
    );
  });

  it("mapeia o tipo para o nome (ItemTypeEnum)", async () => {
    await expect(fetchCategoriesRepository()).resolves.toEqual([
      { id: "cat-1", name: "Alimentação", type: "PRODUCT" },
      { id: "cat-2", name: "Beleza", type: "SERVICE" },
    ]);
  });

  it("retorna lista vazia quando não há categorias", async () => {
    prismaMock.category.findMany.mockResolvedValue([]);
    await expect(fetchCategoriesRepository()).resolves.toEqual([]);
  });

  it("propaga erros do banco", async () => {
    prismaMock.category.findMany.mockRejectedValue(new Error("db down"));
    await expect(fetchCategoriesRepository()).rejects.toThrow("db down");
  });
});
