import { describe, expect, it, vi } from "vitest";
import {
  activeFilterCount,
  buildItemsFilterChips,
  defaultFilters,
  filterItems,
  ItemsFilterState,
  sortItems,
  sortLabels,
} from "@/lib/items-filters-utils";
import type { SortItemsOptions } from "@/models/dashboard/consumption";
import { makeItem } from "@/test/factories";

function filters(patch: Partial<ItemsFilterState> = {}): ItemsFilterState {
  return { ...defaultFilters, ...patch };
}

describe("defaultFilters / sortLabels", () => {
  it("não possui filtros ativos por padrão", () => {
    expect(activeFilterCount(defaultFilters)).toBe(0);
  });

  it("possui rótulo para todas as opções de ordenação", () => {
    expect(Object.keys(sortLabels).sort()).toEqual(
      ["alphabetical", "last_consumed", "most_experiences", "most_spent", "recent"]
    );
  });
});

describe("activeFilterCount", () => {
  it("ignora busca só com espaços", () => {
    expect(activeFilterCount(filters({ search: "  " }))).toBe(0);
  });

  it("conta os 4 filtros quando todos estão ativos", () => {
    expect(
      activeFilterCount(filters({ search: "a", type: "SERVICE", category: "cat-1", brand: "Nike" }))
    ).toBe(4);
  });
});

describe("filterItems", () => {
  const cafe = makeItem({
    friendlyName: "Café Torrado",
    systemName: "CAFE_TORRADO",
    brand: "Pilão",
    categoryId: "cat-1",
    categoryName: "Alimentação",
    type: "PRODUCT",
  });
  const corte = makeItem({
    friendlyName: "Corte de cabelo",
    systemName: "CORTE_DE_CABELO",
    brand: "Barbearia X",
    categoryId: "cat-2",
    categoryName: "Beleza",
    type: "SERVICE",
  });
  const data = [cafe, corte];

  it("retorna todos os itens com filtros padrão", () => {
    expect(filterItems(data, defaultFilters)).toEqual(data);
  });

  it.each([
    ["nome", "café"],
    ["systemName", "cafe_torrado"],
    ["marca", "PILÃO"],
    ["categoria", "aliment"],
  ])("busca pelo campo %s", (_campo, search) => {
    expect(filterItems(data, filters({ search }))).toEqual([cafe]);
  });

  it("filtra por tipo", () => {
    expect(filterItems(data, filters({ type: "SERVICE" }))).toEqual([corte]);
  });

  it("filtra por categoria", () => {
    expect(filterItems(data, filters({ category: "cat-1" }))).toEqual([cafe]);
  });

  it("filtra por marca (correspondência exata)", () => {
    expect(filterItems(data, filters({ brand: "Barbearia X" }))).toEqual([corte]);
    expect(filterItems(data, filters({ brand: "barbearia x" }))).toEqual([]);
  });

  it("combina filtros", () => {
    expect(filterItems(data, filters({ type: "PRODUCT", brand: "Barbearia X" }))).toEqual([]);
  });
});

describe("sortItems", () => {
  const a = makeItem({
    id: "a",
    friendlyName: "Banana",
    updatedAt: new Date(2026, 0, 10),
    lastConsumed: "2026-01-05",
    experiences: 2,
    totalSpent: 50,
  });
  const b = makeItem({
    id: "b",
    friendlyName: "Água",
    updatedAt: new Date(2026, 0, 20),
    lastConsumed: null,
    experiences: 5,
    totalSpent: 10,
  });
  const c = makeItem({
    id: "c",
    friendlyName: "abacaxi",
    updatedAt: new Date(2026, 0, 1),
    lastConsumed: "2026-01-12",
    experiences: 1,
    totalSpent: 99,
  });
  const data = [a, b, c];
  const ids = (list: typeof data) => list.map((x) => x.id);

  it.each([
    ["recent", ["b", "a", "c"]],
    ["last_consumed", ["c", "a", "b"]],
    ["most_experiences", ["b", "a", "c"]],
    ["most_spent", ["c", "a", "b"]],
    ["alphabetical", ["c", "b", "a"]],
  ] as const)("ordena por %s", (sort, expected) => {
    expect(ids(sortItems(data, sort))).toEqual(expected);
  });

  it("itens nunca consumidos ficam por último em last_consumed", () => {
    const result = sortItems(data, "last_consumed");
    expect(result[result.length - 1].lastConsumed).toBeNull();
  });

  it("mantém a ordem original para opção desconhecida", () => {
    expect(ids(sortItems(data, "invalida" as SortItemsOptions))).toEqual(["a", "b", "c"]);
  });

  it("não altera o array original", () => {
    sortItems(data, "alphabetical");
    expect(ids(data)).toEqual(["a", "b", "c"]);
  });
});

describe("buildItemsFilterChips", () => {
  const categories = [{ id: "cat-1", name: "Alimentação", type: "PRODUCT" as const }];

  it("não gera chips sem filtros ativos", () => {
    expect(
      buildItemsFilterChips({ filters: defaultFilters, patchFilters: vi.fn(), categories })
    ).toEqual([]);
  });

  it("gera chips de busca, tipo, categoria e marca e limpa cada um", () => {
    const patchFilters = vi.fn();
    const chips = buildItemsFilterChips({
      filters: filters({ search: "café", type: "SERVICE", category: "cat-1", brand: "Nike" }),
      patchFilters,
      categories,
    });

    expect(chips.map((c) => c.label)).toEqual([
      'Busca: "café"',
      "Serviços",
      "Categoria: Alimentação",
      "Marca: Nike",
    ]);

    chips.forEach((chip) => chip.clear());
    expect(patchFilters.mock.calls).toEqual([
      [{ search: "" }],
      [{ type: "ALL" }],
      [{ category: "all" }],
      [{ brand: "all" }],
    ]);
  });

  it("mostra rótulo vazio de categoria quando o id não existe na lista", () => {
    const chips = buildItemsFilterChips({
      filters: filters({ category: "nao-existe" }),
      patchFilters: vi.fn(),
      categories,
    });
    expect(chips.map((c) => c.label)).toEqual(["Categoria: "]);
  });
});
