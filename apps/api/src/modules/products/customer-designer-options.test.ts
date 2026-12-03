import { describe, expect, it } from "vitest";
import {
  customerProductColorCatalogSchema,
  customerProductColorsSchema,
  customerDesignerOptionsSchema,
  getCustomerProductColors,
  mergeCustomerDesignerOptions,
} from "./customer-designer-options.js";

const enabledOptions = {
  productColors: true,
  printTextColors: true,
  text: true,
  artwork: true,
  sides: true,
  transform: true,
};

describe("customer designer options", () => {
  it("preserves the rest of the product design config when updating options", () => {
    expect(mergeCustomerDesignerOptions({
      color: "#f7f7f5",
      scale: 72,
      defaultProductColor: "Blanco",
    }, { ...enabledOptions, productColors: false })).toEqual({
      color: "#f7f7f5",
      scale: 72,
      defaultProductColor: "Blanco",
      customerDesignerOptions: { ...enabledOptions, productColors: false },
    });
  });

  it("starts a design config when one does not exist", () => {
    expect(mergeCustomerDesignerOptions(null, enabledOptions)).toEqual({
      customerDesignerOptions: enabledOptions,
    });
  });

  it("persists product colors without replacing the rest of the design config", () => {
    const config = mergeCustomerDesignerOptions({
      color: "#f7f7f5",
      scale: 72,
    }, enabledOptions, [{ name: "Uva", value: "#6f2da8" }], [{ name: "Uva", value: "#6f2da8" }]);
    expect(config).toMatchObject({
      color: "#f7f7f5",
      scale: 72,
      productColorOptions: [{ name: "Uva", value: "#6f2da8" }],
      productColorCatalog: [{ name: "Uva", value: "#6f2da8" }],
    });
    expect(getCustomerProductColors(config)).toEqual([{ name: "Uva", value: "#6f2da8" }]);
  });

  it("rejects duplicate and invalid custom color swatches", () => {
    expect(customerProductColorsSchema.safeParse([
      { name: "Azul", value: "#224466" },
      { name: "azul", value: "#335577" },
    ]).success).toBe(false);
    expect(customerProductColorsSchema.safeParse([
      { name: "Azul", value: "blue" },
    ]).success).toBe(false);
  });

  it("allows an empty custom color catalog after removing all custom swatches", () => {
    expect(customerProductColorCatalogSchema.safeParse([]).success).toBe(true);
  });

  it("requires at least one way for customers to add a design", () => {
    expect(customerDesignerOptionsSchema.safeParse({
      ...enabledOptions,
      text: false,
      artwork: false,
    }).success).toBe(false);
    expect(customerDesignerOptionsSchema.safeParse({
      ...enabledOptions,
      text: false,
    }).success).toBe(true);
  });
});
