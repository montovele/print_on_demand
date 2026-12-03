<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import PageHeader from "../components/PageHeader.vue";
import api, { getErrorMessage } from "../services/api";
import { getCustomerProductTemplate } from "../data/customerProducts";
import { productVariantColors } from "../data/productColors";
import type { CustomerDesignerOptions, Product, ProductColorOption } from "../types";

const defaultOptions: CustomerDesignerOptions = {
  productColors: true,
  printTextColors: true,
  text: true,
  artwork: true,
  sides: true,
  transform: true,
};

const optionSettings: Array<{
  key: keyof CustomerDesignerOptions;
  title: string;
  description: string;
}> = [
  {
    key: "productColors",
    title: "Colores del producto",
    description: "Permite elegir entre los colores con variantes disponibles.",
  },
  {
    key: "text",
    title: "Agregar texto",
    description: "Muestra el campo para añadir texto al diseño.",
  },
  {
    key: "artwork",
    title: "Subir imágenes",
    description: "Permite cargar una imagen para personalizar el producto.",
  },
  {
    key: "sides",
    title: "Frente y reverso",
    description: "Permite alternar entre las caras disponibles del producto.",
  },
  {
    key: "transform",
    title: "Transformar diseño",
    description: "Muestra controles para mover, escalar y rotar el diseño.",
  },
];

const garmentSizesByType: Record<string, string[]> = {
  tshirt: ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL", "5XL"],
  hoodie: ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL", "5XL"],
  socks: ["22–24", "25–27", "28–30", "31–33", "34–36"],
  apron: ["Unitalla"],
  cap: ["Unitalla"],
};
const defaultGarmentSizesByType: Record<string, string[]> = {
  tshirt: ["XS", "S", "M", "L", "XL", "XXL"],
  hoodie: ["S", "M", "L", "XL", "XXL"],
  socks: ["22–24", "25–27", "28–30"],
  apron: ["Unitalla"],
  cap: ["Unitalla"],
};

const route = useRoute();
const router = useRouter();
const products = ref<Product[]>([]);
const selectedProductId = ref("");
const options = ref<CustomerDesignerOptions>({ ...defaultOptions });
const enabledColors = ref<ProductColorOption[]>([]);
const customColorCatalog = ref<ProductColorOption[]>([]);
const enabledSizes = ref<string[]>([]);
const newColorName = ref("");
const newColorValue = ref("#8b5cf6");
const savedOptionsSnapshot = ref("");
const loading = ref(true);
const productsLoaded = ref(false);
const saving = ref(false);
const error = ref("");
const success = ref("");

const compatibleProducts = computed(() => products.value.filter((product) =>
  product.fulfillmentMode === "in_house" && Boolean(getCustomerProductTemplate(product.productType)),
));
const selectedProduct = computed(() => compatibleProducts.value.find((product) => product.id === selectedProductId.value));
const isGarmentProduct = computed(() => Boolean(selectedProduct.value && garmentSizesByType[selectedProduct.value.productType]));
const availableGarmentSizes = computed(() => {
  const product = selectedProduct.value;
  if (!product) return [];
  return [...new Set([
    ...(garmentSizesByType[product.productType] ?? []),
    ...(product.variants ?? []).flatMap((variant) => variant.size ? [variant.size] : []),
  ])];
});
const availableProductColors = computed(() => {
  const colors = [...productVariantColors];
  for (const color of [...customColorCatalog.value, ...enabledColors.value]) {
    if (!colors.some((option) => option.name.toLowerCase() === color.name.toLowerCase()
      || option.value.toLowerCase() === color.value.toLowerCase())) {
      colors.push(color);
    }
  }
  return colors;
});
const configuredVariantCount = computed(() => enabledColors.value.length * enabledSizes.value.length);
const hasUnsavedChanges = computed(() => JSON.stringify(getSettingsSnapshot()) !== savedOptionsSnapshot.value);

function getSettingsSnapshot() {
  return {
    options: options.value,
    colors: enabledColors.value,
    colorCatalog: customColorCatalog.value,
    sizes: enabledSizes.value,
  };
}

function getOptions(product: Product): CustomerDesignerOptions {
  return {
    ...defaultOptions,
    ...product.designConfig?.customerDesignerOptions,
  };
}

function getStatusLabel(status: Product["status"]) {
  const labels: Record<Product["status"], string> = {
    draft: "Borrador",
    processing: "Procesando",
    ready: "Listo",
    published: "Publicado",
    sync_error: "Error de sincronización",
    archived: "Archivado",
  };
  return labels[status];
}

function getProductColors(product: Product): ProductColorOption[] {
  const configuredColors = product.designConfig?.productColorOptions;
  if (configuredColors?.length) return configuredColors.map((color) => ({ ...color }));

  const variantColors = [...new Set((product.variants ?? [])
    .map((variant) => variant.color?.trim())
    .filter((color): color is string => Boolean(color)))];
  return variantColors.map((name) => {
    const knownColor = productVariantColors.find((color) =>
      color.name.toLowerCase() === name.toLowerCase() || color.value.toLowerCase() === name.toLowerCase(),
    );
    if (knownColor) return { ...knownColor };
    const value = typeof CSS !== "undefined" && CSS.supports("color", name) ? name : "#a9abb0";
    return { name, value };
  });
}

function getProductSizes(product: Product): string[] {
  const existingSizes = [...new Set((product.variants ?? [])
    .map((variant) => variant.size?.trim())
    .filter((size): size is string => Boolean(size)))];
  if (existingSizes.length) return existingSizes;
  return [...(defaultGarmentSizesByType[product.productType] ?? [])];
}

function setSavedOptionsSnapshot() {
  savedOptionsSnapshot.value = JSON.stringify(getSettingsSnapshot());
}

function activateProduct(productId: string) {
  const product = compatibleProducts.value.find((item) => item.id === productId);
  if (!product) return false;
  const nextOptions = getOptions(product);
  selectedProductId.value = product.id;
  options.value = nextOptions;
  enabledColors.value = getProductColors(product);
  customColorCatalog.value = product.designConfig?.productColorCatalog?.map((color) => ({ ...color }))
    ?? enabledColors.value.filter((color) => !productVariantColors.some((standard) =>
      standard.name.toLowerCase() === color.name.toLowerCase()
      || standard.value.toLowerCase() === color.value.toLowerCase(),
    ));
  if (!enabledColors.value.length) {
    const defaultColor = product.designConfig?.defaultProductColor;
    const matchingColor = productVariantColors.find((color) =>
      color.name.toLowerCase() === defaultColor?.toLowerCase()
      || color.value.toLowerCase() === defaultColor?.toLowerCase()
      || color.value.toLowerCase() === product.designConfig?.color?.toLowerCase(),
    );
    enabledColors.value = [{ ...(matchingColor ?? productVariantColors[0]!) }];
  }
  enabledSizes.value = getProductSizes(product);
  setSavedOptionsSnapshot();
  error.value = "";
  success.value = "";
  return true;
}

function confirmDiscardChanges() {
  return !hasUnsavedChanges.value || window.confirm("Hay cambios sin guardar. ¿Descartarlos?");
}

function updateProductRoute(productId: string) {
  if (route.params.productId === productId) return;
  void router.replace({ name: "designer", params: { productId } });
}

function handleProductChange(event: Event) {
  const select = event.target as HTMLSelectElement;
  const productId = select.value;
  if (productId === selectedProductId.value) return;
  if (!confirmDiscardChanges()) {
    select.value = selectedProductId.value;
    return;
  }
  if (activateProduct(productId)) updateProductRoute(productId);
}

function isOptionDisabled(key: keyof CustomerDesignerOptions) {
  if (saving.value) return true;
  if (key === "text" && !options.value.artwork) return true;
  return key === "artwork" && !options.value.text;
}

function toggleProductColor(color: ProductColorOption) {
  const existingIndex = enabledColors.value.findIndex((enabled) =>
    enabled.name.toLowerCase() === color.name.toLowerCase(),
  );
  if (existingIndex !== -1) {
    if (enabledColors.value.length === 1) return;
    enabledColors.value = enabledColors.value.filter((_, index) => index !== existingIndex);
    return;
  }
  if (enabledColors.value.some((enabled) => enabled.value.toLowerCase() === color.value.toLowerCase())) return;
  enabledColors.value = [...enabledColors.value, { ...color }];
}

function toggleGarmentSize(size: string) {
  if (enabledSizes.value.includes(size)) {
    if (enabledSizes.value.length === 1) return;
    enabledSizes.value = enabledSizes.value.filter((enabledSize) => enabledSize !== size);
    return;
  }
  enabledSizes.value = [...enabledSizes.value, size];
}

function addCustomColor() {
  const name = newColorName.value.trim();
  if (!name) {
    error.value = "Escribe un nombre para el nuevo color.";
    return;
  }
  if (enabledColors.value.length >= 100 || customColorCatalog.value.length >= 100) {
    error.value = "Cada producto puede tener hasta 100 colores habilitados y 100 colores personalizados guardados.";
    return;
  }
  if (availableProductColors.value.some((color) => color.name.toLowerCase() === name.toLowerCase())) {
    error.value = "Ya existe un color con ese nombre. Selecciónalo en la paleta.";
    return;
  }
  if (availableProductColors.value.some((color) => color.value.toLowerCase() === newColorValue.value.toLowerCase())) {
    error.value = "Ese tono ya existe en la paleta.";
    return;
  }
  const color = { name, value: newColorValue.value };
  enabledColors.value = [...enabledColors.value, color];
  customColorCatalog.value = [...customColorCatalog.value, color];
  newColorName.value = "";
  error.value = "";
}

async function loadProducts() {
  loading.value = true;
  error.value = "";
  try {
    const { data } = await api.get<{ items: Product[] }>("/products");
    products.value = data.items;
    const requestedProductId = typeof route.params.productId === "string" ? route.params.productId : "";
    const requestedProductAvailable = compatibleProducts.value.some((product) => product.id === requestedProductId);
    const initialProductId = requestedProductAvailable
      ? requestedProductId
      : compatibleProducts.value.find((product) => product.status === "published")?.id
        ?? compatibleProducts.value[0]?.id
        ?? "";
    if (initialProductId) activateProduct(initialProductId);
    if (requestedProductId && !requestedProductAvailable) {
      error.value = "El producto seleccionado no es compatible con el diseñador de clientes.";
    }
  } catch (reason) {
    error.value = getErrorMessage(reason);
  } finally {
    productsLoaded.value = true;
    loading.value = false;
  }
}

async function saveOptions() {
  const product = selectedProduct.value;
  if (!product || !hasUnsavedChanges.value || saving.value) return;
  if (!options.value.text && !options.value.artwork) {
    error.value = "Activa texto o carga de imágenes para permitir diseños de clientes.";
    return;
  }
  if (isGarmentProduct.value && (!enabledColors.value.length || !enabledSizes.value.length)) {
    error.value = "Habilita al menos un color y una talla para esta prenda.";
    return;
  }
  if (isGarmentProduct.value && (enabledColors.value.length > 100 || customColorCatalog.value.length > 100)) {
    error.value = "Cada producto admite hasta 100 colores habilitados y 100 colores personalizados guardados.";
    return;
  }
  if (isGarmentProduct.value && configuredVariantCount.value > 100) {
    error.value = "La combinación de colores y tallas supera el máximo de 100 variantes.";
    return;
  }

  saving.value = true;
  error.value = "";
  success.value = "";
  const submittedOptions = { ...options.value };
  try {
    const { data } = await api.patch<{
      customerDesignerOptions: CustomerDesignerOptions;
      productColorOptions?: ProductColorOption[];
      productColorCatalog?: ProductColorOption[];
      defaultProductColor?: string;
      sizes?: string[];
      variants?: NonNullable<Product["variants"]>;
    }>(
      `/products/${product.id}/customer-designer-options`,
      {
        customerDesignerOptions: submittedOptions,
        ...(isGarmentProduct.value ? {
          productColors: enabledColors.value,
          productColorCatalog: customColorCatalog.value,
          sizes: enabledSizes.value,
        } : {}),
      },
    );
    const savedOptions = { ...data.customerDesignerOptions };
    options.value = savedOptions;
    enabledColors.value = data.productColorOptions ?? enabledColors.value;
    customColorCatalog.value = data.productColorCatalog ?? customColorCatalog.value;
    enabledSizes.value = data.sizes ?? enabledSizes.value;
    setSavedOptionsSnapshot();
    products.value = products.value.map((item) => item.id === product.id
      ? {
          ...item,
          ...(data.variants ? { variants: data.variants } : {}),
          designConfig: {
            ...(item.designConfig ?? {
              color: "#f7f7f5",
              text: "",
              textColor: "#252632",
              scale: 72,
              x: 50,
              y: 48,
              rotation: 0,
              side: "front" as const,
            }),
            customerDesignerOptions: savedOptions,
            ...(data.productColorOptions ? { productColorOptions: data.productColorOptions } : {}),
            ...(data.productColorCatalog ? { productColorCatalog: data.productColorCatalog } : {}),
            ...(data.defaultProductColor ? { defaultProductColor: data.defaultProductColor } : {}),
          },
        }
      : item);
    success.value = "Las opciones, colores y tallas del producto se guardaron correctamente.";
  } catch (reason) {
    error.value = getErrorMessage(reason);
  } finally {
    saving.value = false;
  }
}

watch(() => route.params.productId, (routeProductId) => {
  if (!productsLoaded.value) return;
  const productId = typeof routeProductId === "string"
    ? routeProductId
    : compatibleProducts.value[0]?.id ?? "";
  if (!productId || productId === selectedProductId.value) return;
  if (!confirmDiscardChanges()) {
    updateProductRoute(selectedProductId.value);
    return;
  }
  if (!activateProduct(productId)) error.value = "El producto seleccionado no es compatible con el diseñador de clientes.";
});

onMounted(loadProducts);
</script>

<template>
  <PageHeader
    title="Opciones del diseñador"
    description="Configura las herramientas, colores y tallas que podrán elegir tus clientes."
  />

  <div v-if="error" class="alert alert-error">{{ error }}</div>
  <div v-if="success" class="alert alert-success">{{ success }}</div>

  <section class="designer-settings-card">
    <div v-if="loading" class="loading-state">Cargando productos...</div>
    <div v-else-if="!compatibleProducts.length" class="designer-settings-empty">
      <span class="designer-settings-icon" aria-hidden="true">✳</span>
      <h2>No hay productos compatibles</h2>
      <p>Agrega un producto de fabricación propia compatible con el diseñador del cliente para configurar sus opciones.</p>
      <RouterLink class="button button-primary" to="/products">Ir a Mis productos</RouterLink>
    </div>
    <template v-else-if="selectedProduct">
      <div class="designer-settings-heading">
        <div>
          <span class="eyebrow">CONFIGURACIÓN POR PRODUCTO</span>
          <h2>Controles para clientes</h2>
          <p>Guarda las opciones que quieres mostrar al personalizar este producto.</p>
        </div>
        <RouterLink
          v-if="selectedProduct.status === 'published'"
          class="designer-customer-preview"
          :to="{ name: 'storefront-designer', params: { productId: selectedProduct.id } }"
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver vista cliente <span aria-hidden="true">↗</span>
        </RouterLink>
      </div>

      <label class="field designer-product-select">
        <span>Producto</span>
        <select
          :value="selectedProductId"
          :disabled="saving"
          @change="handleProductChange"
        >
          <option v-for="product in compatibleProducts" :key="product.id" :value="product.id">
            {{ product.name }} · {{ getStatusLabel(product.status) }}
          </option>
        </select>
      </label>

      <div
        class="designer-product-notice"
        :class="{ 'is-draft': selectedProduct.status !== 'published' }"
      >
        <span aria-hidden="true">{{ selectedProduct.status === "published" ? "✓" : "i" }}</span>
        <p v-if="selectedProduct.status === 'published'">
          Este producto está publicado. Los cambios guardados estarán disponibles para los clientes al actualizar el diseñador.
        </p>
        <p v-else>
          Las opciones se guardarán en este borrador, pero solo los productos publicados aparecen para el cliente. Si hay otro producto publicado con el mismo nombre, configura sus opciones por separado.
        </p>
      </div>

      <section v-if="isGarmentProduct" class="designer-variant-settings">
        <div class="designer-variant-heading">
          <div>
            <h3>Colores disponibles</h3>
            <p>Selecciona tonos existentes o crea un color para el catálogo de clientes.</p>
          </div>
          <span>{{ enabledColors.length }} habilitados</span>
        </div>
        <div class="designer-color-options">
          <label
            v-for="color in availableProductColors"
            :key="`${color.name}-${color.value}`"
            class="designer-color-option"
            :class="{ selected: enabledColors.some((enabled) => enabled.name.toLowerCase() === color.name.toLowerCase()) }"
          >
            <input
              type="checkbox"
              :checked="enabledColors.some((enabled) => enabled.name.toLowerCase() === color.name.toLowerCase())"
              :disabled="saving || (enabledColors.length === 1 && enabledColors.some((enabled) => enabled.name.toLowerCase() === color.name.toLowerCase()))"
              @change="toggleProductColor(color)"
            />
            <span class="designer-color-swatch" :style="{ '--product-swatch': color.value }"></span>
            <span>{{ color.name }}</span>
          </label>
        </div>
        <div class="designer-add-color">
          <label class="field">
            <span>Nuevo color</span>
            <input v-model="newColorName" maxlength="40" placeholder="Ej. Lavanda" />
          </label>
          <label class="field">
            <span>Tono</span>
            <input v-model="newColorValue" type="color" aria-label="Elegir tono del nuevo color" />
          </label>
          <button class="button button-secondary" type="button" :disabled="saving" @click="addCustomColor">
            Agregar color
          </button>
        </div>

        <div class="designer-variant-heading designer-sizes-heading">
          <div>
            <h3>Tallas de la prenda</h3>
            <p>Elige las tallas comerciales que estarán disponibles para esta prenda.</p>
          </div>
          <span>{{ enabledSizes.length }} habilitadas</span>
        </div>
        <div class="designer-size-options">
          <label
            v-for="size in availableGarmentSizes"
            :key="size"
            :class="{ selected: enabledSizes.includes(size) }"
          >
            <input
              type="checkbox"
              :checked="enabledSizes.includes(size)"
              :disabled="saving || (enabledSizes.length === 1 && enabledSizes.includes(size))"
              @change="toggleGarmentSize(size)"
            />
            {{ size }}
          </label>
        </div>
        <p class="designer-variant-limit" :class="{ 'is-over-limit': configuredVariantCount > 100 }">
          {{ configuredVariantCount }} combinaciones · máximo 100 variantes por producto.
          <span v-if="configuredVariantCount > 100">Reduce colores o tallas para continuar.</span>
        </p>
      </section>

      <div class="designer-option-list">
        <label
          v-for="setting in optionSettings"
          :key="setting.key"
          class="designer-option-row"
          :for="`designer-option-${setting.key}`"
        >
          <span class="designer-option-copy">
            <strong>{{ setting.title }}</strong>
            <small>{{ setting.description }}</small>
          </span>
          <input
            :id="`designer-option-${setting.key}`"
            v-model="options[setting.key]"
            type="checkbox"
            :disabled="isOptionDisabled(setting.key)"
          />
        </label>
      </div>

      <p class="designer-options-rule">
        Al menos una opción entre “Agregar texto” y “Subir imágenes” debe permanecer activa.
      </p>

      <div class="designer-settings-actions">
        <span v-if="hasUnsavedChanges" class="designer-unsaved-indicator">Hay cambios sin guardar</span>
        <span v-else class="designer-saved-indicator">Configuración guardada</span>
        <button
          class="button button-primary"
          type="button"
          :disabled="saving || !hasUnsavedChanges || (isGarmentProduct && (configuredVariantCount > 100 || !enabledColors.length || !enabledSizes.length))"
          @click="saveOptions"
        >
          {{ saving ? "Guardando..." : "Guardar opciones" }}
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.designer-settings-card {
  overflow: hidden;
  border: 1px solid #e6ebe7;
  border-radius: 16px;
  padding: clamp(20px, 3vw, 34px);
  background: #fff;
  box-shadow: 0 12px 34px #142c2408;
}

.designer-settings-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 25px;
}

.designer-settings-heading h2 {
  margin: 7px 0 5px;
  color: #17241d;
  font: 800 21px/1.2 Manrope, "Segoe UI", sans-serif;
}

.designer-settings-heading p {
  margin: 0;
  color: #6d7871;
  font-size: 12px;
  line-height: 1.6;
}

.designer-settings-heading .eyebrow {
  color: #087c55;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.2px;
}

.designer-customer-preview {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  border: 1px solid #dfe9e2;
  border-radius: 9px;
  padding: 10px 13px;
  color: #087c55;
  font-size: 11px;
  font-weight: 750;
}

.designer-customer-preview:hover {
  background: #f2f8f4;
}

.designer-product-select {
  max-width: 650px;
  margin-bottom: 20px;
}

.designer-product-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 20px;
  border: 1px solid #d6ebde;
  border-radius: 10px;
  padding: 12px 14px;
  color: #246442;
  background: #f3faf5;
}

.designer-product-notice.is-draft {
  border-color: #f1e2b9;
  color: #80621f;
  background: #fff9eb;
}

.designer-product-notice > span {
  display: grid;
  width: 20px;
  height: 20px;
  flex: 0 0 20px;
  place-items: center;
  border-radius: 50%;
  background: #ffffffb8;
  font-size: 11px;
  font-weight: 800;
}

.designer-product-notice p {
  margin: 1px 0 0;
  font-size: 11px;
  line-height: 1.55;
}

.designer-variant-settings {
  margin-bottom: 24px;
  border: 1px solid #e8ede9;
  border-radius: 12px;
  padding: 18px;
  background: #fbfcfb;
}

.designer-variant-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 13px;
}

.designer-variant-heading h3 {
  margin: 0 0 4px;
  color: #26372c;
  font-size: 13px;
}

.designer-variant-heading p {
  margin: 0;
  color: #78857c;
  font-size: 10px;
  line-height: 1.5;
}

.designer-variant-heading > span {
  flex: 0 0 auto;
  border-radius: 20px;
  padding: 5px 8px;
  color: #087c55;
  background: #e8f7ef;
  font-size: 9px;
  font-weight: 750;
}

.designer-color-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.designer-color-option {
  display: flex;
  min-height: 38px;
  align-items: center;
  gap: 7px;
  border: 1px solid #e6ebe7;
  border-radius: 8px;
  padding: 6px 9px;
  color: #536157;
  background: #fff;
  font-size: 10px;
  cursor: pointer;
}

.designer-color-option.selected {
  border-color: #9dcfad;
  color: #246442;
  background: #f3faf5;
}

.designer-color-option input,
.designer-size-options input {
  width: 14px;
  height: 14px;
  margin: 0;
  accent-color: #087c55;
}

.designer-color-swatch {
  width: 19px;
  height: 19px;
  flex: 0 0 19px;
  border: 1px solid #0002;
  border-radius: 50%;
  background: var(--product-swatch);
}

.designer-add-color {
  display: grid;
  grid-template-columns: minmax(140px, 1fr) 92px auto;
  align-items: end;
  gap: 10px;
  margin-top: 15px;
  border-bottom: 1px solid #e8ede9;
  padding-bottom: 19px;
}

.designer-add-color .field {
  gap: 5px;
}

.designer-add-color input[type="color"] {
  width: 100%;
  height: 38px;
  padding: 4px;
  cursor: pointer;
}

.designer-add-color .button {
  min-height: 38px;
  white-space: nowrap;
}

.designer-sizes-heading {
  margin-top: 19px;
}

.designer-size-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.designer-size-options label {
  display: inline-flex;
  min-width: 57px;
  min-height: 36px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid #e2e8e3;
  border-radius: 8px;
  padding: 6px 9px;
  color: #69756d;
  background: #fff;
  font-size: 10px;
  font-weight: 650;
  cursor: pointer;
}

.designer-size-options label.selected {
  border-color: #9dcfad;
  color: #246442;
  background: #f3faf5;
}

.designer-variant-limit {
  margin: 12px 0 0;
  color: #78857c;
  font-size: 9px;
}

.designer-variant-limit.is-over-limit {
  color: #b94c53;
  font-weight: 700;
}

.designer-variant-limit span {
  display: block;
  margin-top: 4px;
}

.designer-option-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.designer-option-row {
  display: flex;
  min-height: 76px;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border: 1px solid #e8ede9;
  border-radius: 11px;
  padding: 14px 15px;
  background: #fff;
  cursor: pointer;
  transition: border-color .16s, background .16s;
}

.designer-option-row:has(input:checked) {
  border-color: #a7d6b7;
  background: #f7fbf8;
}

.designer-option-row:has(input:disabled) {
  cursor: not-allowed;
  opacity: .65;
}

.designer-option-copy {
  display: grid;
  gap: 5px;
}

.designer-option-copy strong {
  color: #26372c;
  font-size: 12px;
}

.designer-option-copy small {
  color: #78857c;
  font-size: 10px;
  line-height: 1.5;
}

.designer-option-row input {
  width: 17px;
  height: 17px;
  flex: 0 0 17px;
  margin: 0;
  accent-color: #087c55;
}

.designer-options-rule {
  margin: 14px 0 0;
  color: #7d877f;
  font-size: 10px;
  line-height: 1.5;
}

.designer-settings-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-top: 24px;
  border-top: 1px solid #edf0ed;
  padding-top: 19px;
}

.designer-unsaved-indicator,
.designer-saved-indicator {
  color: #9a6d20;
  font-size: 10px;
  font-weight: 650;
}

.designer-saved-indicator {
  color: #47805e;
}

.designer-settings-empty {
  display: grid;
  justify-items: center;
  padding: 50px 18px;
  text-align: center;
}

.designer-settings-icon {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 14px;
  color: #087c55;
  background: #e8f7ef;
  font-size: 22px;
}

.designer-settings-empty h2 {
  margin: 18px 0 6px;
  color: #26372c;
  font: 800 18px Manrope, "Segoe UI", sans-serif;
}

.designer-settings-empty p {
  max-width: 430px;
  margin: 0 0 20px;
  color: #748078;
  font-size: 11px;
  line-height: 1.6;
}

@media (max-width: 700px) {
  .designer-settings-heading {
    flex-direction: column;
  }

  .designer-option-list {
    grid-template-columns: 1fr;
  }

  .designer-add-color {
    grid-template-columns: minmax(0, 1fr) 78px;
  }

  .designer-add-color .button {
    grid-column: 1 / -1;
  }

  .designer-settings-actions {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
