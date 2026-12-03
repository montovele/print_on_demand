import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decryptSecret } from "../../lib/encryption.js";
import { getUpsConfiguration, updateUpsConfiguration } from "./ups-configuration.js";

const database = vi.hoisted(() => ({
  findUnique: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock("../../database.js", () => ({
  prisma: {
    upsConfiguration: {
      findUnique: database.findUnique,
      upsert: database.upsert,
    },
  },
}));

vi.mock("../../config.js", () => ({
  config: {
    ENCRYPTION_KEY: "a".repeat(64),
  },
}));

const update = {
  clientId: "private-client-id",
  clientSecret: "private-client-secret",
  accountNumber: "123456789",
  clearClientId: false,
  clearClientSecret: false,
  clearAccountNumber: false,
  apiBaseUrl: "https://wwwcie.ups.com",
  shipFromName: "Printly",
  shipFromPhone: "5555555555",
  shipFromAddressLine1: "Avenida de prueba 123",
  shipFromAddressLine2: "",
  shipFromCity: "Ciudad de México",
  shipFromState: "CDMX",
  shipFromPostalCode: "06000",
  shipFromCountryCode: "MX",
  packageLengthCm: 30,
  packageWidthCm: 20,
  packageHeightCm: 5,
  packageWeightKg: 0.5,
};

describe("UPS runtime configuration", () => {
  beforeEach(() => {
    database.findUnique.mockReset();
    database.upsert.mockReset().mockResolvedValue({});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("encrypts credentials before persisting and reads them for live UPS requests", async () => {
    await updateUpsConfiguration(update);

    const upsertCall = database.upsert.mock.calls[0];
    if (!upsertCall) throw new Error("UPS configuration was not saved.");
    const persisted = upsertCall[0].create;
    expect(persisted.encryptedClientId).not.toContain(update.clientId);
    expect(persisted.encryptedClientSecret).not.toContain(update.clientSecret);
    expect(persisted.encryptedAccountNumber).not.toContain(update.accountNumber);
    expect(decryptSecret(persisted.encryptedClientId)).toBe(update.clientId);
    expect(decryptSecret(persisted.encryptedClientSecret)).toBe(update.clientSecret);

    database.findUnique.mockResolvedValue(persisted);
    const configuration = await getUpsConfiguration();
    expect(configuration).toMatchObject({
      clientId: update.clientId,
      clientSecret: update.clientSecret,
      accountNumber: update.accountNumber,
      apiBaseUrl: update.apiBaseUrl,
      shipFromPostalCode: update.shipFromPostalCode,
      packageWeightKg: update.packageWeightKg,
    });
  });

  it("clears a stored credential without falling back to its environment value", async () => {
    vi.stubEnv("UPS_CLIENT_SECRET", "environment-secret");
    const { clientSecret: _clientSecret, ...withoutClientSecret } = update;
    await updateUpsConfiguration({ ...withoutClientSecret, clearClientSecret: true });

    const upsertCall = database.upsert.mock.calls[0];
    if (!upsertCall) throw new Error("UPS configuration was not saved.");
    const persisted = upsertCall[0].create;
    expect(decryptSecret(persisted.encryptedClientSecret)).toBe("");
    database.findUnique.mockResolvedValue(persisted);
    await expect(getUpsConfiguration()).resolves.toMatchObject({ clientSecret: "" });
  });

  it("does not read UPS credentials from the environment when no database record exists", async () => {
    vi.stubEnv("UPS_CLIENT_SECRET", "environment-secret");
    database.findUnique.mockResolvedValue(null);

    await expect(getUpsConfiguration()).resolves.toMatchObject({
      clientId: "",
      clientSecret: "",
      accountNumber: "",
    });
  });
});
