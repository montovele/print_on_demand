import { describe, expect, it } from "vitest";
import { isCustomerGarmentProductType, isSupportedCustomerGarmentSize } from "./garment-options.js";

describe("customer garment sizes", () => {
  it("accepts commercial apparel and sock sizing", () => {
    expect(isCustomerGarmentProductType("tshirt")).toBe(true);
    expect(isSupportedCustomerGarmentSize("tshirt", "5XL")).toBe(true);
    expect(isSupportedCustomerGarmentSize("socks", "34–36")).toBe(true);
  });

  it("rejects unknown sizes except sizes already present on a product", () => {
    expect(isSupportedCustomerGarmentSize("tshirt", "Extra")).toBe(false);
    expect(isCustomerGarmentProductType("mug")).toBe(false);
    expect(isSupportedCustomerGarmentSize("mug", "11 oz")).toBe(false);
    expect(isSupportedCustomerGarmentSize("tshirt", "Custom", ["Custom"])).toBe(true);
  });
});
