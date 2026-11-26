import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, PrismaClientKnownRequestError } = vi.hoisted(() => {
  class PrismaClientKnownRequestError extends Error {
    code: string;
    constructor(message: string, { code }: { code: string }) {
      super(message);
      this.code = code;
    }
  }

  return {
    PrismaClientKnownRequestError,
    prismaMock: {
      item: {
        findMany: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      itemType: { findMany: vi.fn() },
    },
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
// O cliente gerado do Prisma é substituído: só precisamos da classe de erro.
vi.mock("../../../../generated/prisma", () => ({
  Prisma: { PrismaClientKnownRequestError },
}));

import {
  deleteItemRepository,
  fetchItemBasicInfoRepository,
  fetchItemResumeRepository,
  fetchItemTypesRepository,
  postItemRepository,
  updateItemRepository,
} from "@/lib/repository/item-repository";
import type { PostItemModel } from "@/models/dashboard/items";

const USER_ID = "user-1";
const UPDATED_AT = new Date(2026, 0, 20);

function prismaItemRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "item-1",
    friendlyName: "Café Torrado",
    systemName: "CAFE_TORRADO",
    brand: "Pilão",
    imageUrl: null,
    updatedAt: UPDATED_AT,
    category: {
      id: "cat-1",
      name: "Alimentação",
      typeId: 1,
      type: { id: 1, name: "PRODUCT" },
    },
    consumptions: [],
    ...overrides,
  };
}

describe("fetchItemBasicInfoRepository", () => {
  beforeEach(() => {
    prismaMock.item.findMany.mockResolvedValue([prismaItemRow()]);
  });

  it("filtra apenas pelo usuário quando não há outros parâmetros", async () => {
    await fetchItemBasicInfoRepository(USER_ID);
    expect(prismaMock.item.findMany.mock.calls[0][0].where).toEqual({ userId: USER_ID });
  });

  it("adiciona filtros de tipo e de item quando informados", async () => {
    await fetchItemBasicInfoRepository(USER_ID, "SERVICE", "item-9");
    expect(prismaMock.item.findMany.mock.calls[0][0].where).toEqual({
      userId: USER_ID,
      id: "item-9",
      category: { type: { name: "SERVICE" } },
    });
  });

  it("mapeia para BasicItemModel", async () => {
    await expect(fetchItemBasicInfoRepository(USER_ID)).resolves.toEqual([
      {
        id: "item-1",
        typeId: 1,
        friendlyName: "Café Torrado",
        categoryName: "Alimentação",
        categoryId: "cat-1",
        brand: "Pilão",
        type: "PRODUCT",
        category: "Alimentação",
        imageUrl: null,
      },
    ]);
  });
});

describe("fetchItemResumeRepository", () => {
  it("aplica os mesmos filtros e inclui consumos ordenados por criação desc", async () => {
    prismaMock.item.findMany.mockResolvedValue([]);
    await fetchItemResumeRepository(USER_ID, "PRODUCT", "item-1");

    const args = prismaMock.item.findMany.mock.calls[0][0];
    expect(args.where).toEqual({
      userId: USER_ID,
      id: "item-1",
      category: { type: { name: "PRODUCT" } },
    });
    expect(args.include.consumptions).toEqual({ orderBy: { createdAt: "desc" } });
  });

  it("calcula experiências, total gasto e data do último consumo", async () => {
    prismaMock.item.findMany.mockResolvedValue([
      prismaItemRow({
        consumptions: [
          { price: 30, createdAt: new Date("2026-03-10T15:00:00.000Z") },
          { price: null, createdAt: new Date("2026-02-01T15:00:00.000Z") },
          { price: 20.5, createdAt: new Date("2026-01-05T15:00:00.000Z") },
        ],
      }),
    ]);

    const [item] = await fetchItemResumeRepository(USER_ID);

    expect(item).toEqual({
      id: "item-1",
      friendlyName: "Café Torrado",
      systemName: "CAFE_TORRADO",
      categoryName: "Alimentação",
      categoryId: "cat-1",
      brand: "Pilão",
      type: "PRODUCT",
      typeId: 1,
      category: "Alimentação",
      imageUrl: null,
      experiences: 3,
      totalSpent: 50.5,
      updatedAt: UPDATED_AT,
      lastConsumed: "2026-03-10",
    });
  });

  it("retorna lastConsumed nulo e totais zerados para item sem consumos", async () => {
    prismaMock.item.findMany.mockResolvedValue([prismaItemRow()]);
    const [item] = await fetchItemResumeRepository(USER_ID);

    expect(item.experiences).toBe(0);
    expect(item.totalSpent).toBe(0);
    expect(item.lastConsumed).toBeNull();
  });
});

describe("postItemRepository", () => {
  const newItem: PostItemModel = {
    friendlyName: "Pão de Açúcar",
    brand: "Padaria",
    categoryId: "cat-1",
    imageUrl: "https://img/pao.png",
  };

  it("cria o item gerando o systemName e conectando categoria e usuário", async () => {
    prismaMock.item.create.mockResolvedValue(
      prismaItemRow({ id: "novo", friendlyName: "Pão de Açúcar", systemName: "PAO_DE_ACUCAR", brand: "Padaria" })
    );

    await postItemRepository(newItem, USER_ID);

    expect(prismaMock.item.create).toHaveBeenCalledWith({
      data: {
        friendlyName: "Pão de Açúcar",
        systemName: "PAO_DE_ACUCAR",
        brand: "Padaria",
        category: { connect: { id: "cat-1" } },
        imageUrl: "https://img/pao.png",
        user: { connect: { id: USER_ID } },
      },
      include: { category: { include: { type: true } } },
    });
  });

  it("devolve sucesso com o resumo do item recém-criado", async () => {
    prismaMock.item.create.mockResolvedValue(
      prismaItemRow({ id: "novo", friendlyName: "Pão de Açúcar", systemName: "PAO_DE_ACUCAR", brand: "Padaria" })
    );

    await expect(postItemRepository(newItem, USER_ID)).resolves.toEqual({
      success: true,
      error: null,
      data: {
        id: "novo",
        friendlyName: "Pão de Açúcar",
        systemName: "PAO_DE_ACUCAR",
        brand: "Padaria",
        categoryId: "cat-1",
        imageUrl: null,
        type: "PRODUCT",
        typeId: 1,
        experiences: 0,
        lastConsumed: null,
        updatedAt: UPDATED_AT,
        totalSpent: 0,
        categoryName: "Alimentação",
      },
    });
  });

  it("devolve DUPLICATE_ITEM quando o Prisma acusa violação de unicidade (P2002)", async () => {
    prismaMock.item.create.mockRejectedValue(
      new PrismaClientKnownRequestError("Unique constraint failed", { code: "P2002" })
    );

    await expect(postItemRepository(newItem, USER_ID)).resolves.toEqual({
      success: false,
      error: "DUPLICATE_ITEM",
      data: null,
    });
  });

  it("devolve INTERNAL_ERROR e registra no console para outros erros", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.item.create.mockRejectedValue(
      new PrismaClientKnownRequestError("FK violada", { code: "P2003" })
    );

    await expect(postItemRepository(newItem, USER_ID)).resolves.toEqual({
      success: false,
      error: "INTERNAL_ERROR",
      data: null,
    });
    expect(consoleSpy).toHaveBeenCalled();
  });

  it("devolve INTERNAL_ERROR para erros genéricos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.item.create.mockRejectedValue(new Error("timeout"));

    const result = await postItemRepository(newItem, USER_ID);
    expect(result.error).toBe("INTERNAL_ERROR");
  });
});

describe("deleteItemRepository", () => {
  it("exclui pelo id do item e do usuário", async () => {
    prismaMock.item.delete.mockResolvedValue({ id: "item-1" });

    await expect(deleteItemRepository("item-1", USER_ID)).resolves.toEqual({ id: "item-1" });
    expect(prismaMock.item.delete).toHaveBeenCalledWith({
      where: { id: "item-1", userId: USER_ID },
    });
  });
});

describe("updateItemRepository", () => {
  it("atualiza o item e devolve o resumo recarregado", async () => {
    prismaMock.item.update.mockResolvedValue({});
    prismaMock.item.findMany.mockResolvedValue([
      prismaItemRow({ friendlyName: "Café Especial", systemName: "CAFE_ESPECIAL" }),
    ]);

    const result = await updateItemRepository(
      { id: "item-1", friendlyName: "Café Especial", brand: "Pilão", categoryId: "cat-2", imageUrl: null },
      USER_ID
    );

    expect(prismaMock.item.update).toHaveBeenCalledWith({
      where: { id: "item-1", userId: USER_ID },
      data: {
        friendlyName: "Café Especial",
        systemName: "CAFE_ESPECIAL",
        brand: "Pilão",
        imageUrl: null,
        category: { connect: { id: "cat-2" } },
      },
    });
    expect(prismaMock.item.findMany.mock.calls[0][0].where).toEqual({ userId: USER_ID, id: "item-1" });
    expect(result.friendlyName).toBe("Café Especial");
  });
});

describe("fetchItemTypesRepository", () => {
  it("busca os tipos ordenados por nome", async () => {
    prismaMock.itemType.findMany.mockResolvedValue([
      { id: 1, name: "PRODUCT" },
      { id: 2, name: "SERVICE" },
    ]);

    await expect(fetchItemTypesRepository()).resolves.toEqual([
      { id: 1, name: "PRODUCT" },
      { id: 2, name: "SERVICE" },
    ]);
    expect(prismaMock.itemType.findMany).toHaveBeenCalledWith({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  });
});
