<script setup>
import { ref, watch, computed } from 'vue'
import { NModal, NButton, NSpace, NSpin, NEmpty } from 'naive-ui'
import { groupsApi } from '../api/groups'
import { dishesApi } from '../api/dishes'
import DishCard from './DishCard.vue'

const props = defineProps({
    modelValue: Boolean,
    group: Object
})

const emit = defineEmits(['update:modelValue'])

const groupDishes = ref([])
const loadingDishes = ref(false)

// Expansion Logic
const expandedDishId = ref(null)
const wrapperHeights = ref({})

const toggleExpand = (id, event) => {
    if (expandedDishId.value === id) {
        expandedDishId.value = null
        return
    }
    const card = event.target.closest('.dish-card')
    const wrapper = card?.parentElement
    if (wrapper) {
        wrapperHeights.value[id] = wrapper.offsetHeight
    }
    expandedDishId.value = id
}

const closeExpand = () => {
    expandedDishId.value = null
    wrapperHeights.value = {}
}

const fetchDishes = async () => {
    if (!props.group) return;
    loadingDishes.value = true
    groupDishes.value = []
    try {
        const res = await groupsApi.getDishes(props.group.id)
        groupDishes.value = res.data
    } catch (e) {
        alert('無法載入餐廳列表')
    } finally {
        loadingDishes.value = false
    }
}

const importAll = async () => {
    if (!props.group) return;
    if (!confirm(`確定要將「${props.group.name}」的所有餐廳匯入到你的清單嗎？`)) return;
    
    try {
        const res = await dishesApi.importFromGroup(props.group.id);
        alert(`成功匯入 ${res.data.count} 間餐廳！`);
    } catch (e) {
        alert('匯入失敗: ' + (e.response?.data?.message || e.message));
    }
}

const importOne = async (dish) => {
    if (!confirm(`確定要匯入「${dish.name}」嗎？`)) return;
    try {
        const res = await dishesApi.importOne(dish.id);
        if (res.data.isNew) {
            alert(`成功匯入「${dish.name}」！`);
        } else {
            alert(`您已經擁有「${dish.name}」了 (已自動略過以防重複)`);
        }
    } catch (e) {
        alert('匯入失敗: ' + (e.response?.data?.message || e.message));
    }
}

const show = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
})

const closeModal = () => {
    emit('update:modelValue', false)
}

watch(() => props.modelValue, (newVal) => {
    if (newVal) {
        fetchDishes()
    } else {
        closeExpand()
    }
})
</script>

<template>
    <n-modal v-model:show="show" preset="card" style="max-width: 900px;">
        <template #header>
            <div class="modal-header-row">
                <h3 style="margin: 0;">{{ group?.name }} <span class="text-muted" style="font-size: 0.9em;">- 餐廳列表</span></h3>

                <div v-if="group?.is_owner" class="badge-owner">我分享的</div>
                <div v-else class="owner-info">
                    <img v-if="group?.owner_avatar" :src="group.owner_avatar" class="owner-avatar">
                    <span v-else class="owner-avatar-placeholder"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/></svg></span>
                    <span class="group-owner">by {{ group?.owner_name || '使用者' }}</span>
                </div>
            </div>
        </template>

        <div class="modal-body-scroll">
            <!-- Backdrop for expanded card -->
            <transition name="fade">
            <div v-if="expandedDishId" class="click-outside-overlay" @click.stop="closeExpand"></div>
            </transition>

            <n-spin :show="loadingDishes">
                <n-empty v-if="!loadingDishes && groupDishes.length === 0" description="此群組還沒有任何餐廳。" style="padding: 2rem 0;" />
                <div v-else class="dish-grid-modal">
                    <div v-for="dish in groupDishes"
                        :key="dish.id"
                        class="card-wrapper"
                        :style="{ height: expandedDishId === dish.id ? wrapperHeights[dish.id] + 'px' : 'auto' }">

                        <DishCard
                            :dish="dish"
                            :is-expanded="expandedDishId === dish.id"
                            :show-tags="false"
                            @toggle-expand="(e) => toggleExpand(dish.id, e)"
                        >
                            <template #actions>
                                <button v-if="!group.is_owner" class="btn-small full-width" @click.stop="importOne(dish)">
                                    匯入
                                </button>
                            </template>
                        </DishCard>
                    </div>
                </div>
            </n-spin>
        </div>

        <template #footer>
            <n-space justify="end">
                <n-button v-if="!group?.is_owner" type="primary" @click="importAll">匯入所有餐廳</n-button>
                <n-button @click="closeModal">關閉</n-button>
            </n-space>
        </template>
    </n-modal>
</template>

<style scoped>
/* Replicate necessary styles from ExploreView */
.text-muted { color: var(--text-muted); }

.modal-body-scroll {
    max-height: 60vh;
    overflow-y: auto;
    position: relative;
}

.modal-header-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    gap: 1rem;
}

.modal-header-row h3 {
    margin: 0;
    color: var(--primary-color);
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.owner-info {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.owner-avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid rgba(255, 255, 255, 0.2);
}

.owner-avatar-placeholder {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.9rem;
}

.badge-owner {
    font-size: 0.7rem;
    background: var(--primary-color);
    color: #1b1608;
    padding: 2px 6px;
    border-radius: 2px;
}

.group-owner {
    font-size: 0.85rem;
    color: var(--text-muted);
}

.dish-grid-modal {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); 
    gap: 1.5rem;
    margin-top: 1rem;
    padding-right: 0.5rem;
    align-items: stretch; 
}

.card-wrapper {
  position: relative;
}

.btn-small {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
  background: transparent;
  border: 1px solid rgba(255,255,255,0.2);
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-small:hover {
  background: rgba(255,255,255,0.1);
  color: var(--text-main);
  border-color: rgba(255,255,255,0.4);
}

.click-outside-overlay {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: rgba(0,0,0,0.6); 
    backdrop-filter: blur(2px);
    border-radius: 0; /* Full screen, no radius needed */
    cursor: default;
}
.full-width { width: 100%; }
</style>
