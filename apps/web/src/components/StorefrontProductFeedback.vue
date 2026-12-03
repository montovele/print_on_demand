<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";
import api, { getErrorMessage } from "../services/api";

interface StorefrontReview {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
}

interface StorefrontQuestion {
  id: string;
  authorName: string;
  question: string;
  createdAt: string;
}

interface StorefrontFeedback {
  averageRating: number;
  reviewCount: number;
  reviews: StorefrontReview[];
  questionCount: number;
  questions: StorefrontQuestion[];
}

const props = defineProps<{
  productId: string;
  productName: string;
  resource: "sticker" | "product";
}>();

const emptyFeedback = (): StorefrontFeedback => ({
  averageRating: 0,
  reviewCount: 0,
  reviews: [],
  questionCount: 0,
  questions: [],
});

const feedback = ref<StorefrontFeedback>(emptyFeedback());
const feedbackLoading = ref(false);
const feedbackError = ref("");
const feedbackForm = ref<"review" | "question" | null>(null);
const feedbackFormError = ref("");
const feedbackNotice = ref("");
const feedbackSubmitting = ref(false);
const reviewAuthorName = ref("");
const reviewRating = ref(5);
const reviewTitle = ref("");
const reviewBody = ref("");
const questionAuthorName = ref("");
const questionBody = ref("");
let feedbackRequestId = 0;

function getFeedbackEndpoint(resource: "sticker" | "product", productId: string) {
  const collection = resource === "sticker" ? "stickers" : "products";
  return `/storefront/${collection}/${encodeURIComponent(productId)}`;
}

function resetDrafts() {
  reviewAuthorName.value = "";
  reviewRating.value = 5;
  reviewTitle.value = "";
  reviewBody.value = "";
  questionAuthorName.value = "";
  questionBody.value = "";
}

async function loadFeedback(resource: "sticker" | "product", productId: string) {
  const requestId = ++feedbackRequestId;
  feedbackLoading.value = true;
  feedbackError.value = "";
  try {
    const { data } = await api.get<StorefrontFeedback>(`${getFeedbackEndpoint(resource, productId)}/feedback`);
    if (requestId !== feedbackRequestId || props.productId !== productId || props.resource !== resource) return;
    feedback.value = data;
  } catch (error) {
    if (requestId === feedbackRequestId && props.productId === productId && props.resource === resource) {
      feedbackError.value = getErrorMessage(error);
    }
  } finally {
    if (requestId === feedbackRequestId) feedbackLoading.value = false;
  }
}

watch(
  () => [props.resource, props.productId] as const,
  ([resource, productId]) => {
    feedbackRequestId += 1;
    feedback.value = emptyFeedback();
    feedbackLoading.value = false;
    feedbackError.value = "";
    feedbackForm.value = null;
    feedbackFormError.value = "";
    feedbackNotice.value = "";
    feedbackSubmitting.value = false;
    resetDrafts();
    void loadFeedback(resource, productId);
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  feedbackRequestId += 1;
});

function toggleFeedbackForm(form: "review" | "question") {
  feedbackForm.value = feedbackForm.value === form ? null : form;
  feedbackFormError.value = "";
  feedbackNotice.value = "";
}

function formatFeedbackDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" }).format(new Date(value));
}

async function submitReview() {
  const productId = props.productId;
  const resource = props.resource;
  if (feedbackSubmitting.value) return;
  feedbackSubmitting.value = true;
  feedbackFormError.value = "";
  feedbackNotice.value = "";
  try {
    await api.post(`${getFeedbackEndpoint(resource, productId)}/reviews`, {
      authorName: reviewAuthorName.value,
      rating: reviewRating.value,
      title: reviewTitle.value,
      body: reviewBody.value,
    });
    if (props.productId !== productId || props.resource !== resource) return;
    resetDrafts();
    feedbackForm.value = null;
    feedbackNotice.value = "Gracias, tu reseña ya está publicada.";
    await loadFeedback(resource, productId);
  } catch (error) {
    if (props.productId === productId && props.resource === resource) {
      feedbackFormError.value = getErrorMessage(error);
    }
  } finally {
    if (props.productId === productId && props.resource === resource) {
      feedbackSubmitting.value = false;
    }
  }
}

async function submitQuestion() {
  const productId = props.productId;
  const resource = props.resource;
  if (feedbackSubmitting.value) return;
  feedbackSubmitting.value = true;
  feedbackFormError.value = "";
  feedbackNotice.value = "";
  try {
    await api.post(`${getFeedbackEndpoint(resource, productId)}/questions`, {
      authorName: questionAuthorName.value,
      question: questionBody.value,
    });
    if (props.productId !== productId || props.resource !== resource) return;
    resetDrafts();
    feedbackForm.value = null;
    feedbackNotice.value = "Gracias, tu pregunta ya está publicada.";
    await loadFeedback(resource, productId);
  } catch (error) {
    if (props.productId === productId && props.resource === resource) {
      feedbackFormError.value = getErrorMessage(error);
    }
  } finally {
    if (props.productId === productId && props.resource === resource) {
      feedbackSubmitting.value = false;
    }
  }
}
</script>

<template>
  <section class="sticker-feedback-section" :aria-label="`Reseñas y preguntas sobre ${productName}`">
    <div class="sticker-feedback-header">
      <div>
        <span class="store-kicker">OPINIONES DE CLIENTES</span>
        <h3>Reseñas y preguntas</h3>
        <div class="sticker-feedback-summary">
          <strong>{{ feedback.reviewCount ? feedback.averageRating.toFixed(1) : "—" }}</strong>
          <span v-if="feedback.reviewCount" class="sticker-feedback-stars" role="img" :aria-label="`${feedback.averageRating.toFixed(1)} de 5 estrellas`">
            <span v-for="star in 5" :key="star" :class="{ 'is-filled': star <= Math.round(feedback.averageRating) }">★</span>
          </span>
          <span>{{ feedback.reviewCount }} reseñas</span>
        </div>
      </div>
      <div class="sticker-feedback-actions">
        <button type="button" :aria-expanded="feedbackForm === 'review'" @click="toggleFeedbackForm('review')">Write a Review</button>
        <button type="button" :aria-expanded="feedbackForm === 'question'" @click="toggleFeedbackForm('question')">Ask a Question</button>
      </div>
    </div>
    <p class="sticker-feedback-privacy">Las reseñas y preguntas se publican para todos los visitantes.</p>
    <p v-if="feedbackNotice" class="sticker-feedback-notice" role="status">{{ feedbackNotice }}</p>
    <p v-if="feedbackFormError" class="store-inline-error" role="alert">{{ feedbackFormError }}</p>
    <form v-if="feedbackForm === 'review'" class="sticker-feedback-form" @submit.prevent="submitReview">
      <h4>Escribe tu reseña</h4>
      <label>
        <span>Tu nombre</span>
        <input v-model="reviewAuthorName" type="text" autocomplete="name" minlength="2" maxlength="80" required>
      </label>
      <fieldset class="sticker-rating-input">
        <legend>Tu calificación</legend>
        <div role="group" aria-label="Calificación de una a cinco estrellas">
          <button v-for="star in 5" :key="star" type="button" :aria-label="`${star} de 5 estrellas`" :aria-pressed="reviewRating === star" @click="reviewRating = star">
            <span :class="{ 'is-filled': star <= reviewRating }">★</span>
          </button>
        </div>
      </fieldset>
      <label>
        <span>Título</span>
        <input v-model="reviewTitle" type="text" minlength="3" maxlength="120" required>
      </label>
      <label>
        <span>Tu reseña</span>
        <textarea v-model="reviewBody" minlength="10" maxlength="2000" rows="4" required></textarea>
      </label>
      <div class="sticker-feedback-form-actions">
        <button type="button" @click="toggleFeedbackForm('review')">Cancelar</button>
        <button type="submit" :disabled="feedbackSubmitting">{{ feedbackSubmitting ? "Publicando…" : "Publicar reseña" }}</button>
      </div>
    </form>
    <form v-if="feedbackForm === 'question'" class="sticker-feedback-form" @submit.prevent="submitQuestion">
      <h4>Haz una pregunta</h4>
      <label>
        <span>Tu nombre</span>
        <input v-model="questionAuthorName" type="text" autocomplete="name" minlength="2" maxlength="80" required>
      </label>
      <label>
        <span>Tu pregunta</span>
        <textarea v-model="questionBody" minlength="10" maxlength="2000" rows="4" required></textarea>
      </label>
      <div class="sticker-feedback-form-actions">
        <button type="button" @click="toggleFeedbackForm('question')">Cancelar</button>
        <button type="submit" :disabled="feedbackSubmitting">{{ feedbackSubmitting ? "Publicando…" : "Publicar pregunta" }}</button>
      </div>
    </form>
    <p v-if="feedbackLoading" class="sticker-feedback-empty" role="status">Cargando opiniones…</p>
    <div v-else-if="feedbackError" class="sticker-feedback-load-error" role="alert">
      <p>No se pudieron cargar las opiniones. {{ feedbackError }}</p>
      <button type="button" @click="loadFeedback(resource, productId)">Volver a intentar</button>
    </div>
    <template v-else>
      <div class="sticker-feedback-list">
        <h4>Reseñas recientes</h4>
        <p v-if="!feedback.reviews.length" class="sticker-feedback-empty">Aún no hay reseñas. Sé la primera persona en compartir su opinión.</p>
        <article v-for="review in feedback.reviews" :key="review.id" class="sticker-review-card">
          <div class="sticker-review-card-heading">
            <div>
              <strong>{{ review.title }}</strong>
              <span class="sticker-feedback-stars" role="img" :aria-label="`${review.rating} de 5 estrellas`">
                <span v-for="star in 5" :key="star" :class="{ 'is-filled': star <= review.rating }">★</span>
              </span>
            </div>
            <time :datetime="review.createdAt">{{ formatFeedbackDate(review.createdAt) }}</time>
          </div>
          <p>{{ review.body }}</p>
          <span class="sticker-review-author">Por {{ review.authorName }}</span>
        </article>
      </div>
      <div class="sticker-feedback-list sticker-question-list">
        <h4>Preguntas de clientes <span>({{ feedback.questionCount }})</span></h4>
        <p v-if="!feedback.questions.length" class="sticker-feedback-empty">Todavía no hay preguntas sobre este producto.</p>
        <article v-for="question in feedback.questions" :key="question.id" class="sticker-question-card">
          <p>{{ question.question }}</p>
          <div><span>{{ question.authorName }}</span><time :datetime="question.createdAt">{{ formatFeedbackDate(question.createdAt) }}</time></div>
        </article>
      </div>
    </template>
  </section>
</template>
