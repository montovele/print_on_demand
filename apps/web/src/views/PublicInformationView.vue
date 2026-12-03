<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";

interface InformationSection {
  title: string;
  paragraphs: string[];
  points?: string[];
}

interface InformationPage {
  kicker: string;
  title: string;
  intro: string;
  draft?: boolean;
  sections: InformationSection[];
}

const route = useRoute();
const aboutPage: InformationPage = {
  kicker: "PRINTLY · DISEÑA A TU MANERA",
  title: "Ideas que toman forma.",
  intro: "Creamos un espacio para explorar productos personalizables y convertir lo que imaginas en algo que puedes compartir.",
  sections: [],
};
const pages: Record<string, InformationPage> = {
  "public-about": aboutPage,
  "public-privacy": {
    kicker: "TRANSPARENCIA Y CONFIANZA",
    title: "Aviso de privacidad",
    intro: "Aquí explicamos qué información puede tratar Printly cuando creas una cuenta, diseñas o realizas un pedido.",
    draft: true,
    sections: [
      {
        title: "Responsable de tus datos",
        paragraphs: ["[COMPLETAR: razón social o nombre legal del responsable, domicilio y país de operación.]"],
      },
      {
        title: "Información que utilizamos",
        paragraphs: ["Según las funciones que utilices, podemos tratar:"],
        points: [
          "Nombre y correo electrónico para crear y administrar tu cuenta.",
          "Nombre de quien recibe, teléfono y domicilio de entrega para cotizar y enviar pedidos.",
          "Productos, variantes, cantidades, textos e imágenes que incluyas en un diseño o pedido.",
          "Datos del pedido y su estado de pago y envío.",
          "Nombre, calificación y contenido de reseñas o preguntas que publiques; este contenido puede mostrarse públicamente en la tienda.",
        ],
      },
      {
        title: "Para qué se utiliza",
        paragraphs: ["Utilizamos estos datos para habilitar tu cuenta, guardar los diseños que solicitas, preparar y dar seguimiento a tus pedidos, responder consultas, cotizar el envío, procesar pagos y proteger el servicio frente a usos indebidos."],
      },
      {
        title: "Servicios que participan",
        paragraphs: ["El pago se inicia en el flujo de Stripe. La dirección de destino se utiliza con UPS para consultar tarifas y gestionar el envío. Estos proveedores tratan la información necesaria para prestar sus servicios conforme a sus propios términos y avisos. Printly no pide los datos completos de tu tarjeta en sus formularios."],
      },
      {
        title: "Cookies y almacenamiento en tu dispositivo",
        paragraphs: ["La cuenta utiliza una cookie de sesión necesaria para iniciar sesión. La tienda guarda la bolsa en el almacenamiento local del navegador y puede guardar archivos de diseño en IndexedDB. Estos datos pueden permanecer en tu dispositivo hasta que los elimines desde la tienda o borres los datos guardados por el navegador."],
      },
      {
        title: "Conservación y seguridad",
        paragraphs: ["Los datos se conservan durante el tiempo necesario para operar la cuenta y gestionar pedidos, además de los plazos que resulten aplicables. [DEFINIR los periodos de conservación, eliminación y archivo.] Printly aplica controles técnicos y organizativos, pero ningún servicio conectado a internet puede prometer seguridad absoluta."],
      },
      {
        title: "Tus derechos y cómo contactarnos",
        paragraphs: ["Puedes solicitar acceso, corrección o eliminación de tus datos y plantear otras solicitudes reconocidas por la normativa aplicable. [COMPLETAR correo o canal de privacidad, procedimiento de atención y autoridad/jurisdicción aplicable.]"],
      },
    ],
  },
  "public-terms": {
    kicker: "INFORMACIÓN PARA COMPRAR",
    title: "Términos y condiciones",
    intro: "Estas condiciones describen las reglas generales para explorar, personalizar y comprar en Printly.",
    draft: true,
    sections: [
      {
        title: "Quién presta el servicio",
        paragraphs: ["[COMPLETAR: razón social o nombre legal, domicilio, país y datos de contacto del proveedor de la tienda.]"],
      },
      {
        title: "Productos y diseños personalizados",
        paragraphs: ["Las opciones disponibles, variantes y precios son los publicados en cada producto y pueden cambiar. Al cargar un diseño, declaras tener los derechos y permisos necesarios y autorizas su uso limitado para preparar el producto y gestionar tu pedido. No envíes contenido ilegal ni material sobre el que no tengas autorización."],
      },
      {
        title: "Pedidos y pagos",
        paragraphs: ["Los importes y el envío se verifican antes de abrir el pago. El pago se procesa mediante Stripe; el pedido pasa a preparación una vez confirmado el pago. La confirmación del proveedor de pago y la disponibilidad del producto forman parte del proceso de compra."],
      },
      {
        title: "Envíos",
        paragraphs: ["El costo de envío se cotiza con UPS según el destino y el contenido de la bolsa. La disponibilidad del servicio y la tarifa se confirman durante el checkout. Consulta la página de envíos para conocer las condiciones pendientes de completar."],
      },
      {
        title: "Cancelaciones, cambios y devoluciones",
        paragraphs: ["[DEFINIR antes de publicar: plazos, elegibilidad para productos personalizados, proceso para reportar defectos o daños, costos de devolución y canal de atención.] No se deben asumir excepciones o plazos que no estén publicados por el responsable de la tienda."],
      },
      {
        title: "Privacidad y contacto",
        paragraphs: ["El tratamiento de datos se explica en el aviso de privacidad. [COMPLETAR el canal oficial para dudas sobre pedidos, reclamaciones y derechos de privacidad.]"],
      },
    ],
  },
  "public-shipping": {
    kicker: "ENTREGA DE TU PEDIDO",
    title: "Envíos y devoluciones",
    intro: "Consulta las condiciones de entrega disponibles para tu pedido antes de pagar.",
    draft: true,
    sections: [
      {
        title: "Cotización y cobertura",
        paragraphs: ["La tienda consulta una tarifa de UPS con los datos del destino ingresados durante el checkout. La experiencia actual está configurada para destinos en México; que una dirección pueda cotizarse depende de la cobertura y del servicio disponible. La tarifa final se confirma nuevamente antes del pago."],
      },
      {
        title: "Preparación y seguimiento",
        paragraphs: ["La preparación del pedido comienza después de confirmar el pago. Cuando el pedido tenga información de envío, podrás consultar el seguimiento disponible desde la experiencia de compra."],
      },
      {
        title: "Cambios, daños y devoluciones",
        paragraphs: ["[COMPLETAR: plazo y canal para reportar un paquete dañado o un pedido incorrecto, condiciones para cambios/devoluciones, tratamiento de productos personalizados y quién cubre los costos de retorno.]"],
      },
      {
        title: "Tiempos de entrega",
        paragraphs: ["[PUBLICAR tiempos estimados solo después de confirmar los plazos reales de producción y transporte. La tarifa consultada no representa por sí misma una fecha garantizada de entrega.]"],
      },
    ],
  },
  "public-contact": {
    kicker: "ESTAMOS PARA AYUDAR",
    title: "Contacto",
    intro: "Queremos que tengas claridad antes, durante y después de crear tu pedido.",
    draft: true,
    sections: [
      {
        title: "Atención a clientes",
        paragraphs: ["[COMPLETAR correo oficial, horario de atención y tiempo de respuesta esperado.] Si ya realizaste una compra, incluye tu número de pedido. Nunca envíes contraseñas ni datos completos de tarjetas por correo o mensajería."],
      },
      {
        title: "Privacidad y datos personales",
        paragraphs: ["Para solicitudes sobre tus datos personales, utiliza el canal oficial que se indique aquí: [COMPLETAR correo o formulario de privacidad]."],
      },
      {
        title: "Tu cuenta y pedidos",
        paragraphs: ["Puedes iniciar sesión para revisar tu cuenta y la información disponible de tus pedidos."],
        points: ["Consulta el estado de pago y envío desde el flujo de compra.", "Revisa las opciones de productos en la tienda antes de confirmar tu pedido."],
      },
    ],
  },
};

const page = computed(() => pages[String(route.name)] ?? aboutPage);
</script>

<template>
  <main class="public-info-page">
    <div class="public-info-shell">
      <header class="public-info-hero">
        <span class="public-info-kicker"><i aria-hidden="true"></i>{{ page.kicker }}</span>
        <h1>{{ page.title }}</h1>
        <p>{{ page.intro }}</p>
      </header>

      <div v-if="page.draft" class="public-info-notice" role="note">
        <strong>Contenido provisional</strong>
        <span>Antes de publicar, completa los campos señalados y confirma esta información con el responsable de Printly.</span>
      </div>

      <template v-if="route.name === 'public-about'">
        <section class="public-info-purpose" aria-label="Propósito de Printly">
          <article>
            <span>01 · NUESTRA MISIÓN</span>
            <h2>Hacer tangible cada idea.</h2>
            <p>Acercar herramientas de personalización para que personas, equipos y marcas puedan expresar lo que imaginan en productos hechos a su manera.</p>
          </article>
          <article>
            <span>02 · NUESTRA VISIÓN</span>
            <h2>Un mundo con más identidad.</h2>
            <p>Construir una experiencia creativa y clara donde diseñar algo propio sea sencillo, inspirador y accesible.</p>
          </article>
        </section>

        <section class="public-info-values">
          <div>
            <span class="public-info-kicker">LO QUE NOS GUÍA</span>
            <h2>Crear con intención.</h2>
          </div>
          <div class="public-info-value-grid">
            <article><span aria-hidden="true">✳</span><h3>Creatividad</h3><p>Tu idea es el punto de partida; las herramientas están para ayudarte a explorarla.</p></article>
            <article><span aria-hidden="true">◇</span><h3>Claridad</h3><p>Queremos que puedas revisar opciones, variantes y precios antes de avanzar.</p></article>
            <article><span aria-hidden="true">♡</span><h3>Expresión personal</h3><p>Diseños y objetos cotidianos pueden contar algo que importa para ti.</p></article>
          </div>
        </section>

        <section class="public-info-steps">
          <span class="public-info-kicker">DE LA IDEA AL OBJETO</span>
          <h2>Tu proceso, en tres pasos.</h2>
          <ol>
            <li><b>01</b><span><strong>Explora</strong>Encuentra un producto y revisa sus opciones.</span></li>
            <li><b>02</b><span><strong>Personaliza</strong>Agrega tu arte o texto y revisa la vista previa.</span></li>
            <li><b>03</b><span><strong>Confirma</strong>Verifica envío y total antes de continuar al pago.</span></li>
          </ol>
        </section>
      </template>

      <div v-else class="public-info-sections">
        <section v-for="(section, index) in page.sections" :key="section.title">
          <span class="public-info-section-number">{{ String(index + 1).padStart(2, "0") }}</span>
          <div>
            <h2>{{ section.title }}</h2>
            <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
            <ul v-if="section.points">
              <li v-for="point in section.points" :key="point">{{ point }}</li>
            </ul>
          </div>
        </section>
      </div>

      <div class="public-info-end">
        <p>¿Listo para convertir una idea en algo tuyo?</p>
        <RouterLink to="/store" class="public-info-button">Explora Printly <span aria-hidden="true">→</span></RouterLink>
      </div>
    </div>
  </main>
</template>
