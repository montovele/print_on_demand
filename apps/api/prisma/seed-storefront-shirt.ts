import { PrismaClient } from "@prisma/client";
import { config } from "../src/config.js";

const prisma = new PrismaClient();
const shirtColors = [
  { name: "Blanco", key: "white" },
  { name: "Negro", key: "black" },
];
const shirtSizes = ["XS", "S", "M", "L", "XL", "XXL"];
const shirtPrice = 349;
const shirtCost = 140;

async function seedStorefrontShirt() {
  const tenantId = config.STOREFRONT_TENANT_ID;
  if (!tenantId) {
    throw new Error("Configura STOREFRONT_TENANT_ID para agregar la camiseta a la tienda.");
  }

  const tenant = await prisma.tenant.findFirst({
    where: { id: tenantId, status: "active" },
    select: { id: true },
  });
  if (!tenant) {
    throw new Error("La tienda configurada no existe o está inactiva.");
  }

  const existingPublishedShirt = await prisma.product.findFirst({
    where: {
      tenantId: tenant.id,
      status: "published",
      fulfillmentMode: "in_house",
      productType: "tshirt",
    },
    select: { id: true },
  });
  if (existingPublishedShirt) {
    console.log("La tienda ya tiene una camiseta publicada; no se modificó ningún producto.");
    return;
  }

  const productId = `printly-storefront-tshirt-${tenant.id}`;
  const existingProduct = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });
  if (existingProduct) {
    console.log("La camiseta inicial ya existe; se dejó sin cambios.");
    return;
  }

  await prisma.product.create({
    data: {
      id: productId,
      tenantId: tenant.id,
      name: "Camiseta clásica personalizada",
      description: "Camiseta de algodón personalizable, disponible en blanco y negro y tallas XS a XXL.",
      status: "published",
      fulfillmentMode: "in_house",
      productType: "tshirt",
      productionMethod: "DTG",
      productionMinutes: 30,
      baseCost: shirtCost,
      salePrice: shirtPrice,
      currency: "MXN",
      designConfig: {
        color: "#f7f7f5",
        text: "",
        textColor: "#252632",
        textColorOptions: ["#252632", "#ffffff"],
        customerDesignerOptions: {
          productColors: true,
          printTextColors: true,
          text: true,
          artwork: true,
          sides: true,
          transform: true,
        },
        defaultProductColor: "Blanco",
        scale: 72,
        x: 50,
        y: 48,
        rotation: 0,
        side: "front",
      },
      variants: {
        create: shirtColors.flatMap((color) => shirtSizes.map((size) => ({
          name: `Camiseta clásica · ${size} · ${color.name}`,
          size,
          color: color.name,
          sku: `TEE-${color.key.toUpperCase()}-${size}`,
          providerCost: shirtCost,
          salePrice: shirtPrice,
          currency: "MXN",
        }))),
      },
    },
  });
  console.log("Se agregó la camiseta clásica a la tienda con 12 variantes.");
}

seedStorefrontShirt()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
