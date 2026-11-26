import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    negativeAspect: { findMany: vi.fn() },
    consumptionInfluence: { findMany: vi.fn() },
    consumptionReason: { findMany: vi.fn() },
    consumption: {
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import {
  deleteConsumptionRepository,
  fetchConsumptionInfluenceRepository,
  fetchConsumptionReasonsRepository,
  fetchConsumptionRepository,
  fetchNegativeAspectsRepository,
  postConsumptionRepository,
  updateConsumptionRepository,
} from "@/lib/repository/consumption-repository";
import type { CreateConsumptionModel, EditConsumptionModel } from "@/models/dashboard/consumption";

const USER_ID = "user-1";
const DATE = new Date(2026, 0, 15);

/** Linha no formato devolvido pelo Prisma (com relações aninhadas). */
function prismaConsumptionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "c1",
    date: DATE,
    address: "Rua A, 10",
    rating: 4,
    details: "Bom",
    price: 25.5,
    wouldBuyAgain: true,
    createdAt: DATE,
    updatedAt: DATE,
    wishListItemId: null,
    item: {
      id: "item-1",
      friendlyName: "Café",
      brand: "Pilão",
      imageUrl: null,
      categoryId: "cat-1",
      category: {
        name: "Alimentação",
        type: { id: 1, name: "PRODUCT" },
      },
    },
    reason: { id: 1, friendlyName: "Necessidade" },
    influence: { id: 2, friendlyName: "Indicação" },
    negativeAspects: [
      { negativeAspect: { id: 1, friendlyName: "Caro", typeId: 1 } },
      { negativeAspect: { id: 2, friendlyName: "Demorado", typeId: 1 } },
    ],
    ...overrides,
  };
}

const expectedConsumption = {
  id: "c1",
  date: DATE,
  address: "Rua A, 10",
  rating: 4,
  details: "Bom",
  price: 25.5,
  wouldBuyAgain: true,
  createdAt: DATE,
  updatedAt: DATE,
  wishListItemId: null,
  item: {
    id: "item-1",
    friendlyName: "Café",
    categoryName: "Alimentação",
    categoryId: "cat-1",
    brand: "Pilão",
    type: "PRODUCT",
    typeId: 1,
    imageUrl: null,
  },
  reason: { id: 1, friendlyName: "Necessidade" },
  influence: { id: 2, friendlyName: "Indicação" },
  negativeAspects: [
    { id: 1, friendlyName: "Caro", typeId: 1 },
    { id: 2, friendlyName: "Demorado", typeId: 1 },
  ],
};

describe("fetchNegativeAspectsRepository", () => {
  it("repassa typeId e id para o filtro e devolve o resultado", async () => {
    const aspects = [{ id: 1, friendlyName: "Caro", typeId: 1 }];
    prismaMock.negativeAspect.findMany.mockResolvedValue(aspects);

    await expect(fetchNegativeAspectsRepository(1, 1)).resolves.toBe(aspects);
    expect(prismaMock.negativeAspect.findMany).toHaveBeenCalledWith({
      select: { friendlyName: true, typeId: true, id: true },
      where: { typeId: 1, id: 1 },
    });
  });

  it("sem parâmetros usa filtros indefinidos (traz todos)", async () => {
    prismaMock.negativeAspect.findMany.mockResolvedValue([]);
    await fetchNegativeAspectsRepository();
    expect(prismaMock.negativeAspect.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { typeId: undefined, id: undefined } })
    );
  });
});

describe("fetchConsumptionInfluenceRepository", () => {
  it("busca influências filtrando pelo id", async () => {
    const influences = [{ id: 3, friendlyName: "Redes sociais" }];
    prismaMock.consumptionInfluence.findMany.mockResolvedValue(influences);

    await expect(fetchConsumptionInfluenceRepository(3)).resolves.toBe(influences);
    expect(prismaMock.consumptionInfluence.findMany).toHaveBeenCalledWith({
      select: { friendlyName: true, id: true },
      where: { id: 3 },
    });
  });
});

describe("fetchConsumptionReasonsRepository", () => {
  it("busca motivos filtrando pelo id", async () => {
    const reasons = [{ id: 1, friendlyName: "Necessidade" }];
    prismaMock.consumptionReason.findMany.mockResolvedValue(reasons);

    await expect(fetchConsumptionReasonsRepository()).resolves.toBe(reasons);
    expect(prismaMock.consumptionReason.findMany).toHaveBeenCalledWith({
      select: { friendlyName: true, id: true },
      where: { id: undefined },
    });
  });
});

describe("postConsumptionRepository", () => {
  it("cria o consumo vinculado ao usuário e aos aspectos negativos", async () => {
    prismaMock.consumption.create.mockResolvedValue({});

    const consumption: CreateConsumptionModel = {
      itemId: "item-1",
      date: DATE,
      address: null,
      rating: 5,
      details: "Ótimo",
      reasonId: 1,
      influenceId: 2,
      price: 10,
      wouldBuyAgain: true,
      negativeAspects: [3, 4],
    };

    await postConsumptionRepository(consumption, USER_ID);

    expect(prismaMock.consumption.create).toHaveBeenCalledWith({
      data: {
        itemId: "item-1",
        date: DATE,
        address: null,
        rating: 5,
        details: "Ótimo",
        reasonId: 1,
        influenceId: 2,
        price: 10,
        wouldBuyAgain: true,
        userId: USER_ID,
        negativeAspects: {
          createMany: {
            data: [{ negativeAspectId: 3 }, { negativeAspectId: 4 }],
          },
        },
      },
    });
  });
});

describe("fetchConsumptionRepository", () => {
  beforeEach(() => {
    prismaMock.consumption.findMany.mockResolvedValue([prismaConsumptionRow()]);
  });

  it("filtra pelo usuário e pelo id do consumo, ordenando por data desc", async () => {
    await fetchConsumptionRepository(USER_ID, "c1");

    const args = prismaMock.consumption.findMany.mock.calls[0][0];
    expect(args.where).toEqual({ userId: USER_ID, id: "c1" });
    expect(args.orderBy).toEqual({ date: "desc" });
  });

  it("achata as relações no formato ReadConsumptionModel", async () => {
    await expect(fetchConsumptionRepository(USER_ID)).resolves.toEqual([expectedConsumption]);
  });

  it("converte wouldBuyAgain nulo para false", async () => {
    prismaMock.consumption.findMany.mockResolvedValue([prismaConsumptionRow({ wouldBuyAgain: null })]);
    const [result] = await fetchConsumptionRepository(USER_ID);
    expect(result.wouldBuyAgain).toBe(false);
  });

  it("retorna lista vazia quando o usuário não tem consumos", async () => {
    prismaMock.consumption.findMany.mockResolvedValue([]);
    await expect(fetchConsumptionRepository(USER_ID)).resolves.toEqual([]);
  });
});

describe("updateConsumptionRepository", () => {
  const edit: EditConsumptionModel = {
    consumptionId: "c1",
    negativeAspectIds: [1, 2],
    price: 25.5,
    rating: 4,
    date: DATE,
    wouldBuyAgain: true,
    reasonId: 1,
    influenceId: 2,
    address: "Rua A, 10",
    details: "Bom",
  };

  it("atualiza o consumo do usuário substituindo os aspectos negativos", async () => {
    prismaMock.consumption.update.mockResolvedValue(prismaConsumptionRow());

    await updateConsumptionRepository(USER_ID, edit);

    const args = prismaMock.consumption.update.mock.calls[0][0];
    expect(args.where).toEqual({ id: "c1", userId: USER_ID });
    expect(args.data).toEqual({
      price: 25.5,
      rating: 4,
      date: DATE,
      wouldBuyAgain: true,
      reasonId: 1,
      influenceId: 2,
      address: "Rua A, 10",
      details: "Bom",
      negativeAspects: {
        deleteMany: {},
        createMany: {
          data: [{ negativeAspectId: 1 }, { negativeAspectId: 2 }],
        },
      },
    });
  });

  it("devolve o consumo atualizado já mapeado", async () => {
    prismaMock.consumption.update.mockResolvedValue(prismaConsumptionRow());
    await expect(updateConsumptionRepository(USER_ID, edit)).resolves.toEqual(expectedConsumption);
  });

  it("lança erro quando wouldBuyAgain volta nulo do banco", async () => {
    prismaMock.consumption.update.mockResolvedValue(prismaConsumptionRow({ wouldBuyAgain: null }));
    await expect(updateConsumptionRepository(USER_ID, edit)).rejects.toThrow(
      "Would Buy Again should have been informed."
    );
  });

  it("propaga erro quando o consumo não pertence ao usuário", async () => {
    prismaMock.consumption.update.mockRejectedValue(new Error("Record to update not found."));
    await expect(updateConsumptionRepository("outro", edit)).rejects.toThrow("Record to update not found.");
  });
});

describe("deleteConsumptionRepository", () => {
  it("exclui o consumo pelo id e usuário", async () => {
    prismaMock.consumption.delete.mockResolvedValue({});

    await deleteConsumptionRepository(USER_ID, { consumptionId: "c9" } as EditConsumptionModel);

    expect(prismaMock.consumption.delete).toHaveBeenCalledWith({
      where: { id: "c9", userId: USER_ID },
    });
  });
});
