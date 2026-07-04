<script setup>
import { ref } from 'vue'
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
      
      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label>Email <span class="required-asterisk">*</span></label>
          <input type="text" v-model="email" class="input-field" required placeholder="name@example.com">
        </div>
        
        <div class="form-group">
          <label>密碼 <span class="required-asterisk">*</span></label>
          <input type="password" v-model="password" class="input-field" required placeholder="••••••••">
        </div>

        <div v-if="errorMsg" style="color: var(--error-color); margin-bottom: 1rem; text-align: center;">
          {{ errorMsg }}
        </div>

        <button type="submit" class="btn-primary" style="width: 100%;" :disabled="authStore.loading">
          {{ authStore.loading ? '登入中...' : '登入' }}
        </button>
      </form>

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

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--secondary-color);
  font-size: 0.9rem;
}

.required-asterisk {
  color: #ef4444;
  margin-left: 4px;
}
</style>
