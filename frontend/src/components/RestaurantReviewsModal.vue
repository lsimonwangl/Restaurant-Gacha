<script setup>
import { computed } from 'vue'
import { NModal, NSpin, NList, NListItem, NAvatar, NEmpty, NDivider } from 'naive-ui'

const props = defineProps({
  show: Boolean,
  place: Object,
  loading: Boolean
})

const emit = defineEmits(['close'])

const visible = computed({
  get: () => props.show,
  set: (v) => { if (!v) emit('close') }
})
</script>

<template>
  <n-modal v-model:show="visible" preset="card" :title="place?.name || ''" style="max-width: 600px;">
    <n-spin :show="loading">
      <div class="reviews-content">
        <div class="place-info">
          <p v-if="place?.formatted_address">{{ place.formatted_address }}</p>
          <p v-if="place?.formatted_phone_number">{{ place.formatted_phone_number }}</p>
          <p v-if="place?.rating" class="rating-line">
            ★ {{ place.rating }} <span class="rating-total">({{ place.user_ratings_total }} 則評論)</span>
          </p>
          <a v-if="place?.website" :href="place.website" target="_blank" class="website-link">官方網站</a>
        </div>

        <n-divider />

        <n-list v-if="place?.reviews && place.reviews.length > 0" :show-divider="false" style="max-height: 55vh; overflow-y: auto;">
          <n-list-item v-for="(review, index) in place.reviews" :key="index">
            <div class="review-item">
              <div class="review-header">
                <n-avatar round :size="40" :src="review.profile_photo_url" />
                <div>
                  <div class="reviewer-name">{{ review.author_name }}</div>
                  <div class="review-rating">{{ '★'.repeat(review.rating) }} <span class="review-time">{{ review.relative_time_description }}</span></div>
                </div>
              </div>
              <p class="review-text">{{ review.text }}</p>
            </div>
          </n-list-item>
        </n-list>
        <n-empty v-else description="暫無評論" style="padding: 2rem 0;" />
      </div>
    </n-spin>
  </n-modal>
</template>

<style scoped>
.place-info p {
    margin: 0.3rem 0;
    font-size: 0.95rem;
    color: var(--text-muted);
}

.rating-line {
    color: var(--primary-color) !important;
    font-weight: bold;
    font-size: 1.1rem;
}

.rating-total {
    font-size: 0.9rem;
    color: var(--text-muted);
    font-weight: normal;
}

.website-link {
    display: inline-block;
    margin-bottom: 0.5rem;
}

.review-item {
    width: 100%;
}

.review-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
}

.reviewer-name {
    font-weight: bold;
    font-size: 0.95rem;
    color: var(--text-main);
}

.review-rating {
    font-size: 0.85rem;
    color: var(--primary-color);
}

.review-time {
    color: var(--text-muted);
    margin-left: 5px;
    font-size: 0.8rem;
}

.review-text {
    font-size: 0.9rem;
    line-height: 1.5;
    color: var(--text-muted);
    white-space: pre-wrap;
    margin: 0;
}
</style>
