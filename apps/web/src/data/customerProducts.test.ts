import { describe, expect, it } from "vitest";
import { getCustomerProductTemplate, isCustomerApparelProduct } from "./customerProducts";

describe("customer product templates", () => {
  it("maps published t-shirt products to a customer-facing shirt preview", () => {
    expect(getCustomerProductTemplate("tshirt")).toMatchObject({
      kind: "tee",
      category: "Camisas",
      variantLabel: "TALLA",
      variants: ["XS", "S", "M", "L", "XL", "XXL"],
    });
  });

  it("provides matching customer previews for the new printable products", () => {
    expect(getCustomerProductTemplate("pillow")?.kind).toBe("pillow");
    expect(getCustomerProductTemplate("puzzle")?.kind).toBe("puzzle");
    expect(getCustomerProductTemplate("keychain")?.kind).toBe("keychain");
    expect(getCustomerProductTemplate("photo-plaque")?.kind).toBe("plaque");
    expect(getCustomerProductTemplate("apron")?.kind).toBe("apron");
    expect(getCustomerProductTemplate("cap")?.kind).toBe("cap");
    expect(getCustomerProductTemplate("mousepad")?.kind).toBe("mousepad");
    expect(getCustomerProductTemplate("unsupported")).toBeUndefined();
  });

  it("groups shirts, hoodies, and socks as apparel", () => {
    expect(isCustomerApparelProduct(getCustomerProductTemplate("tshirt")!)).toBe(true);
    expect(isCustomerApparelProduct(getCustomerProductTemplate("hoodie")!)).toBe(true);
    expect(isCustomerApparelProduct(getCustomerProductTemplate("socks")!)).toBe(true);
    expect(isCustomerApparelProduct(getCustomerProductTemplate("mug")!)).toBe(false);
  });
});
