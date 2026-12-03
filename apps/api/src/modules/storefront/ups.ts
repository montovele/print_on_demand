import { randomUUID } from "node:crypto";
import { HttpError } from "../../lib/http.js";
import { getUpsConfiguration, type UpsConfiguration } from "./ups-configuration.js";

export interface UpsDestination {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: "MX";
  recipient?: string;
  phone?: string;
}

export interface UpsRate {
  serviceCode: string;
  serviceName: string;
  currency: string;
  totalCents: number;
}

export interface UpsLabel {
  trackingNumber: string;
  image: Buffer;
}

export interface UpsPurchasedShipment {
  shipmentIdentificationNumber: string;
  labels: UpsLabel[];
}

export interface UpsTrackingResult {
  status: "in_transit" | "delivered" | "exception";
  description: string;
  activityDate: string | null;
  activityTime: string | null;
}

export function aggregateUpsTracking(results: UpsTrackingResult[]): UpsTrackingResult {
  if (results.length === 0) {
    throw new HttpError(502, "UPS no devolvió eventos de rastreo.", "UPS_TRACKING_RESPONSE_INVALID");
  }
  if (results.length === 1) return results[0]!;
  const deliveredCount = results.filter((result) => result.status === "delivered").length;
  const status = deliveredCount === results.length
    ? "delivered"
    : results.some((result) => result.status === "exception")
      ? "exception"
      : "in_transit";
  return {
    status,
    description: `${deliveredCount} de ${results.length} paquetes entregados`,
    activityDate: null,
    activityTime: null,
  };
}

let cachedToken: { value: string; expiresAt: number; configurationKey: string } | null = null;
let pendingTokenRequest: { configurationKey: string; promise: Promise<string> } | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function requestJson(url: string, init: RequestInit, errorCode: string): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new HttpError(502, "No fue posible conectar con UPS. Intenta de nuevo.", errorCode);
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new HttpError(502, "UPS devolvió una respuesta inválida.", errorCode);
  }
  if (!response.ok) {
    throw new HttpError(502, "UPS no pudo procesar la solicitud. Verifica la configuración de la cuenta.", errorCode);
  }
  if (!isRecord(payload)) throw new HttpError(502, "UPS devolvió una respuesta inválida.", errorCode);
  return payload;
}

export async function getUpsConfigurationStatus(configuration?: UpsConfiguration) {
  const settings = configuration ?? await getUpsConfiguration();
  const missingQuoteConfiguration = [
    ...(!settings.clientId ? ["UPS_CLIENT_ID"] : []),
    ...(!settings.clientSecret ? ["UPS_CLIENT_SECRET"] : []),
    ...(!settings.accountNumber ? ["UPS_ACCOUNT_NUMBER"] : []),
    ...(!settings.shipFromPostalCode ? ["UPS_SHIP_FROM_POSTAL_CODE"] : []),
  ];
  const packageConfiguration = [
    "UPS_PACKAGE_LENGTH_CM",
    "UPS_PACKAGE_WIDTH_CM",
    "UPS_PACKAGE_HEIGHT_CM",
    "UPS_PACKAGE_WEIGHT_KG",
  ];
  const missingLabelConfiguration = [
    ...missingQuoteConfiguration,
    ...(!settings.shipFromName ? ["UPS_SHIP_FROM_NAME"] : []),
    ...(!settings.shipFromPhone ? ["UPS_SHIP_FROM_PHONE"] : []),
    ...(!settings.shipFromAddressLine1 ? ["UPS_SHIP_FROM_ADDRESS_LINE1"] : []),
    ...(!settings.shipFromCity ? ["UPS_SHIP_FROM_CITY"] : []),
    ...(!settings.shipFromState ? ["UPS_SHIP_FROM_STATE"] : []),
    ...(!settings.packageDimensionsConfigured ? packageConfiguration : []),
  ];
  return {
    quoteReady: missingQuoteConfiguration.length === 0,
    labelReady: missingLabelConfiguration.length === 0,
    sandbox: new URL(settings.apiBaseUrl).hostname === "wwwcie.ups.com",
    missingQuoteConfiguration,
    missingLabelConfiguration,
  };
}

async function getAccessToken(settings: UpsConfiguration) {
  const now = Date.now();
  const configurationKey = JSON.stringify([settings.apiBaseUrl, settings.clientId, settings.clientSecret]);
  if (cachedToken && cachedToken.configurationKey === configurationKey && cachedToken.expiresAt > now + 30_000) {
    return cachedToken.value;
  }
  if (pendingTokenRequest?.configurationKey === configurationKey) return pendingTokenRequest.promise;
  const clientId = settings.clientId.trim();
  const clientSecret = settings.clientSecret.trim();
  if (!clientId || !clientSecret) {
    throw new HttpError(503, "Faltan las credenciales de UPS en la configuración del servidor.", "UPS_NOT_CONFIGURED");
  }
  const promise = (async () => {
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const payload = await requestJson(`${settings.apiBaseUrl}/security/v1/oauth/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    }, "UPS_AUTH_FAILED");
    const token = payload.access_token;
    const expiresIn = Number(payload.expires_in);
    if (typeof token !== "string" || !token || !Number.isFinite(expiresIn) || expiresIn <= 0) {
      throw new HttpError(502, "UPS devolvió una respuesta de autenticación inválida.", "UPS_AUTH_FAILED");
    }
    cachedToken = { value: token, expiresAt: Date.now() + expiresIn * 1000, configurationKey };
    return token;
  })();
  const tokenRequest = { configurationKey, promise };
  pendingTokenRequest = tokenRequest;
  try {
    return await promise;
  } finally {
    if (pendingTokenRequest === tokenRequest) pendingTokenRequest = null;
  }
}

export async function validateUpsCredentials() {
  await getAccessToken(await getUpsConfiguration());
}

function getRates(payload: Record<string, unknown>): UpsRate[] {
  const rateResponse = payload.RateResponse;
  if (!isRecord(rateResponse)) return [];
  const rawRates = rateResponse.RatedShipment;
  const shipments = Array.isArray(rawRates) ? rawRates : rawRates ? [rawRates] : [];
  const rates: UpsRate[] = [];
  for (const rawRate of shipments) {
    if (!isRecord(rawRate)) continue;
    const service = rawRate.Service;
    const total = rawRate.NegotiatedRateCharges;
    const regularTotal = rawRate.TotalCharges;
    const preferred = isRecord(total) ? total.TotalCharge : undefined;
    const charges = isRecord(preferred) ? preferred : isRecord(regularTotal) ? regularTotal : undefined;
    const serviceCode = isRecord(service) ? service.Code : undefined;
    const serviceName = isRecord(service) ? service.Description : undefined;
    const currency = charges?.CurrencyCode;
    const amount = Number(charges?.MonetaryValue);
    if (
      typeof serviceCode !== "string"
      || typeof serviceName !== "string"
      || currency !== "MXN"
      || !Number.isFinite(amount)
      || amount < 0
    ) continue;
    const totalCents = Math.round(amount * 100);
    if (!Number.isSafeInteger(totalCents)) continue;
    rates.push({ serviceCode, serviceName, currency, totalCents });
  }
  return rates;
}

export async function getCheapestUpsRate(destination: UpsDestination, packageCount = 1): Promise<UpsRate> {
  const settings = await getUpsConfiguration();
  const accountNumber = settings.accountNumber.trim();
  const originPostalCode = settings.shipFromPostalCode;
  if (!accountNumber || !originPostalCode) {
    throw new HttpError(503, "Configura el número de cuenta UPS y el código postal de origen.", "UPS_NOT_CONFIGURED");
  }

  const token = await getAccessToken(settings);
  const transactionId = randomUUID();
  const address = {
    AddressLine: [destination.addressLine1, destination.addressLine2].filter(Boolean),
    City: destination.city,
    StateProvinceCode: destination.state,
    PostalCode: destination.postalCode,
    CountryCode: destination.country,
  };
  const origin = {
    PostalCode: originPostalCode,
    CountryCode: settings.shipFromCountryCode,
  };
  const rateRequest = {
    RateRequest: {
      Request: {
        TransactionReference: {
          CustomerContext: "Printly storefront shipping quote",
        },
      },
      Shipment: {
        Shipper: {
          Name: "Printly",
          ShipperNumber: accountNumber,
          Address: origin,
        },
        ShipFrom: {
          Name: "Printly",
          Address: origin,
        },
        ShipTo: {
          Name: "Customer",
          Address: address,
        },
        PaymentDetails: {
          ShipmentCharge: [{
            Type: "01",
            BillShipper: { AccountNumber: accountNumber },
          }],
        },
        ShipmentRatingOptions: { NegotiatedRatesIndicator: "" },
        Package: Array.from({ length: packageCount }, () => ({
          PackagingType: { Code: "02", Description: "Customer Supplied Package" },
          Dimensions: {
            UnitOfMeasurement: { Code: "CM" },
            Length: String(settings.packageLengthCm),
            Width: String(settings.packageWidthCm),
            Height: String(settings.packageHeightCm),
          },
          PackageWeight: {
            UnitOfMeasurement: { Code: "KGS" },
            Weight: String(settings.packageWeightKg),
          },
        })),
      },
    },
  };

  const payload = await requestJson(`${settings.apiBaseUrl}/api/rating/v2403/Shop`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      transId: transactionId,
      transactionSrc: "Printly",
    },
    body: JSON.stringify(rateRequest),
  }, "UPS_RATE_FAILED");
  const rates = getRates(payload).sort((left, right) => left.totalCents - right.totalCents);
  const cheapest = rates[0];
  if (!cheapest) {
    throw new HttpError(502, "UPS no devolvió tarifas válidas en MXN para ese destino.", "UPS_RATE_UNAVAILABLE");
  }
  return cheapest;
}

export function readUpsShipmentResponse(payload: Record<string, unknown>): UpsPurchasedShipment {
  const response = payload.ShipmentResponse;
  const results = isRecord(response) ? response.ShipmentResults : undefined;
  if (!isRecord(results) || typeof results.ShipmentIdentificationNumber !== "string") {
    throw new HttpError(502, "UPS no devolvió el identificador de la guía.", "UPS_SHIPMENT_RESPONSE_INVALID");
  }
  const rawPackageResults = results.PackageResults;
  const packageResults = Array.isArray(rawPackageResults) ? rawPackageResults : rawPackageResults ? [rawPackageResults] : [];
  const labels = packageResults.flatMap((rawPackage) => {
    if (!isRecord(rawPackage) || typeof rawPackage.TrackingNumber !== "string") return [];
    const shippingLabel = rawPackage.ShippingLabel;
    const encodedImage = isRecord(shippingLabel) ? shippingLabel.GraphicImage : undefined;
    if (typeof encodedImage !== "string" || !encodedImage) return [];
    const image = Buffer.from(encodedImage, "base64");
    if (image.length < 6 || !/^GIF8[79]a$/.test(image.subarray(0, 6).toString("ascii"))) return [];
    return [{ trackingNumber: rawPackage.TrackingNumber, image }];
  });
  if (labels.length === 0 || labels.length !== packageResults.length) {
    throw new HttpError(502, "UPS no devolvió todas las etiquetas de paquetería.", "UPS_LABEL_RESPONSE_INVALID");
  }
  return { shipmentIdentificationNumber: results.ShipmentIdentificationNumber, labels };
}

export async function createUpsShipment(
  destination: UpsDestination,
  serviceCode: string,
  packageCount: number,
  customerContext: string,
): Promise<UpsPurchasedShipment> {
  const settings = await getUpsConfiguration();
  const accountNumber = settings.accountNumber.trim();
  const status = await getUpsConfigurationStatus(settings);
  if (!status.labelReady || !accountNumber) {
    throw new HttpError(503, "Completa las credenciales, el origen y las medidas reales del paquete UPS.", "UPS_NOT_CONFIGURED");
  }
  if (!Number.isInteger(packageCount) || packageCount < 1 || packageCount > 30) {
    throw new HttpError(400, "UPS permite crear guías para un máximo de 30 paquetes por trabajo.", "UPS_PACKAGE_COUNT_INVALID");
  }
  const token = await getAccessToken(settings);
  const address = {
    AddressLine: [destination.addressLine1, destination.addressLine2].filter(Boolean),
    City: destination.city,
    StateProvinceCode: destination.state,
    PostalCode: destination.postalCode,
    CountryCode: destination.country,
  };
  const originAddress = {
    AddressLine: [settings.shipFromAddressLine1, settings.shipFromAddressLine2].filter(Boolean),
    City: settings.shipFromCity,
    StateProvinceCode: settings.shipFromState,
    PostalCode: settings.shipFromPostalCode,
    CountryCode: settings.shipFromCountryCode,
  };
  const shipmentRequest = {
    ShipmentRequest: {
      Request: {
        RequestOption: "nonvalidate",
        TransactionReference: { CustomerContext: customerContext },
      },
      Shipment: {
        Description: "Printly customer order",
        Shipper: {
          Name: settings.shipFromName,
          Phone: { Number: settings.shipFromPhone },
          ShipperNumber: accountNumber,
          Address: originAddress,
        },
        ShipFrom: {
          Name: settings.shipFromName,
          Phone: { Number: settings.shipFromPhone },
          Address: originAddress,
        },
        ShipTo: {
          Name: destination.recipient ?? "Customer",
          Phone: { Number: destination.phone ?? "" },
          Address: address,
        },
        PaymentInformation: {
          ShipmentCharge: [{
            Type: "01",
            BillShipper: { AccountNumber: accountNumber },
          }],
        },
        Service: { Code: serviceCode },
        Package: Array.from({ length: packageCount }, () => ({
          PackagingType: { Code: "02" },
          Dimensions: {
            UnitOfMeasurement: { Code: "CM" },
            Length: String(settings.packageLengthCm),
            Width: String(settings.packageWidthCm),
            Height: String(settings.packageHeightCm),
          },
          PackageWeight: {
            UnitOfMeasurement: { Code: "KGS" },
            Weight: String(settings.packageWeightKg),
          },
        })),
      },
      LabelSpecification: {
        LabelImageFormat: { Code: "GIF" },
      },
    },
  };
  const payload = await requestJson(`${settings.apiBaseUrl}/api/shipments/v2409/ship`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      transId: randomUUID(),
      transactionSrc: "Printly",
    },
    body: JSON.stringify(shipmentRequest),
  }, "UPS_SHIPMENT_FAILED");
  return readUpsShipmentResponse(payload);
}

export function readTrackingResult(payload: Record<string, unknown>): UpsTrackingResult {
  const response = payload.trackResponse;
  const rawShipments = isRecord(response) ? response.shipment : undefined;
  const shipments = Array.isArray(rawShipments) ? rawShipments : rawShipments ? [rawShipments] : [];
  const shipment = shipments.find(isRecord);
  const rawPackages = shipment?.package;
  const packages = Array.isArray(rawPackages) ? rawPackages : rawPackages ? [rawPackages] : [];
  const trackingPackage = packages.find(isRecord);
  const rawActivities = trackingPackage?.activity;
  const activities = Array.isArray(rawActivities) ? rawActivities : rawActivities ? [rawActivities] : [];
  const activity = activities.find(isRecord);
  if (!activity) {
    throw new HttpError(502, "UPS no devolvió eventos de rastreo válidos.", "UPS_TRACKING_RESPONSE_INVALID");
  }
  const statusObject = activity && isRecord(activity.status) ? activity.status : undefined;
  const rawStatusType = statusObject?.type;
  const status = typeof rawStatusType === "string"
    ? rawStatusType
    : isRecord(rawStatusType) && typeof rawStatusType.code === "string"
      ? rawStatusType.code
      : undefined;
  const description = statusObject?.description;
  if (typeof status !== "string" || typeof description !== "string") {
    throw new HttpError(502, "UPS no devolvió eventos de rastreo válidos.", "UPS_TRACKING_RESPONSE_INVALID");
  }
  return {
    status: status === "D" ? "delivered" : status === "X" ? "exception" : "in_transit",
    description,
    activityDate: typeof activity.date === "string" ? activity.date : null,
    activityTime: typeof activity.time === "string" ? activity.time : null,
  };
}

export async function getUpsTracking(trackingNumber: string): Promise<UpsTrackingResult> {
  const settings = await getUpsConfiguration();
  const token = await getAccessToken(settings);
  const payload = await requestJson(
    `${settings.apiBaseUrl}/api/track/v1/details/${encodeURIComponent(trackingNumber)}?locale=es_MX&returnSignature=false`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        transId: randomUUID(),
        transactionSrc: "Printly",
      },
    },
    "UPS_TRACKING_FAILED",
  );
  return readTrackingResult(payload);
}
