import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { storefrontDesignerProductTypes } from "../src/modules/products/bulk-publication.js";
import { config } from "../src/config.js";

const prisma = new PrismaClient();
const exampleRatings = [5, 4, 5];

async function seedStorefrontFeedback() {
  const tenantId = config.STOREFRONT_TENANT_ID;
  if (!tenantId) {
    throw new Error("Configura STOREFRONT_TENANT_ID para agregar reseñas de demostración.");
  }

  const tenant = await prisma.tenant.findFirst({
    where: { id: tenantId, status: "active" },
    select: { id: true },
  });
  if (!tenant) {
    throw new Error("La tienda configurada no existe o está inactiva.");
  }

  const products = await prisma.product.findMany({
    where: {
      tenantId: tenant.id,
      status: "published",
      fulfillmentMode: "in_house",
      productType: { in: [...storefrontDesignerProductTypes] },
    },
    select: { id: true, name: true },
  });

  for (const product of products) {
    for (const [index, rating] of exampleRatings.entries()) {
      const authorName = `Ejemplo demo ${index + 1}`;
      const title = `Reseña de demostración · ${index + 1}`;
      const body = `Ejemplo para ${product.name}. Este contenido es de demostración y no corresponde a una compra real.`;
      const idSuffix = createHash("sha256")
        .update(`${tenant.id}:${product.id}:${index + 1}`)
        .digest("hex")
        .slice(0, 32);

      await prisma.storefrontReview.upsert({
        where: { id: `demo-apparel-review-${idSuffix}` },
        create: {
          id: `demo-apparel-review-${idSuffix}`,
          tenantId: tenant.id,
          productExternalId: product.id,
          authorName,
          rating,
          title,
          body,
        },
        update: {},
      });
    }
  }

  console.log(`Reseñas de demostración verificadas para ${products.length} productos personalizables publicados.`);
}

seedStorefrontFeedback()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
