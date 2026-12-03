<script setup lang="ts">
import { RouterLink } from "vue-router";

const currentYear = new Date().getFullYear();
</script>

<template>
  <footer class="public-footer">
    <div class="public-footer-main">
      <div class="public-footer-brand">
        <RouterLink class="public-footer-logo" to="/" aria-label="Printly, inicio">
          <span class="public-footer-mark">P</span>
          <span>print<span>ly</span></span>
        </RouterLink>
        <p>Un espacio para transformar ideas en diseños y productos que hablan de ti.</p>
        <RouterLink class="public-footer-cta" to="/store">Explora la tienda <span aria-hidden="true">↗</span></RouterLink>
      </div>

      <nav class="public-footer-column" aria-label="Explora la tienda">
        <h2>Explora</h2>
        <RouterLink to="/store#productos">Tienda</RouterLink>
        <RouterLink to="/store/etiquetas">Etiquetas y stickers</RouterLink>
        <RouterLink to="/store/camisas">Camisas y ropa</RouterLink>
        <RouterLink to="/store/otros">Otros productos</RouterLink>
        <RouterLink to="/store#personaliza">Personaliza</RouterLink>
      </nav>

      <nav class="public-footer-column" aria-label="Conoce Printly">
        <h2>Printly</h2>
        <RouterLink to="/store/nosotros">Nuestra misión</RouterLink>
        <RouterLink to="/store#como-funciona">Cómo funciona</RouterLink>
        <RouterLink to="/#historias">Inspiración</RouterLink>
      </nav>

      <nav class="public-footer-column" aria-label="Ayuda e información legal">
        <h2>Ayuda y legal</h2>
        <RouterLink to="/store/contacto">Contacto</RouterLink>
        <RouterLink to="/store/envios">Envíos y devoluciones</RouterLink>
        <RouterLink to="/store/terminos">Términos y condiciones</RouterLink>
        <RouterLink to="/store/privacidad">Aviso de privacidad</RouterLink>
      </nav>
    </div>

    <div class="public-footer-bottom">
      <span>© {{ currentYear }} Printly. Todos los derechos reservados.</span>
      <span>Diseñado para dar vida a tus ideas.</span>
    </div>
  </footer>
</template>
