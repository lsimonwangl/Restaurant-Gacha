<script setup>
import { ref, computed } from 'vue'
import { NSelect, NButton } from 'naive-ui'
import { groupsApi } from '../api/groups'
import { gachaApi } from '../api/gacha'
import { useAuthStore } from '../stores/auth'

const result = ref(null)
const loading = ref(false)
const error = ref(null)
const groups = ref([])
const selectedGroup = ref(null)
const groupOptions = computed(() => groups.value.map(g => ({ label: g.name, value: g.id })))

// Load groups on mount
// For now, mock or try fetch
const fetchGroups = async () => {
    try {
        const res = await groupsApi.getAll()
        groups.value = res.data
        if (groups.value.length > 0) selectedGroup.value = groups.value[0].id
    } catch (e) {
        console.error("Failed to fetch groups", e)
        // Mock for UI dev if DB down
        groups.value = [
            { id: 1, name: '學校附近' }, 
            { id: 2, name: '家裡附近' }
        ]
        selectedGroup.value = 1
    }
}
fetchGroups()

const draw = async () => {
    if (!selectedGroup.value) return
    loading.value = true
    error.value = null
    result.value = null
    
    // Simulate animation delay
    await new Promise(r => setTimeout(r, 1000))

    try {
        const res = await gachaApi.draw(selectedGroup.value)
        result.value = res.data
    } catch (e) {
        error.value = e.response?.data?.message || '抽卡失敗，請檢查網路或伺服器'
    } finally {
        loading.value = false
    }
}
</script>

<template>
  <div class="gacha-container">
    <div class="glass-panel control-panel">
      <h2>今日抽卡</h2>
      <div class="form-group">
        <label>選擇區域群組</label>
        <n-select v-model:value="selectedGroup" :options="groupOptions" placeholder="選擇群組" />
      </div>

      <n-button type="primary" size="large" block class="draw-btn" :loading="loading" @click="draw">
        {{ loading ? '命運流轉中...' : '抽取午餐' }}
      </n-button>

      <div v-if="error" class="error-msg">{{ error }}</div>
      <p v-if="result" class="remaining-note">剩餘次數：{{ result.remaining }}</p>
    </div>

    <!-- 卡片舞台：未抽時顯示牌背待機，抽中翻面 -->
    <div class="result-area">
      <div class="card" :class="{ 'is-flipped': result }">
        <div class="card-face card-front">
           <div class="card-content">

           </div>
        </div>
        <div class="card-face card-back" :class="result?.rarity_rolled">
           <div v-if="result" class="card-content">
             <div class="rarity-badge">{{ result.rarity_rolled === 'common' ? '普通' : result.rarity_rolled === 'rare' ? '稀有' : result.rarity_rolled === 'epic' ? '史詩' : '傳說' }}</div>
             <img v-if="result.dish.image_url" :src="result.dish.image_url" alt="Food" class="food-img">
             <h3>{{ result.dish.name }}</h3>
             <p>{{ result.dish.description }}</p>
           </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 左面板右卡片的雙欄舞台，單屏不捲動；窄螢幕自動換行 */
.gacha-container {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: clamp(2rem, 5vw, 4.5rem);
  padding: 1rem 0;
  min-height: calc(100vh - 240px);
}

.control-panel {
  width: 100%;
  max-width: 380px;
  padding: 2.5rem 2rem;
  text-align: center;
  background: var(--card-soft);
}

.remaining-note {
  margin: 1.25rem 0 0;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.draw-btn {
  width: 100%;
  font-size: 1.2rem;
  margin-top: 2rem;
  padding: 1rem;
  letter-spacing: 2px;
  text-transform: uppercase;
  background: var(--primary-gradient);
  box-shadow: 0 8px 18px -6px rgba(95, 138, 63, 0.55);
}
.draw-btn:hover {
    box-shadow: 0 10px 24px -6px rgba(95, 138, 63, 0.65);
    transform: translateY(-2px);
}

.error-msg {
  color: var(--error-color);
  margin-top: 1rem;
  background: rgba(201, 105, 92, 0.1);
  padding: 0.5rem;
  border-radius: 12px;
}

/* Card Animation */
.result-area {
  perspective: 1200px;
  width: 320px;
  height: min(470px, 64vh);
  position: relative;
  max-width: 90vw; /* Responsive width */
}

.card {
  width: 100%;
  height: 100%;
  position: relative;
  transition: transform 1s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  transform-style: preserve-3d;
  -webkit-transform-style: preserve-3d; /* Safari fix */
}

.card.is-flipped {
  transform: rotateY(180deg);
}

.card-face {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden; /* Safari/Mobile fix */
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 20px 50px rgba(60, 80, 30, 0.35);
  border: 1px solid var(--line-color);
  overflow: hidden;
}

.card-front {
  background: linear-gradient(135deg, #fbfcf6, #eef4e2);
  font-size: 6rem;
  color: rgba(111, 156, 70, 0.3);
  transform: rotateY(0deg); /* Explicit transform helps browser know it's 3D */
  
  /* Pattern */
  background-image: radial-gradient(rgba(111, 156, 70, 0.18) 1px, transparent 1px);
  background-size: 20px 20px;
}

.card-back {
  background: #fbfcf6;
  transform: rotateY(180deg);
  border: 2px solid transparent;
  flex-direction: column;
  padding: 2rem;
  background-clip: padding-box;
}

/* Rarity Styles */
.card-back.common { border-color: var(--text-muted); box-shadow: 0 0 30px rgba(163, 155, 141, 0.2); }
.card-back.rare { border-color: #7a9cc0; box-shadow: 0 0 30px rgba(122, 156, 192, 0.65), 0 0 70px rgba(122, 156, 192, 0.35); }
.card-back.epic { border-color: #c084fc; box-shadow: 0 0 36px rgba(192, 132, 252, 0.75), 0 0 90px rgba(192, 132, 252, 0.4); }

/* Legend Style */
.card-back.legend {
    border: 4px solid transparent; /* Required for border-box background origin */
    background: 
        padding-box linear-gradient(#fffef8, #faf3da), /* Inner card background */
        border-box linear-gradient(135deg, #FFD700 0%, #FDB931 25%, #DEAC23 50%, #B46B00 75%, #FFD700 100%); /* Gold Gradient Border */
    
    box-shadow: 
        0 0 60px rgba(255, 215, 0, 0.6), /* Gold Glow */
        inset 0 0 20px rgba(255, 215, 0, 0.3); /* Inner Glow */
    
    position: relative;
    overflow: hidden;
}

/* Legend Shine/Sparkle Overlay */
.card-back.legend::after {
    content: '';
    position: absolute;
    top: -50%; left: -50%; width: 200%; height: 200%;
    
    /* Rainbow holographic shine */
    background: linear-gradient(
        115deg, 
        transparent 0%, 
        rgba(255, 215, 0, 0.4) 30%, 
        rgba(255, 255, 255, 0.8) 50%, 
        rgba(255, 215, 0, 0.4) 70%, 
        transparent 100%
    );
    
    transform: rotate(30deg);
    animation: legend-shine 3s ease-in-out infinite;
    pointer-events: none;
    mix-blend-mode: overlay;
}

/* Floating Particles (Optional simple implementation using box-shadow or another pseudo-element) */
.card-back.legend::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(222, 172, 35, 0.9) 1px, transparent 1px);
    background-size: 30px 30px;
    opacity: 0.3;
    animation: floating-particles 4s linear infinite;
    pointer-events: none;
}

@keyframes legend-shine { 
    0% { transform: translateX(-100%) rotate(30deg); opacity: 0; } 
    20% { opacity: 1; }
    80% { opacity: 1; }
    100% { transform: translateX(100%) rotate(30deg); opacity: 0; } 
}

@keyframes floating-particles {
    0% { background-position: 0 0; }
    100% { background-position: 30px 60px; }
}

/* Shine effect for Epic */
.card-back.epic::after {
    content: '';
    position: absolute;
    top: -50%; left: -50%; width: 200%; height: 200%;
    background: linear-gradient(to right, transparent, rgba(255,255,255,0.3), transparent);
    transform: rotate(45deg);
    animation: shine 3s infinite;
    pointer-events: none;
}
@keyframes shine { 
    0% { transform: translateX(-100%) rotate(45deg); } 
    100% { transform: translateX(100%) rotate(45deg); } 
}

.food-img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 16px;
  margin-bottom: 1.5rem;
  box-shadow: 0 4px 12px rgba(60, 80, 30, 0.3);
}

.card-content {
  text-align: center;
  width: 100%;
  z-index: 2; /* Above shine */
}

.card-content h3 {
    font-size: 1.8rem;
    margin-bottom: 0.5rem;
    background: linear-gradient(to right, #32382a, #5f8a3f);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
}

.rarity-badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 20px;
    margin-bottom: 1rem;
    font-size: 0.9rem;
    font-weight: bold;
    text-transform: uppercase;
    background: rgba(50, 56, 42, 0.08);
    letter-spacing: 1px;
}

.remaining-count {
    background: #eef4e2;
    padding: 0.5rem 1rem;
    border-radius: 30px;
    font-size: 0.9rem;
    color: var(--text-muted);
    border: 1px solid var(--line-color);
}
</style>
