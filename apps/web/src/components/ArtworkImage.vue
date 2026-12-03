<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import api from "../services/api";

const props = defineProps<{ src: string; alt: string; failureLabel?: string }>();
const imageUrl = ref("");
const imageFailed = ref(false);
let currentObjectUrl = "";

async function loadImage(source: string) {
  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
  imageUrl.value = "";
  imageFailed.value = false;
  currentObjectUrl = "";
  try {
    const { data } = await api.get<Blob>(source, { responseType: "blob" });
    currentObjectUrl = URL.createObjectURL(data);
    imageUrl.value = currentObjectUrl;
  } catch {
    imageFailed.value = true;
  }
}

watch(() => props.src, loadImage);
onMounted(() => loadImage(props.src));
onBeforeUnmount(() => {
  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
});
</script>

<template>
  <img v-if="imageUrl" :src="imageUrl" :alt="alt" class="artwork-image" loading="lazy" />
  <span v-else class="artwork-image-placeholder" :role="imageFailed ? 'status' : undefined">{{ imageFailed ? props.failureLabel ?? "◇" : "◇" }}</span>
</template>
