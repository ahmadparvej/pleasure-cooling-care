import { CATEGORY_LABELS, type ApplianceCategoryValue } from "@/constants/appliances";

// How times, places and services are written, so every screen says them the same way.

// "04:00 PM" -> "4:00 pm", the same style as every other time in the app.
export const slotLabel = (slot: string): string => slot.replace(/^0/, "").toLowerCase();

// "Izatnagar, Bareilly", or just "Bareilly" when the town is the city itself.
export const placeLabel = (town: string, district: string): string =>
    town.trim().toLowerCase() === district.trim().toLowerCase() ? district : `${town}, ${district}`;

const NAMES_IN_USE: Record<ApplianceCategoryValue, RegExp> = {
    AC: /\b(ac|air conditioner)\b/i,
    REFRIGERATOR: /\b(refrigerator|fridge)\b/i,
    WASHING_MACHINE: /\b(washing machine|washer)\b/i,
    GEYSER: /\bgeyser\b/i,
};

// "AC Repair", "AC Repair (Split)" or "Gas leak fix & refill (Air Conditioner)": the appliance is added only when the
// name of the service does not say it already.
export function serviceLabel(serviceType: string, category: ApplianceCategoryValue, subType?: string): string {
    const extra = [NAMES_IN_USE[category].test(serviceType) ? "" : CATEGORY_LABELS[category], subType ?? ""].filter(Boolean).join(", ");
    return extra ? `${serviceType} (${extra})` : serviceType;
}
