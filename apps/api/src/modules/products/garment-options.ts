const customerGarmentSizes: Record<string, readonly string[]> = {
  tshirt: ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL", "5XL"],
  hoodie: ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL", "5XL"],
  socks: ["22–24", "25–27", "28–30", "31–33", "34–36"],
  apron: ["Unitalla"],
  cap: ["Unitalla"],
};

export function isCustomerGarmentProductType(productType: string) {
  return Object.prototype.hasOwnProperty.call(customerGarmentSizes, productType);
}

export function isSupportedCustomerGarmentSize(
  productType: string,
  size: string,
  existingSizes: readonly (string | null)[] = [],
) {
  return (customerGarmentSizes[productType]?.includes(size) ?? false)
    || existingSizes.some((existingSize) => existingSize?.trim() === size);
}
