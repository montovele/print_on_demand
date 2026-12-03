import { Prisma } from "@prisma/client";
import { z } from "zod";

export const customerDesignerOptionsSchema = z.object({
  productColors: z.boolean(),
  printTextColors: z.boolean(),
  text: z.boolean(),
  artwork: z.boolean(),
  sides: z.boolean(),
  transform: z.boolean(),
}).strict().refine((options) => options.text || options.artwork, {
  message: "Activa texto o carga de imágenes para permitir diseños de clientes.",
});

export type CustomerDesignerOptions = z.infer<typeof customerDesignerOptionsSchema>;

const productColorArraySchema = z.array(z.object({
  name: z.string().trim().min(1).max(40),
  value: z.string().regex(/^#[0-9a-fA-F]{6}$/),
}).strict()).max(100).superRefine((colors, context) => {
  const names = colors.map((color) => color.name.toLowerCase());
  const values = colors.map((color) => color.value.toLowerCase());
  if (new Set(names).size !== names.length) {
    context.addIssue({ code: "custom", message: "Los nombres de color no se pueden repetir." });
  }
  if (new Set(values).size !== values.length) {
    context.addIssue({ code: "custom", message: "Los colores no se pueden repetir." });
  }
});

export const customerProductColorsSchema = productColorArraySchema.min(1);
export const customerProductColorCatalogSchema = productColorArraySchema;

export type CustomerProductColor = z.infer<typeof customerProductColorsSchema>[number];

export function mergeCustomerDesignerOptions(
  designConfig: Prisma.JsonValue | null,
  options: CustomerDesignerOptions,
  productColors?: CustomerProductColor[],
  productColorCatalog?: CustomerProductColor[],
): Prisma.InputJsonObject {
  const existingConfig = designConfig && typeof designConfig === "object" && !Array.isArray(designConfig)
    ? designConfig
    : {};

  return {
    ...existingConfig,
    customerDesignerOptions: options,
    ...(productColors ? { productColorOptions: productColors } : {}),
    ...(productColorCatalog ? { productColorCatalog } : {}),
  };
}

export function getCustomerProductColors(
  designConfig: Prisma.JsonValue | Prisma.InputJsonObject | null,
): CustomerProductColor[] {
  if (!designConfig || typeof designConfig !== "object" || Array.isArray(designConfig)) return [];
  const parsed = customerProductColorsSchema.safeParse(designConfig.productColorOptions);
  return parsed.success ? parsed.data : [];
}
