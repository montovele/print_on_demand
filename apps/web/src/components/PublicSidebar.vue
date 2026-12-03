<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";

defineProps<{
  variant: "home" | "store";
  cartCount?: number;
}>();

const route = useRoute();
const isOpen = ref(false);

function closeMenu() {
  isOpen.value = false;
}

function openCart() {
  closeMenu();
  window.dispatchEvent(new Event("printly-cart-open"));
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") closeMenu();
}

watch(() => route.fullPath, closeMenu);
onMounted(() => window.addEventListener("keydown", handleKeydown));
onUnmounted(() => window.removeEventListener("keydown", handleKeydown));
</script>

<template>
  <div class="public-sidebar-shell">
    <div class="public-sidebar-mobile-bar">
      <RouterLink class="public-sidebar-brand" to="/" aria-label="Printly, inicio">
        <span class="public-sidebar-brand-mark">P</span>
        <span>print<span>ly</span></span>
      </RouterLink>
      <button
        class="public-sidebar-toggle"
        type="button"
        :aria-label="isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'"
        aria-controls="public-sidebar-panel"
        :aria-expanded="isOpen"
        @click="isOpen = !isOpen"
      >
        <span aria-hidden="true">{{ isOpen ? "×" : "☰" }}</span>
      </button>
    </div>
    <button
      v-if="isOpen"
      class="public-sidebar-backdrop"
      type="button"
      aria-hidden="true"
      aria-label="Cerrar menú"
      tabindex="-1"
      @click="closeMenu"
    />
    <aside id="public-sidebar-panel" class="public-sidebar" :class="{ 'public-sidebar-open': isOpen }" aria-label="Navegación principal">
      <div class="public-sidebar-heading">
        <RouterLink class="public-sidebar-brand" to="/" aria-label="Printly, inicio" @click="closeMenu">
          <span class="public-sidebar-brand-mark">P</span>
          <span>print<span>ly</span></span>
        </RouterLink>
        <button class="public-sidebar-close" type="button" aria-label="Cerrar menú" @click="closeMenu">×</button>
      </div>

      <p class="public-sidebar-label">{{ variant === "home" ? "DESCUBRE PRINTLY" : "EXPLORA LA TIENDA" }}</p>
      <nav class="public-sidebar-nav">
        <template v-if="variant === 'home'">
          <RouterLink class="public-sidebar-link" to="/store" @click="closeMenu"><span aria-hidden="true">▦</span>Tienda</RouterLink>
          <a class="public-sidebar-link" href="#historias" @click="closeMenu"><span aria-hidden="true">✳</span>Inspiración</a>
          <a class="public-sidebar-link" href="#beneficios" @click="closeMenu"><span aria-hidden="true">✦</span>Beneficios</a>
          <RouterLink class="public-sidebar-link" to="/store/access" @click="closeMenu"><span aria-hidden="true">♙</span>Mi cuenta</RouterLink>
        </template>
        <template v-else>
          <RouterLink class="public-sidebar-link" to="/store#productos" @click="closeMenu"><span aria-hidden="true">▦</span>Tienda</RouterLink>
          <RouterLink class="public-sidebar-link" to="/store/etiquetas" @click="closeMenu"><span aria-hidden="true">▤</span>Etiquetas</RouterLink>
          <RouterLink class="public-sidebar-link" to="/store/camisas" @click="closeMenu"><span aria-hidden="true">◇</span>Camisas y ropa</RouterLink>
          <RouterLink class="public-sidebar-link" to="/store/otros" @click="closeMenu"><span aria-hidden="true">✦</span>Otros productos</RouterLink>
          <RouterLink class="public-sidebar-link" :to="{ name: 'storefront-designer' }" @click="closeMenu"><span aria-hidden="true">✎</span>Personaliza</RouterLink>
          <RouterLink class="public-sidebar-link" to="/store#como-funciona" @click="closeMenu"><span aria-hidden="true">↗</span>Cómo funciona</RouterLink>
          <RouterLink class="public-sidebar-link" to="/store/access" @click="closeMenu"><span aria-hidden="true">♙</span>Mi cuenta</RouterLink>
        </template>
      </nav>

      <div class="public-sidebar-bottom">
        <button v-if="variant === 'store'" class="public-sidebar-link public-sidebar-cart" type="button" @click="openCart">
          <span aria-hidden="true">▣</span>Tu bolsa
          <span class="public-sidebar-cart-count">{{ cartCount ?? 0 }}</span>
        </button>
        <RouterLink v-else class="public-sidebar-cta" to="/store" @click="closeMenu">
          Explorar tienda <span aria-hidden="true">↗</span>
        </RouterLink>
        <p>Hecho para llevar tus ideas al mundo.</p>
      </div>
    </aside>
  </div>
</template>
