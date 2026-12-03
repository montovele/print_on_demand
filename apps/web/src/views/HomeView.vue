<script setup lang="ts">
import { RouterLink } from "vue-router";
import PublicSidebar from "../components/PublicSidebar.vue";
import PublicFooter from "../components/PublicFooter.vue";
</script>

<template>
  <div class="public-app-layout">
    <PublicSidebar variant="home" />
    <main class="public-page-content home-page">

    <section class="home-hero">
      <div class="home-hero-copy">
        <span class="home-eyebrow"><i></i> HECHO PARA TUS IDEAS</span>
        <h1>Tu marca.<br />Tu estilo.<br /><em>En todas partes.</em></h1>
        <p>Stickers y productos personalizados para convertir tus ideas en algo que puedes tocar, compartir y llevar contigo.</p>
        <div class="home-hero-actions">
          <RouterLink class="home-primary-button" to="/store">Descubre la tienda <span>→</span></RouterLink>
          <a class="home-text-link" href="#historias">Encuentra inspiración <span>↓</span></a>
        </div>
        <div class="home-proof"><span aria-hidden="true">✳</span> Explora camisetas, tazas, accesorios y stickers.</div>
      </div>

      <div class="home-collage" aria-label="Composición ilustrativa de stickers y productos Printly">
        <div class="home-collage-sun"></div>
        <div class="home-sticker home-sticker-blue"><span>IDEAS<br />QUE PEGAN</span></div>
        <div class="home-sticker home-sticker-yellow"><span>HECHO<br />A TU ESTILO</span></div>
        <div class="home-sticker home-sticker-flower" aria-hidden="true">✳</div>
        <div class="home-collage-caption">CREA · PERSONALIZA · COMPARTE</div>
        <span class="home-collage-star home-collage-star-one" aria-hidden="true">✦</span>
        <span class="home-collage-star home-collage-star-two" aria-hidden="true">✳</span>
      </div>
      <span class="home-hero-index" aria-hidden="true">01 — PRINTLY</span>
    </section>

    <section class="home-trust-strip" aria-label="Ventajas de Printly">
      <span>IDEAS SIN LÍMITES</span><i>✳</i><span>DISEÑO A TU MANERA</span><i>✳</i><span>HECHO PARA COMPARTIR</span>
    </section>

    <section id="historias" class="home-stories">
      <div class="home-stories-heading">
        <div>
          <span class="home-eyebrow">HISTORIAS DE USO · IDEAS PARA INSPIRARTE</span>
          <h2>Una idea puede acompañarte <em>a todas partes.</em></h2>
        </div>
        <p>Fotografías de referencia para inspirarte; consulta los productos y opciones disponibles en la tienda.</p>
      </div>
      <div class="home-story-grid">
        <article class="home-story-card">
          <div class="home-story-image home-story-image-shirt">
            <img src="/images/home/person-shirt.jpg" alt="Fotografía de una mujer usando una camiseta blanca" loading="lazy" />
            <span class="home-story-tag">CAMISETAS</span>
            <a class="home-photo-credit" href="https://www.pexels.com/photo/woman-wearing-a-white-crew-neck-t-shirt-and-denim-pants-8217313/" target="_blank" rel="noopener noreferrer">MART PRODUCTION · Pexels ↗</a>
          </div>
          <div class="home-story-copy">
            <span>PARA TU MARCA O EQUIPO</span>
            <h3>Tu identidad, también en lo que vistes.</h3>
            <p>Explora camisetas personalizables para llevar un diseño propio o crear prendas para tu proyecto.</p>
            <RouterLink to="/store#camisas">Descubre las camisas <b>↗</b></RouterLink>
          </div>
        </article>
        <article class="home-story-card">
          <div class="home-story-image home-story-image-mug">
            <img src="/images/home/person-mug.jpg" alt="Fotografía de una mujer sosteniendo una taza blanca" loading="lazy" />
            <span class="home-story-tag">TAZAS</span>
            <a class="home-photo-credit" href="https://www.pexels.com/photo/a-woman-holding-a-mug-8546866/" target="_blank" rel="noopener noreferrer">Kaboompics · Pexels ↗</a>
          </div>
          <div class="home-story-copy">
            <span>PARA UN REGALO PERSONAL</span>
            <h3>Un detalle que empieza con una taza.</h3>
            <p>Una frase, una ilustración o un recuerdo puede convertir un objeto cotidiano en algo especial.</p>
            <RouterLink to="/store#personaliza">Personaliza una taza <b>↗</b></RouterLink>
          </div>
        </article>
        <article class="home-story-card">
          <div class="home-story-image home-story-image-tote">
            <img src="/images/home/person-tote.jpg" alt="Fotografía de un hombre con una bolsa tote de tela" loading="lazy" />
            <span class="home-story-tag">ACCESORIOS</span>
            <a class="home-photo-credit" href="https://www.pexels.com/photo/man-in-black-clothing-holding-a-white-shopping-bag-6786900/" target="_blank" rel="noopener noreferrer">Artem Podrez · Pexels ↗</a>
          </div>
          <div class="home-story-copy">
            <span>PARA ACOMPAÑARTE</span>
            <h3>Lleva tus diseños en el día a día.</h3>
            <p>Personaliza bolsas, termos y otros productos; suma stickers para darles un toque extra.</p>
            <RouterLink to="/store#personaliza">Explora los productos <b>↗</b></RouterLink>
          </div>
        </article>
      </div>
    </section>

    <section id="beneficios" class="home-benefits">
      <div class="home-section-heading">
        <span class="home-eyebrow">DISEÑA A TU MANERA</span>
        <h2>De una idea a algo <em>hecho por ti.</em></h2>
        <p>Explora productos, personaliza tus diseños y revisa las opciones disponibles antes de continuar.</p>
      </div>
      <div class="home-benefit-grid">
        <article class="home-benefit-card home-benefit-card-blue">
          <span class="home-benefit-number">01</span>
          <div class="home-benefit-icon" aria-hidden="true">✳</div>
          <h3>Encuentra tu producto</h3>
          <p>Descubre stickers, camisetas, tazas y accesorios en la tienda.</p>
          <RouterLink to="/store">Ver la tienda <span>↗</span></RouterLink>
        </article>
        <article class="home-benefit-card home-benefit-card-yellow">
          <span class="home-benefit-number">02</span>
          <div class="home-benefit-icon" aria-hidden="true">✎</div>
          <h3>Diseña a tu manera</h3>
          <p>Sube tu arte, agrega texto y revisa la vista previa de los productos compatibles.</p>
          <RouterLink to="/store#personaliza">Crear mi diseño <span>↗</span></RouterLink>
        </article>
        <article class="home-benefit-card home-benefit-card-pink">
          <span class="home-benefit-number">03</span>
          <div class="home-benefit-icon" aria-hidden="true">♡</div>
          <h3>Elige con claridad</h3>
          <p>Consulta variantes, detalles y precios publicados en cada producto.</p>
          <RouterLink to="/store#productos">Ver opciones <span>↗</span></RouterLink>
        </article>
      </div>
    </section>

    <section class="home-bottom-cta">
      <div>
        <span class="home-eyebrow">TU PRÓXIMA IDEA EMPIEZA AQUÍ</span>
        <h2>¿Qué vas a crear hoy?</h2>
      </div>
      <RouterLink class="home-light-button" to="/store">Explora Printly <span>→</span></RouterLink>
      <span class="home-cta-decoration" aria-hidden="true">✳</span>
    </section>

    <PublicFooter />
    </main>
  </div>
</template>
