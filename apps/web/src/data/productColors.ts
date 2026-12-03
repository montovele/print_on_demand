import type { ProductColorOption } from "../types";

export type { ProductColorOption } from "../types";

export const productVariantColors: ProductColorOption[] = [
  { name: "Blanco", value: "#f7f7f5" },
  { name: "Negro", value: "#292a2d" },
  { name: "Gris", value: "#a9abb0" },
  { name: "Azul marino", value: "#263c5a" },
  { name: "Azul", value: "#3677a8" },
  { name: "Rojo", value: "#d94e54" },
  { name: "Vino", value: "#762f3e" },
  { name: "Verde", value: "#4b8c70" },
  { name: "Oliva", value: "#73805d" },
  { name: "Rosa", value: "#e7a5b1" },
  { name: "Amarillo", value: "#efc75e" },
  { name: "Naranja", value: "#ea813b" },
  { name: "Morado", value: "#76549b" },
  { name: "Café", value: "#795548" },
  { name: "Beige", value: "#d8c6a9" },
  { name: "Turquesa", value: "#38a6a1" },
];

export function getProductVariantColorValue(
  value: string,
  productColors: readonly ProductColorOption[] = [],
): string | undefined {
  const normalized = value.trim().toLowerCase();
  const configuredColor = productVariantColors.find((color) =>
    color.value.toLowerCase() === normalized || color.name.toLowerCase() === normalized,
  );
  if (configuredColor) return configuredColor.value;

  const productColor = productColors.find((color) =>
    color.value.toLowerCase() === normalized || color.name.toLowerCase() === normalized,
  );
  return productColor?.value;
}
