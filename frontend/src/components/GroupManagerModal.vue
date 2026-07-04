<script setup>
import { computed } from 'vue'
import { NModal, NList, NListItem, NTag, NButton, NSpace, NEmpty } from 'naive-ui'

const props = defineProps({
    modelValue: Boolean,
    groups: Array
})

const emit = defineEmits(['update:modelValue', 'toggle-public', 'edit', 'delete'])

const show = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v)
})

const ownGroups = computed(() => (props.groups || []).filter(g => g.is_owner))
</script>

<template>
  <n-modal v-model:show="show" preset="card" title="管理我的群組" style="max-width: 480px;">
    <n-list v-if="ownGroups.length > 0" hoverable style="max-height: 400px; overflow-y: auto;">
      <n-list-item v-for="g in ownGroups" :key="g.id">
        <div class="manage-item">
          <span class="group-name">{{ g.name }}</span>
          <n-tag
            :type="g.is_public ? 'success' : 'default'"
            size="small"
            style="cursor: pointer;"
            @click="$emit('toggle-public', g)"
          >
            {{ g.is_public ? '公開中' : '私人' }}
          </n-tag>
          <n-space :size="8">
            <n-button size="small" @click="$emit('edit', g)">編輯</n-button>
            <n-button size="small" type="error" ghost @click="$emit('delete', g)">刪除</n-button>
          </n-space>
        </div>
      </n-list-item>
    </n-list>
    <n-empty v-else description="你還沒有建立任何群組。" />
    <template #footer>
      <n-space justify="end">
        <n-button @click="show = false">關閉</n-button>
      </n-space>
    </template>
  </n-modal>
</template>

<style scoped>
.manage-item {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.group-name {
    font-weight: 600;
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
</style>
