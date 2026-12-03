<script setup lang="ts">
import { onMounted, ref } from "vue";
import PageHeader from "../components/PageHeader.vue";
import api, { getErrorMessage } from "../services/api";

interface ProviderAccount {
  id: string;
  providerCode: string;
  displayName: string;
  connectionStatus: string;
  createdAt: string;
}

interface UpsSetupStatus {
  quoteReady: boolean;
  labelReady: boolean;
  sandbox: boolean;
  missingQuoteConfiguration: string[];
  missingLabelConfiguration: string[];
}

interface UpsConfigurationView {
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
  clientIdConfigured: boolean;
  clientSecretConfigured: boolean;
  accountNumberConfigured: boolean;
}

const accounts = ref<ProviderAccount[]>([]);
const upsStatus = ref<UpsSetupStatus | null>(null);
const accessToken = ref("");
const upsConfiguration = ref<UpsConfigurationView | null>(null);
const upsConfigurationError = ref("");
const upsForm = ref({
  clientId: "",
  clientSecret: "",
  accountNumber: "",
  clearClientId: false,
  clearClientSecret: false,
  clearAccountNumber: false,
  apiBaseUrl: "https://onlinetools.ups.com",
  shipFromName: "",
  shipFromPhone: "",
  shipFromAddressLine1: "",
  shipFromAddressLine2: "",
  shipFromCity: "",
  shipFromState: "",
  shipFromPostalCode: "",
  shipFromCountryCode: "MX",
  packageLengthCm: 30,
  packageWidthCm: 20,
  packageHeightCm: 5,
  packageWeightKg: 0.5,
});
const loading = ref(true);
const saving = ref(false);
const error = ref("");
const success = ref("");

async function load() {
  loading.value = true;
  try {
    const [accountResponse, upsResponse] = await Promise.all([
      api.get("/providers/accounts"),
      api.get<UpsSetupStatus>("/providers/ups/status"),
    ]);
    accounts.value = accountResponse.data.items as ProviderAccount[];
    upsStatus.value = upsResponse.data;
    try {
      const { data } = await api.get<UpsConfigurationView>("/providers/ups/configuration");
      upsConfiguration.value = data;
      upsForm.value = {
        ...upsForm.value,
        apiBaseUrl: data.apiBaseUrl,
        shipFromName: data.shipFromName,
        shipFromPhone: data.shipFromPhone,
        shipFromAddressLine1: data.shipFromAddressLine1,
        shipFromAddressLine2: data.shipFromAddressLine2,
        shipFromCity: data.shipFromCity,
        shipFromState: data.shipFromState,
        shipFromPostalCode: data.shipFromPostalCode,
        shipFromCountryCode: data.shipFromCountryCode,
        packageLengthCm: data.packageLengthCm,
        packageWidthCm: data.packageWidthCm,
        packageHeightCm: data.packageHeightCm,
        packageWeightKg: data.packageWeightKg,
        clientId: "",
        clientSecret: "",
        accountNumber: "",
        clearClientId: false,
        clearClientSecret: false,
        clearAccountNumber: false,
      };
      upsConfigurationError.value = "";
    } catch (reason) {
      upsConfiguration.value = null;
      upsConfigurationError.value = getErrorMessage(reason);
    }
  } catch (reason) {
    error.value = getErrorMessage(reason);
  } finally {
    loading.value = false;
  }
}

async function saveUpsConfiguration() {
  if (!upsConfiguration.value) return;
  saving.value = true;
  error.value = "";
  success.value = "";
  upsConfigurationError.value = "";
  try {
    const {
      clientId,
      clientSecret,
      accountNumber,
      ...values
    } = upsForm.value;
    await api.put("/providers/ups/configuration", {
      ...values,
      ...(clientId.trim() ? { clientId: clientId.trim() } : {}),
      ...(clientSecret.trim() ? { clientSecret: clientSecret.trim() } : {}),
      ...(accountNumber.trim() ? { accountNumber: accountNumber.trim() } : {}),
    });
    success.value = "Configuración UPS guardada y aplicada inmediatamente.";
    await load();
  } catch (reason) {
    error.value = getErrorMessage(reason);
  } finally {
    saving.value = false;
  }
}

async function connect() {
  saving.value = true;
  error.value = "";
  success.value = "";
  try {
    await api.post("/providers/printful/connect", { accessToken: accessToken.value });
    accessToken.value = "";
    success.value = "Cuenta de Printful conectada y credencial guardada cifrada.";
    await load();
  } catch (reason) {
    error.value = getErrorMessage(reason);
  } finally {
    saving.value = false;
  }
}

async function disconnect(account: ProviderAccount) {
  if (!window.confirm(`¿Desconectar ${account.displayName}?`)) return;
  error.value = "";
  try {
    await api.delete(`/providers/accounts/${account.id}`);
    accounts.value = accounts.value.filter((item) => item.id !== account.id);
  } catch (reason) {
    error.value = getErrorMessage(reason);
  }
}

function disconnectPrintful() {
  const account = accounts.value.find((item) => item.providerCode === "printful");
  if (account) void disconnect(account);
}

onMounted(load);
</script>

<template>
  <PageHeader title="Configuración" description="Administra las conexiones de tu espacio de trabajo." />
  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="success" class="alert alert-success">{{ success }}</div>
  <section class="content-card settings-card">
    <div class="section-heading"><div><h2>Proveedores POD</h2><p>Conecta el proveedor que fabricará y enviará tus productos.</p></div><span class="provider-mark">P</span></div>
    <div class="integration-row">
      <div class="integration-logo">P</div>
      <div class="integration-info"><strong>Printful</strong><span>Catálogo, producción y fulfillment</span></div>
      <span v-if="accounts.some(account => account.providerCode === 'printful')" class="connection-state"><i></i> Conectado</span>
      <span v-else class="connection-disconnected">Sin conectar</span>
    </div>
    <div v-if="accounts.some(account => account.providerCode === 'printful')" class="connected-account">
      <div><span class="connected-label">Cuenta conectada</span><strong>{{ accounts.find(account => account.providerCode === "printful")?.displayName }}</strong></div>
      <button class="button button-secondary button-danger" @click="disconnectPrintful">Desconectar</button>
    </div>
    <form v-else class="integration-form" @submit.prevent="connect">
      <p>Genera un token privado desde el portal de desarrolladores de Printful. La credencial se valida con Printful y se guarda cifrada en el servidor; nunca se almacena en el navegador.</p>
      <label class="field"><span>Token privado de Printful</span><input v-model="accessToken" type="password" autocomplete="off" required minlength="20" placeholder="Pega tu token privado" /></label>
      <button class="button button-primary" :disabled="saving || loading">{{ saving ? "Validando con Printful..." : "Conectar cuenta" }} <span>→</span></button>
    </form>
    <div v-if="loading" class="loading-state">Consultando conexiones...</div>
  </section>
  <section class="content-card settings-card">
    <div class="section-heading"><div><h2>UPS · Envíos y rastreo</h2><p>Prepara cotizaciones, compra de guías y actualización de entregas.</p></div><span class="provider-mark">U</span></div>
    <div class="integration-row">
      <div class="integration-logo">U</div>
      <div class="integration-info"><strong>UPS REST API</strong><span>{{ upsStatus?.sandbox ? "Entorno de pruebas" : "Endpoint de producción" }}</span></div>
      <span v-if="upsStatus?.labelReady" class="connection-state"><i></i> Lista para guías</span>
      <span v-else class="connection-disconnected">Configuración pendiente</span>
    </div>
    <div v-if="upsStatus" class="settings-note">
      <span class="metric-icon lavender">◎</span>
      <div>
        <strong>{{ upsStatus.quoteReady ? "Cotizaciones configuradas" : "Cotizaciones pendientes" }}</strong>
        <p>Las credenciales se guardan cifradas y los cambios se aplican sin reiniciar la API. Los secretos nunca se vuelven a mostrar.</p>
        <p v-if="upsStatus.missingLabelConfiguration.length">Falta configurar: {{ upsStatus.missingLabelConfiguration.join(", ") }}.</p>
        <p v-else>Origen y medidas de paquete configurados. Compra de guías y rastreo listos.</p>
      </div>
    </div>
    <p v-if="upsConfigurationError" class="alert alert-error">{{ upsConfigurationError }}</p>
    <form v-if="upsConfiguration" class="integration-form ups-config-form" @submit.prevent="saveUpsConfiguration">
      <div>
        <h3>Credenciales de API</h3>
        <p>Las credenciales guardadas se muestran como una máscara y nunca se vuelven a revelar. Deja un campo vacío para conservarlo; activa la casilla para borrarlo.</p>
      </div>
      <div class="field-row">
        <label class="field">
          <span>Client ID <small v-if="upsConfiguration.clientIdConfigured" class="credential-saved">Configurado · oculto</small></span>
          <input v-model="upsForm.clientId" type="password" autocomplete="new-password" :placeholder="upsConfiguration.clientIdConfigured ? '••••••••••••' : 'Client ID de UPS'" @input="upsForm.clearClientId = false" />
        </label>
        <label class="field">
          <span>Client Secret <small v-if="upsConfiguration.clientSecretConfigured" class="credential-saved">Configurado · oculto</small></span>
          <input v-model="upsForm.clientSecret" type="password" autocomplete="new-password" :placeholder="upsConfiguration.clientSecretConfigured ? '••••••••••••' : 'Client Secret de UPS'" @input="upsForm.clearClientSecret = false" />
        </label>
        <label class="field">
          <span>Número de cuenta UPS <small v-if="upsConfiguration.accountNumberConfigured" class="credential-saved">Configurado · oculto</small></span>
          <input v-model="upsForm.accountNumber" type="password" autocomplete="new-password" :placeholder="upsConfiguration.accountNumberConfigured ? '••••••••••••' : 'Número de cuenta'" @input="upsForm.clearAccountNumber = false" />
        </label>
      </div>
      <div class="field-row ups-clear-credentials">
        <label><input v-model="upsForm.clearClientId" type="checkbox" :disabled="!upsConfiguration.clientIdConfigured" @change="upsForm.clientId = ''" /> Borrar Client ID</label>
        <label><input v-model="upsForm.clearClientSecret" type="checkbox" :disabled="!upsConfiguration.clientSecretConfigured" @change="upsForm.clientSecret = ''" /> Borrar Client Secret</label>
        <label><input v-model="upsForm.clearAccountNumber" type="checkbox" :disabled="!upsConfiguration.accountNumberConfigured" @change="upsForm.accountNumber = ''" /> Borrar número de cuenta</label>
      </div>
      <div class="field-row">
        <label class="field"><span>Entorno UPS</span><select v-model="upsForm.apiBaseUrl"><option value="https://onlinetools.ups.com">Producción</option><option value="https://wwwcie.ups.com">Pruebas (sandbox)</option></select></label>
        <label class="field"><span>Nombre de origen</span><input v-model="upsForm.shipFromName" maxlength="160" /></label>
        <label class="field"><span>Teléfono de origen</span><input v-model="upsForm.shipFromPhone" maxlength="30" /></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Dirección de origen</span><input v-model="upsForm.shipFromAddressLine1" maxlength="191" /></label>
        <label class="field"><span>Interior / referencias</span><input v-model="upsForm.shipFromAddressLine2" maxlength="191" /></label>
        <label class="field"><span>Ciudad</span><input v-model="upsForm.shipFromCity" maxlength="120" /></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Estado</span><input v-model="upsForm.shipFromState" maxlength="120" /></label>
        <label class="field"><span>Código postal de origen</span><input v-model="upsForm.shipFromPostalCode" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" /></label>
        <label class="field"><span>País (ISO 2 letras)</span><input v-model.trim="upsForm.shipFromCountryCode" required minlength="2" maxlength="2" pattern="[A-Z]{2}" /></label>
      </div>
      <div class="field-row">
        <label class="field"><span>Largo del paquete (cm)</span><input v-model.number="upsForm.packageLengthCm" type="number" min="0.01" max="999" step="any" required /></label>
        <label class="field"><span>Ancho del paquete (cm)</span><input v-model.number="upsForm.packageWidthCm" type="number" min="0.01" max="999" step="any" required /></label>
        <label class="field"><span>Alto del paquete (cm)</span><input v-model.number="upsForm.packageHeightCm" type="number" min="0.01" max="999" step="any" required /></label>
        <label class="field"><span>Peso por paquete (kg)</span><input v-model.number="upsForm.packageWeightKg" type="number" min="0.01" max="999" step="any" required /></label>
      </div>
      <p>Verifica las medidas reales de empaque antes de comprar etiquetas UPS.</p>
      <button class="button button-primary" :disabled="saving || loading">{{ saving ? "Guardando..." : "Guardar configuración UPS" }} <span>→</span></button>
    </form>
    <div v-if="loading" class="loading-state">Consultando configuración UPS...</div>
  </section>
  <section class="content-card settings-card">
    <div class="section-heading"><div><h2>Tu espacio de trabajo</h2><p>Detalles de la cuenta comercial actual.</p></div></div>
    <div class="settings-note"><span class="metric-icon lavender">◎</span><div><strong>Cuenta aislada por tenant</strong><p>Tus productos, pedidos y conexiones se gestionan en el espacio de trabajo autenticado.</p></div></div>
  </section>
</template>
