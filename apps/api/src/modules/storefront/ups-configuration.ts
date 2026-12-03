import { prisma } from "../../database.js";
import { decryptSecret, encryptSecret } from "../../lib/encryption.js";

const UPS_CONFIGURATION_ID = "global";

export interface UpsConfiguration {
  clientId: string;
  clientSecret: string;
  accountNumber: string;
  apiBaseUrl: string;
  shipFromName: string;
  shipFromPhone: string;
  shipFromAddressLine1: string;
  shipFromAddressLine2: string;
  shipFromCity: string;
  shipFromState: string;
  shipFromPostalCode: string;
  shipFromCountryCode: string;
  packageLengthCm: number;
  packageWidthCm: number;
  packageHeightCm: number;
  packageWeightKg: number;
  packageDimensionsConfigured: boolean;
}

export interface UpsConfigurationUpdate {
  clientId?: string | undefined;
  clientSecret?: string | undefined;
  accountNumber?: string | undefined;
  clearClientId: boolean;
  clearClientSecret: boolean;
  clearAccountNumber: boolean;
  apiBaseUrl: string;
  shipFromName: string;
  shipFromPhone: string;
  shipFromAddressLine1: string;
  shipFromAddressLine2: string;
  shipFromCity: string;
  shipFromState: string;
  shipFromPostalCode: string;
  shipFromCountryCode: string;
  packageLengthCm: number;
  packageWidthCm: number;
  packageHeightCm: number;
  packageWeightKg: number;
}

export async function getUpsConfiguration(): Promise<UpsConfiguration> {
  const saved = await prisma.upsConfiguration.findUnique({ where: { id: UPS_CONFIGURATION_ID } });
  return {
    clientId: saved?.encryptedClientId != null ? decryptSecret(saved.encryptedClientId) : "",
    clientSecret: saved?.encryptedClientSecret != null ? decryptSecret(saved.encryptedClientSecret) : "",
    accountNumber: saved?.encryptedAccountNumber != null ? decryptSecret(saved.encryptedAccountNumber) : "",
    apiBaseUrl: saved?.apiBaseUrl ?? "https://onlinetools.ups.com",
    shipFromName: saved?.shipFromName ?? "",
    shipFromPhone: saved?.shipFromPhone ?? "",
    shipFromAddressLine1: saved?.shipFromAddressLine1 ?? "",
    shipFromAddressLine2: saved?.shipFromAddressLine2 ?? "",
    shipFromCity: saved?.shipFromCity ?? "",
    shipFromState: saved?.shipFromState ?? "",
    shipFromPostalCode: saved?.shipFromPostalCode ?? "",
    shipFromCountryCode: saved?.shipFromCountryCode ?? "MX",
    packageLengthCm: saved?.packageLengthCm ?? 30,
    packageWidthCm: saved?.packageWidthCm ?? 20,
    packageHeightCm: saved?.packageHeightCm ?? 5,
    packageWeightKg: saved?.packageWeightKg ?? 0.5,
    packageDimensionsConfigured: saved !== null
      && saved.packageLengthCm !== null
      && saved.packageWidthCm !== null
      && saved.packageHeightCm !== null
      && saved.packageWeightKg !== null,
  };
}

export async function updateUpsConfiguration(input: UpsConfigurationUpdate): Promise<void> {
  const encryptedClientId = input.clearClientId
    ? encryptSecret("")
    : input.clientId !== undefined
      ? encryptSecret(input.clientId)
      : undefined;
  const encryptedClientSecret = input.clearClientSecret
    ? encryptSecret("")
    : input.clientSecret !== undefined
      ? encryptSecret(input.clientSecret)
      : undefined;
  const encryptedAccountNumber = input.clearAccountNumber
    ? encryptSecret("")
    : input.accountNumber !== undefined
      ? encryptSecret(input.accountNumber)
      : undefined;

  await prisma.upsConfiguration.upsert({
    where: { id: UPS_CONFIGURATION_ID },
    update: {
      ...(encryptedClientId !== undefined ? { encryptedClientId } : {}),
      ...(encryptedClientSecret !== undefined ? { encryptedClientSecret } : {}),
      ...(encryptedAccountNumber !== undefined ? { encryptedAccountNumber } : {}),
      apiBaseUrl: input.apiBaseUrl,
      shipFromName: input.shipFromName,
      shipFromPhone: input.shipFromPhone,
      shipFromAddressLine1: input.shipFromAddressLine1,
      shipFromAddressLine2: input.shipFromAddressLine2,
      shipFromCity: input.shipFromCity,
      shipFromState: input.shipFromState,
      shipFromPostalCode: input.shipFromPostalCode,
      shipFromCountryCode: input.shipFromCountryCode,
      packageLengthCm: input.packageLengthCm,
      packageWidthCm: input.packageWidthCm,
      packageHeightCm: input.packageHeightCm,
      packageWeightKg: input.packageWeightKg,
    },
    create: {
      id: UPS_CONFIGURATION_ID,
      encryptedClientId: encryptedClientId ?? null,
      encryptedClientSecret: encryptedClientSecret ?? null,
      encryptedAccountNumber: encryptedAccountNumber ?? null,
      apiBaseUrl: input.apiBaseUrl,
      shipFromName: input.shipFromName,
      shipFromPhone: input.shipFromPhone,
      shipFromAddressLine1: input.shipFromAddressLine1,
      shipFromAddressLine2: input.shipFromAddressLine2,
      shipFromCity: input.shipFromCity,
      shipFromState: input.shipFromState,
      shipFromPostalCode: input.shipFromPostalCode,
      shipFromCountryCode: input.shipFromCountryCode,
      packageLengthCm: input.packageLengthCm,
      packageWidthCm: input.packageWidthCm,
      packageHeightCm: input.packageHeightCm,
      packageWeightKg: input.packageWeightKg,
    },
  });
}
