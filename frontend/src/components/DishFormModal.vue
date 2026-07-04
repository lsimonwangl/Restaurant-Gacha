<script setup>
import { ref, computed, watch } from 'vue'
import { NModal, NForm, NFormItem, NInput, NSelect, NButton, NSpace } from 'naive-ui'

const props = defineProps({
  modelValue: Boolean, // show
  dish: {
    type: Object,
    default: () => ({ name: '', description: '', rarity: 'common' })
  },
  isEdit: {
    type: Boolean,
    default: false
  },
  loading: Boolean
})

const emit = defineEmits(['update:modelValue', 'submit'])

const show = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

const formData = ref({ ...props.dish })
const selectedFile = ref(null)

const rarityOptions = [
  { label: '普通 (Common)', value: 'common' },
  { label: '稀有 (Rare)', value: 'rare' },
  { label: '史詩 (Epic)', value: 'epic' },
  { label: '傳說 (Legend)', value: 'legend' }
]

// Watch for changes in props.dish to update local formData when opening modal
watch(() => props.dish, (newVal) => {
    formData.value = { ...newVal }
    if (!formData.value.rarity) formData.value.rarity = 'common'
    selectedFile.value = null
})

const handleFileUpload = (event) => {
    selectedFile.value = event.target.files[0]
}

const submit = () => {
    if (!formData.value.name) return alert('請輸入名稱')

    // Pass raw data + file to parent to handle API call
    emit('submit', {
        data: formData.value,
        file: selectedFile.value
    })
}
</script>

<template>
  <n-modal v-model:show="show" preset="card" :title="isEdit ? '編輯餐廳' : '新增餐廳'" style="max-width: 450px;">
    <n-form label-placement="top">
      <n-form-item label="餐廳名稱" required>
        <n-input v-model:value="formData.name" placeholder="餐廳名稱" />
      </n-form-item>
      <n-form-item label="描述">
        <n-input v-model:value="formData.description" placeholder="描述" />
      </n-form-item>
      <n-form-item :label="isEdit ? '更換圖片 (留空則不變)' : '餐廳圖片'">
        <input type="file" @change="handleFileUpload" accept="image/*" class="file-input">
      </n-form-item>
      <n-form-item label="稀有度">
        <n-select v-model:value="formData.rarity" :options="rarityOptions" />
      </n-form-item>
    </n-form>
    <template #footer>
      <n-space justify="end">
        <n-button @click="show = false">取消</n-button>
        <n-button type="primary" :loading="loading" @click="submit">
          {{ isEdit ? '儲存' : '建立' }}
        </n-button>
      </n-space>
    </template>
  </n-modal>
</template>

<style scoped>
.file-input {
  color: var(--text-muted);
  font-size: 0.9rem;
  width: 100%;
}
</style>
