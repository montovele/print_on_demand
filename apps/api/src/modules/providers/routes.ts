import { Router, type RequestHandler } from "express";
import { z } from "zod";
import { config } from "../../config.js";
import { prisma } from "../../database.js";
import { verifyPrintfulToken } from "../../integrations/printful/client.js";
import { encryptSecret } from "../../lib/encryption.js";
import { asyncRoute, assertBody, HttpError, pathParam, requireCsrf } from "../../lib/http.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { getUpsConfigurationStatus } from "../storefront/ups.js";
import { getUpsConfiguration, updateUpsConfiguration } from "../storefront/ups-configuration.js";

const router = Router();
router.use(requireAuth, requireRole("owner", "admin", "editor", "viewer"));

const upsConfigurationSchema = z.object({
  clientId: z.string().trim().min(1).max(255).optional(),
  clientSecret: z.string().trim().min(1).max(4096).optional(),
  accountNumber: z.string().trim().min(1).max(50).optional(),
  clearClientId: z.boolean().default(false),
  clearClientSecret: z.boolean().default(false),
  clearAccountNumber: z.boolean().default(false),
  apiBaseUrl: z.enum(["https://onlinetools.ups.com", "https://wwwcie.ups.com"]),
  shipFromName: z.string().trim().max(160),
  shipFromPhone: z.string().trim().max(30),
  shipFromAddressLine1: z.string().trim().max(191),
  shipFromAddressLine2: z.string().trim().max(191),
  shipFromCity: z.string().trim().max(120),
  shipFromState: z.string().trim().max(120),
  shipFromPostalCode: z.union([z.string().trim().regex(/^\d{5}$/), z.literal("")]),
  shipFromCountryCode: z.string().trim().regex(/^[A-Z]{2}$/),
  packageLengthCm: z.number().positive().max(999),
  packageWidthCm: z.number().positive().max(999),
  packageHeightCm: z.number().positive().max(999),
  packageWeightKg: z.number().positive().max(999),
}).refine((value) => !(value.clientId && value.clearClientId), {
  path: ["clientId"],
  message: "No puedes reemplazar y borrar el Client ID al mismo tiempo.",
}).refine((value) => !(value.clientSecret && value.clearClientSecret), {
  path: ["clientSecret"],
  message: "No puedes reemplazar y borrar el Client Secret al mismo tiempo.",
}).refine((value) => !(value.accountNumber && value.clearAccountNumber), {
  path: ["accountNumber"],
  message: "No puedes reemplazar y borrar el número de cuenta al mismo tiempo.",
});

const requireStorefrontTenant: RequestHandler = (_req, res, next) => {
  if (!config.STOREFRONT_TENANT_ID || res.locals.auth.tenantId !== config.STOREFRONT_TENANT_ID) {
    next(new HttpError(403, "Solo el espacio de trabajo principal puede administrar la cuenta UPS.", "UPS_CONFIGURATION_FORBIDDEN"));
    return;
  }
  next();
};

router.get("/accounts", asyncRoute(async (_req, res) => {
  const accounts = await prisma.providerAccount.findMany({
    where: { tenantId: res.locals.auth.tenantId },
    select: { id: true, providerCode: true, displayName: true, connectionStatus: true, createdAt: true, updatedAt: true },
    orderBy: { createdAt: "asc" },
  });
  res.json({ items: accounts });
}));

router.get("/ups/status", asyncRoute(async (_req, res) => {
  res.json(await getUpsConfigurationStatus());
}));

router.get("/ups/configuration", requireRole("owner", "admin"), requireStorefrontTenant, asyncRoute(async (_req, res) => {
  const settings = await getUpsConfiguration();
  res.json({
    apiBaseUrl: settings.apiBaseUrl,
    shipFromName: settings.shipFromName,
    shipFromPhone: settings.shipFromPhone,
    shipFromAddressLine1: settings.shipFromAddressLine1,
    shipFromAddressLine2: settings.shipFromAddressLine2,
    shipFromCity: settings.shipFromCity,
    shipFromState: settings.shipFromState,
    shipFromPostalCode: settings.shipFromPostalCode,
    shipFromCountryCode: settings.shipFromCountryCode,
    packageLengthCm: settings.packageLengthCm,
    packageWidthCm: settings.packageWidthCm,
    packageHeightCm: settings.packageHeightCm,
    packageWeightKg: settings.packageWeightKg,
    clientIdConfigured: Boolean(settings.clientId),
    clientSecretConfigured: Boolean(settings.clientSecret),
    accountNumberConfigured: Boolean(settings.accountNumber),
  });
}));

router.put("/ups/configuration", requireCsrf, requireRole("owner", "admin"), requireStorefrontTenant, asyncRoute(async (req, res) => {
  const body = assertBody(upsConfigurationSchema, req.body);
  await updateUpsConfiguration(body);
  res.json({ saved: true });
}));

router.post("/printful/connect", requireCsrf, requireRole("owner", "admin"), asyncRoute(async (req, res) => {
  const body = assertBody(z.object({ accessToken: z.string().trim().min(20).max(4096) }), req.body);
  const displayName = await verifyPrintfulToken(body.accessToken);
  const encryptedAccessToken = encryptSecret(body.accessToken);
  const account = await prisma.providerAccount.upsert({
    where: { tenantId_providerCode: { tenantId: res.locals.auth.tenantId, providerCode: "printful" } },
    update: { displayName, encryptedAccessToken, connectionStatus: "connected" },
    create: {
      tenantId: res.locals.auth.tenantId,
      providerCode: "printful",
      displayName,
      encryptedAccessToken,
      connectionStatus: "connected",
    },
    select: { id: true, providerCode: true, displayName: true, connectionStatus: true },
  });
  res.status(201).json(account);
}));

router.delete("/accounts/:id", requireCsrf, requireRole("owner", "admin"), asyncRoute(async (req, res) => {
  const deleted = await prisma.providerAccount.deleteMany({
    where: { id: pathParam(req, "id"), tenantId: res.locals.auth.tenantId },
  });
  if (deleted.count === 0) throw new HttpError(404, "Conexión de proveedor no encontrada.", "PROVIDER_ACCOUNT_NOT_FOUND");
  res.status(204).end();
}));

export default router;
