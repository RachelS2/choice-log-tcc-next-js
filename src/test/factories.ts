import type { ReadConsumptionModel } from "@/models/dashboard/consumption";
import type { BasicItemModel, ItemResumeModel } from "@/models/dashboard/items";

/**
 * Fábricas de dados usadas pelos testes unitários.
 * Cada função devolve um objeto válido com valores padrão; passe apenas
 * os campos que importam para o cenário do teste.
 */

let sequence = 0;

type ConsumptionOverrides = Omit<Partial<ReadConsumptionModel>, "item"> & {
  item?: Partial<BasicItemModel>;
};

export function makeConsumption(overrides: ConsumptionOverrides = {}): ReadConsumptionModel {
  sequence += 1;
  const { item, ...rest } = overrides;

  return {
    id: `consumption-${sequence}`,
    date: new Date(2026, 0, 15, 12, 0, 0),
    address: null,
    rating: 4,
    details: null,
    price: 100,
    wouldBuyAgain: true,
    createdAt: new Date(2026, 0, 15, 12, 0, 0),
    updatedAt: new Date(2026, 0, 15, 12, 0, 0),
    wishListItemId: null,
    reason: { id: 1, friendlyName: "Necessidade" },
    influence: { id: 1, friendlyName: "Indicação de amigos" },
    negativeAspects: [],
    item: {
      id: "item-1",
      friendlyName: "Café Torrado",
      brand: "Marca A",
      categoryId: "cat-1",
      categoryName: "Alimentação",
      type: "PRODUCT",
      typeId: 1,
      imageUrl: null,
      ...item,
    },
    ...rest,
  };
}

export function makeItem(overrides: Partial<ItemResumeModel> = {}): ItemResumeModel {
  sequence += 1;

  return {
    id: `item-${sequence}`,
    friendlyName: "Café Torrado",
    systemName: "CAFE_TORRADO",
    brand: "Marca A",
    categoryId: "cat-1",
    categoryName: "Alimentação",
    type: "PRODUCT",
    typeId: 1,
    imageUrl: null,
    experiences: 1,
    totalSpent: 100,
    lastConsumed: null,
    updatedAt: new Date(2026, 0, 15),
    ...overrides,
  };
}
