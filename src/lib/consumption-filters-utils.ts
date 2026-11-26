import { TypeFilter } from "@/app/dashboard/items/page";
import { ConsumptionSummaryModel, ReadConsumptionModel, SortConsumptionsOptions, SortItemsOptions } from "@/models/dashboard/consumption";

export type RatingFilter = "all" | "5" | "4" | "3" | "2" | "1";
export type PeriodFilter = "all" | "7d" | "30d" | "6m" | "1y" | "custom";
export type BuyAgainFilter = "all" | "yes" | "no";
import { ActiveFilterChip } from "@/components/ui/choicelog-chips";
import { ConsumptionReasonModel, ConsumptionInfluenceModel } from "@/models/dashboard/consumption";
import { createCategoryChip, createConsumptionInfluenceChip, createConsumptionReasonChip, createCustomPeriodChip, createRatingsChip, createSearchChip, createTypeChip, createWouldBuyAgainChip } from "./chips-utils";
import { CategoryModel } from "@/models/dashboard/items";

export interface ConsumptionFilterState {
    search: string;
    type: TypeFilter;
    category: string; // "all" | category name
    rating: RatingFilter;
    period: PeriodFilter;
    from: Date | undefined;
    to: Date | undefined;
    buyAgain: BuyAgainFilter;
    reasonId: string; // "all" | id
    influenceId: string; // "all" | id
}

export const defaultFilters: ConsumptionFilterState = {
    search: "",
    type: "ALL",
    category: "all",
    rating: "all",
    period: "all",
    from: undefined,
    to: undefined,
    buyAgain: "all",
    reasonId: "all",
    influenceId: "all",
};

export const sortLabels: Record<SortConsumptionsOptions, string> = {
    recent: "Mais recentes",
    oldest: "Mais antigos",
    rating_desc: "Maior avaliação",
    rating_asc: "Menor avaliação",
    most_spent: "Maior preço",
    least_spent: "Menor preço",
};

export function activeFilterCount(f: ConsumptionFilterState) {
    let n = 0;
    if (f.search.trim()) n += 1;
    if (f.type !== "ALL") n += 1;
    if (f.category !== "all") n += 1;
    if (f.rating !== "all") n += 1;
    if (f.period !== "all") n += 1;
    if (f.buyAgain !== "all") n += 1;
    if (f.reasonId !== "all") n += 1;
    if (f.influenceId !== "all") n += 1;
    return n;
}

export function periodStart(period: PeriodFilter): Date | null {
    const now = new Date();
    const d = new Date(now);

    d.setHours(0, 0, 0, 0);

    switch (period) {
        case "7d":
            d.setDate(d.getDate() - 7);
            return d;

        case "30d":
            d.setDate(d.getDate() - 30);
            return d;

        case "6m":
            d.setMonth(d.getMonth() - 6);
            return d;

        case "1y":
            d.setFullYear(d.getFullYear() - 1);
            return d;

        default:
            return null;
    }
}

export function startOfDay(date: Date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
}

export function endOfDay(date: Date) {
    const result = new Date(date);
    result.setHours(23, 59, 59, 999);
    return result;
}

export function filterConsumptions(
    data: ReadConsumptionModel[],
    f: ConsumptionFilterState,
) {
    const q = f.search.trim().toLowerCase();

    const start = periodStart(f.period);

    const customFrom =
        f.period === "custom" && f.from
            ? startOfDay(f.from)
            : null;

    const customTo =
        f.period === "custom" && f.to
            ? endOfDay(f.to)
            : null;

    return data.filter((c) => {
        // Search
        if (q) {
            const haystack = `
        ${c.item.friendlyName}
        ${c.item.brand ?? ""}
      `.toLowerCase();

            if (!haystack.includes(q)) {
                return false;
            }
        }

        // Type
        if (
            f.type !== "ALL" &&
            c.item.type.toUpperCase() !== f.type
        ) {
            return false;
        }

        // Category
        if (
            f.category !== "all" &&
            String(c.item.categoryId) !== f.category
        ) {
            return false;
        }

        // Rating
        if (
            f.rating !== "all" &&
            c.rating < Number(f.rating)
        ) {
            return false;
        }

        // Period
        const date = new Date(c.date);

        if (start && date < start) {
            return false;
        }

        if (customFrom && date < customFrom) {
            return false;
        }

        if (customTo && date > customTo) {
            return false;
        }

        // Buy again
        if (
            f.buyAgain === "yes" &&
            !c.wouldBuyAgain
        ) {
            return false;
        }

        if (
            f.buyAgain === "no" &&
            c.wouldBuyAgain
        ) {
            return false;
        }

        // Reason
        if (
            f.reasonId !== "all" &&
            String(c.reason.id) !== f.reasonId
        ) {
            return false;
        }

        // Influence
        if (
            f.influenceId !== "all" &&
            String(c.influence.id) !== f.influenceId
        ) {
            return false;
        }

        return true;
    });
}

export function sortConsumptions(data: ReadConsumptionModel[], sort: SortConsumptionsOptions) {
    const out = [...data];
    out.sort((c1, c2) => {

        switch (sort) {
            case "rating_desc":
                return c2.rating - c1.rating;

            case "rating_asc":
                return c1.rating - c2.rating;

            case "most_spent":
                return c2.price - c1.price;

            case "least_spent":
                return c1.price - c2.price;

            case "oldest":
                return +new Date(c1.date) - +new Date(c2.date);

            default: // recent
                return +new Date(c2.date) - +new Date(c1.date);
        }
    });
    return out;
}

export function summarize(data: ReadConsumptionModel[]): ConsumptionSummaryModel {
    const total = data.length;

    const avg = total
        ? data.reduce((sum, consumption) => sum + consumption.rating, 0) / total
        : 0;

    const totalSpent = data.reduce(
        (sum, consumption) => sum + consumption.price,
        0
    );

    const answered = data.filter(
        (c) => c.wouldBuyAgain !== null
    );

    const yes = answered.filter(
        (c) => c.wouldBuyAgain === true
    ).length;

    const buyAgainPct = answered.length
        ? Math.round((yes / answered.length) * 100)
        : null;

    return {
        total,
        avg,
        totalSpent,
        buyAgainPct,
    };
}


interface BuildConsumptionFilterChipsParams {
    filters: ConsumptionFilterState;
    patchFilters: (patch: Partial<ConsumptionFilterState>) => void;
    consumptionReasons: ConsumptionReasonModel[];
    consumptionInfluences: ConsumptionInfluenceModel[];
    categories: CategoryModel[],
}

export function buildConsumptionFilterChips({
    filters,
    patchFilters,
    consumptionReasons,
    consumptionInfluences, categories
}: BuildConsumptionFilterChipsParams): ActiveFilterChip[] {
    return [

        createSearchChip(filters.search, patchFilters),

        createTypeChip(filters.type, patchFilters),

        createCategoryChip(filters.category, patchFilters, categories),

        createRatingsChip(filters.rating, patchFilters),

        createCustomPeriodChip(filters.period, patchFilters),

        createWouldBuyAgainChip(filters.buyAgain, patchFilters),

        createConsumptionReasonChip(filters.reasonId, patchFilters, consumptionReasons),

        createConsumptionInfluenceChip(filters.influenceId, patchFilters, consumptionInfluences),

    ].filter(
        (chip): chip is ActiveFilterChip => chip !== null
    );
}