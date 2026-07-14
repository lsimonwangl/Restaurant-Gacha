<script setup>
import { ref } from 'vue'
import { NForm, NFormItem, NInput, NButton, NAlert } from 'naive-ui'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'

const name = ref('')
const email = ref('')
const password = ref('')
const authStore = useAuthStore()
const router = useRouter()
const errorMsg = ref('')

const handleRegister = async () => {
  try {
    await authStore.register({ name: name.value, email: email.value, password: password.value })
    router.push('/')
  } catch (err) {
    errorMsg.value = '註冊失敗，請稍後再試'
  }
}
</script>

<template>
  <div class="auth-container">
    <div class="glass-panel auth-card">
      <p class="kicker" style="justify-content: center; margin-bottom: 1.5rem;">Join the Table</p>
      <h2 style="text-align: center; margin-bottom: 2.5rem; font-size: 2rem;">建立帳號</h2>
      
      <n-form @submit.prevent="handleRegister">
        <n-form-item label="名稱" required>
          <n-input v-model:value="name" placeholder="您的暱稱" />
        </n-form-item>
        <n-form-item label="Email" required>
          <n-input v-model:value="email" placeholder="name@example.com" />
        </n-form-item>
        <n-form-item label="密碼" required>
          <n-input v-model:value="password" type="password" show-password-on="click" placeholder="••••••••" @keyup.enter="handleRegister" />
        </n-form-item>

        <n-alert v-if="errorMsg" type="error" :show-icon="false" style="margin-bottom: 1rem;">
          {{ errorMsg }}
        </n-alert>

        <n-button type="primary" block attr-type="submit" :loading="authStore.loading" @click="handleRegister">
          註冊
        </n-button>
      </n-form>

      <p style="text-align: center; margin-top: 1.5rem; color: var(--secondary-color);">
        已經有帳號？ <RouterLink to="/login">登入</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 80vh;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  padding: 3.5rem 3rem;
}

.kicker::after {
  content: '';
  width: 2.5rem;
  height: 1px;
  background: var(--primary-color);
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--secondary-color);
  font-size: 0.9rem;
}

.required-asterisk {
  color: #c9695c;
  margin-left: 4px;
}
</style>
