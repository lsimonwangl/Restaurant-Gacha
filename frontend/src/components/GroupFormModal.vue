<script setup>
import { ref, computed, watch } from 'vue'
import { NModal, NForm, NFormItem, NInput, NSwitch, NButton, NSpace } from 'naive-ui'

const props = defineProps({
  modelValue: Boolean,
  group: {
    type: Object,
    default: () => ({ name: '', description: '', is_public: false })
  },
  isEdit: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'submit'])

const show = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

const formData = ref({ ...props.group })

watch(() => props.group, (newVal) => {
    formData.value = { ...newVal }
})

const submit = () => {
    if (!formData.value.name) return alert('請輸入名稱')
    emit('submit', formData.value)
}
</script>

<template>
  <n-modal v-model:show="show" preset="card" :title="isEdit ? '編輯群組' : '新增群組'" style="max-width: 450px;">
    <n-form label-placement="top">
      <n-form-item label="群組名稱" required>
        <n-input v-model:value="formData.name" placeholder="群組名稱 (例如: 公司附近)" />
      </n-form-item>
      <n-form-item label="描述">
        <n-input v-model:value="formData.description" placeholder="描述" />
      </n-form-item>
      <n-form-item label="設為公開">
        <n-switch v-model:value="formData.is_public" />
      </n-form-item>
    </n-form>
    <template #footer>
      <n-space justify="end">
        <n-button @click="show = false">取消</n-button>
        <n-button type="primary" @click="submit">{{ isEdit ? '儲存' : '建立' }}</n-button>
      </n-space>
    </template>
  </n-modal>
</template>
