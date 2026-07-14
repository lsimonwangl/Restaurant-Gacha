<script setup>
import { ref } from 'vue'
import { NForm, NFormItem, NInput, NButton, NAlert } from 'naive-ui'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'

const email = ref('')
const password = ref('')
const authStore = useAuthStore()
const router = useRouter()
const errorMsg = ref('')

const handleLogin = async () => {
  try {
    await authStore.login({ email: email.value, password: password.value })
    router.push('/')
  } catch (err) {
    errorMsg.value = '登入失敗，請檢查帳號密碼'
  }
}
</script>

<template>
  <div class="auth-container">
    <div class="glass-panel auth-card">
      <p class="kicker" style="justify-content: center; margin-bottom: 1.5rem;">Welcome Back</p>
      <h2 style="text-align: center; margin-bottom: 2.5rem; font-size: 2rem;">歡迎回來</h2>

      <n-form @submit.prevent="handleLogin">
        <n-form-item label="Email" required>
          <n-input v-model:value="email" placeholder="name@example.com" />
        </n-form-item>
        <n-form-item label="密碼" required>
          <n-input v-model:value="password" type="password" show-password-on="click" placeholder="••••••••" @keyup.enter="handleLogin" />
        </n-form-item>

        <n-alert v-if="errorMsg" type="error" :show-icon="false" style="margin-bottom: 1rem;">
          {{ errorMsg }}
        </n-alert>

        <n-button type="primary" block attr-type="submit" :loading="authStore.loading" @click="handleLogin">
          登入
        </n-button>
      </n-form>

      <p style="text-align: center; margin-top: 1.5rem; color: var(--secondary-color);">
        還沒有帳號？ <RouterLink to="/register">立即註冊</RouterLink>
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
</style>
