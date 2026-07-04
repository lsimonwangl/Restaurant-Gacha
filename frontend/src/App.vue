<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { NConfigProvider, NMessageProvider, NDialogProvider, darkTheme } from 'naive-ui'
import { themeOverrides } from './theme'
import { useAuthStore } from './stores/auth'
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'

const dailyVisits = ref(0)
const isVisitExpanded = ref(false)

const toggleVisitBadge = () => {
  isVisitExpanded.value = !isVisitExpanded.value
}

const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isAuthenticated) 

onMounted(() => {
  if (authStore.token) {
    authStore.fetchUser()
  }
  // Record visit and get count
  axios.post('/api/stats/visit')
    .then(res => {
      if(res.data.success) dailyVisits.value = res.data.count
    })
    .catch(err => console.error('Stats error:', err))
})

const logout = () => {
  authStore.logout()
  window.location.href = '/login' 
}

const version = __APP_VERSION__

import { useRoute } from 'vue-router'
const route = useRoute()
const isFullWidthPage = computed(() => ['/nearby'].includes(route.path))
</script>

<template>
  <n-config-provider :theme="darkTheme" :theme-overrides="themeOverrides">
  <n-message-provider placement="top">
  <n-dialog-provider>
  <header class="navbar">
    <div class="logo">
      <RouterLink to="/" class="logo-link">
        <span class="logo-text">隨食抽</span>
        <span class="logo-sub">Restaurant Gacha</span>
      </RouterLink>
    </div>
    <nav>
      <RouterLink to="/restaurants" class="nav-link">我的餐廳</RouterLink>
      <RouterLink to="/nearby" class="nav-link">附近餐廳</RouterLink>
      <RouterLink to="/explore" class="nav-link">探索社群</RouterLink>
      <RouterLink v-if="isAuthenticated" to="/stats" class="nav-link">個人紀錄</RouterLink>
      <div class="divider"></div>
      <RouterLink v-if="!isAuthenticated" to="/login" class="nav-link">登入</RouterLink>
      <RouterLink v-if="!isAuthenticated" to="/register" class="btn-primary" style="text-decoration: none; padding: 0.5rem 1rem;">註冊</RouterLink>
      
      <div v-else class="user-menu">
         <RouterLink to="/profile" class="profile-link">
             <img v-if="authStore.user?.avatar_url" :src="authStore.user.avatar_url" class="nav-avatar">
             <span v-else class="nav-avatar-placeholder">
               <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/></svg>
             </span>
             <span class="nav-username">{{ authStore.user?.name }}</span>
         </RouterLink>
         <div class="divider"></div>
         <a href="#" @click.prevent="logout" class="nav-link logout-btn">登出</a>
      </div>
    </nav>
  </header>

  <main :class="{ 'container': !isFullWidthPage, 'full-width-main': isFullWidthPage }">
    <RouterView />
  </main>

  <footer class="app-footer">
    <p>隨時抽-餐廳抽選系統 • v{{ version }} • 資料庫系統期末專題</p>
  </footer>

  <div 
    class="visit-badge" 
    :class="{ 'expanded': isVisitExpanded }" 
    @click="toggleVisitBadge"
  >
    <svg class="visit-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/></svg>
    <span class="visit-text">瀏覽人數:</span>
    <span>{{ dailyVisits }}</span>
  </div>
  </n-dialog-provider>
  </n-message-provider>
  </n-config-provider>
</template>

<style scoped>
.full-width-main {
    flex: 1;
    width: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden; /* Ensure no scrollbars from map */
}
.navbar {
  padding: 1.4rem 3rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(20, 18, 15, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(236, 231, 221, 0.08);
}

.logo-link {
  display: flex;
  align-items: baseline;
  gap: 0.9rem;
  text-decoration: none;
}

.logo-link:hover .logo-text {
  color: var(--primary-color);
}

.logo-text {
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-weight: 600;
  color: var(--text-main);
  letter-spacing: 0.25em;
  transition: color 0.2s;
}

.logo-sub {
  font-size: 0.62rem;
  letter-spacing: 0.4em;
  text-transform: uppercase;
  color: var(--text-muted);
}

nav {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.nav-link {
  color: var(--text-muted);
  font-weight: 500;
  font-size: 0.9rem;
  letter-spacing: 0.12em;
  transition: color 0.2s;
  position: relative;
  text-decoration: none;
}

.nav-link:hover, .nav-link.router-link-active {
  color: var(--text-main);
}

.nav-link.router-link-active::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 0;
  width: 100%;
  height: 1px;
  background: var(--primary-color);
}

.user-menu {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.profile-link {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-decoration: none;
    color: var(--text-main);
    padding: 0.25rem 0.75rem;
    border-radius: 20px;
    transition: background 0.2s;
}

.profile-link:hover {
    background: rgba(255, 255, 255, 0.1);
}

.nav-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid rgba(255, 255, 255, 0.2);
}

.nav-avatar-placeholder {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: rgba(236, 231, 221, 0.08);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
}

.nav-username {
    font-weight: 600;
    max-width: 150px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.divider {
  width: 1px;
  height: 24px;
  background: rgba(255,255,255,0.1);
}

.container {
  flex: 1;
  padding: 2rem 1rem;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}
@media (max-width: 768px) {
  .navbar {
    flex-direction: column;
    gap: 1rem;
    padding: 1rem;
  }
  
  nav {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
    gap: 1rem;
  }
  
  .divider {
    display: none;
  }
}

.app-footer {
  text-align: center;
  padding: 2rem 1.5rem;
  color: var(--text-muted);
  font-size: 0.7rem;
  letter-spacing: 0.25em;
  margin-top: auto;
  border-top: 1px solid rgba(236, 231, 221, 0.08);
}

.visit-badge {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--card-bg);
  backdrop-filter: blur(8px);
  border-radius: 2px;
  font-size: 0.85rem;
  color: var(--text-muted);
  border: var(--glass-border);
  box-shadow: var(--shadow-sm);
  transition: color 0.2s, border-color 0.2s;
  cursor: pointer;
}

.visit-badge:hover,
.visit-badge.expanded {
  color: var(--text-main);
  border-color: rgba(201, 165, 92, 0.4);
}

.visit-text {
  max-width: 0;
  overflow: hidden;
  opacity: 0;
  white-space: nowrap;
  transition: max-width 0.3s ease, opacity 0.3s ease;
}

.visit-badge.expanded .visit-text {
  max-width: 100px;
  opacity: 1;
  margin-right: 4px;
}
</style>
