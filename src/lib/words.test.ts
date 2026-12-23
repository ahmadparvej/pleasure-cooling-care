import { describe, expect, it } from "vitest";
import { placeLabel, serviceLabel, slotLabel } from "./words";

describe("wording", () => {
    it("writes times one way", () => {
        expect(slotLabel("04:00 PM")).toBe("4:00 pm");
        expect(slotLabel("10:00 AM")).toBe("10:00 am");
    });
    it("does not say the city twice", () => {
        expect(placeLabel("Bareilly", "Bareilly")).toBe("Bareilly");
        expect(placeLabel(" bareilly ", "Bareilly")).toBe("Bareilly");
        expect(placeLabel("Izatnagar", "Bareilly")).toBe("Izatnagar, Bareilly");
    });
    it("names the appliance only when the service does not", () => {
        expect(serviceLabel("Geyser Repair", "GEYSER")).toBe("Geyser Repair");
        expect(serviceLabel("Anti-rust deep clean AC service", "AC")).toBe("Anti-rust deep clean AC service");
        expect(serviceLabel("Gas leak fix & refill", "AC")).toBe("Gas leak fix & refill (Air Conditioner)");
        expect(serviceLabel("AC Repair", "AC", "Split")).toBe("AC Repair (Split)");
        expect(serviceLabel("Gas leak fix & refill", "AC", "Split")).toBe("Gas leak fix & refill (Air Conditioner, Split)");
    });
});
