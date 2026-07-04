<script setup>
import { useAuthStore } from '../stores/auth'
import { ref, onMounted, computed } from 'vue'
import { gachaApi } from '../api/gacha'
import { dishesApi } from '../api/dishes'
import { groupsApi } from '../api/groups' // Added

const authStore = useAuthStore()
const lastDraw = ref(null)
const dishCount = ref(0)
const loading = ref(true)
const dishes = ref([])
const totalDraws = ref(0)
const collectedCount = ref(0) 
const userStats = ref({
    currentStreak: 0,
    totalLoginDays: 0
})
const mostFrequent = ref(null)
const defaultGroupId = ref(null)
const drawing = ref(false)
const userGroups = ref([]) // Added: Store groups list

// Dynamic Greeting Logic
const greeting = computed(() => {
    const hour = new Date().getHours()
    if (hour < 5) return '夜深了，來點宵夜？'
    if (hour < 11) return '早安，吃早餐了嗎？'
    if (hour < 14) return '午安，午餐想吃什麼？'
    if (hour < 17) return '下午茶時間到了！'
    if (hour < 22) return '晚餐時間，犒賞一下自己！'
    return '夜深了，來點宵夜？'
})

// const allDraws = ref([]) // Removed large state

const savePreference = () => {
    if (defaultGroupId.value) {
        localStorage.setItem('quickDrawGroupId', defaultGroupId.value)
    }
}

const fetchStats = async () => {
  try {
    const params = { _t: Date.now() }
    if (defaultGroupId.value) {
        params.groupId = defaultGroupId.value
    }

    const [statsRes, historyRes, dishesRes, groupsRes] = await Promise.all([
      gachaApi.getStats(params),
      gachaApi.getHistory({ _t: Date.now() }), // Keep latest history for "Today's Fortune" only
      dishesApi.getAll(),
      groupsApi.getUserGroups()
    ])
    
    userGroups.value = groupsRes.data 
    // allDraws.value = historyRes.data // Removed: No longer needed for stats
    
    // Set Stats from Backend
    userStats.value = {
        currentStreak: statsRes.data.currentStreak || 0,
        totalLoginDays: statsRes.data.totalLoginDays || 0
    }
    totalDraws.value = statsRes.data.totalDraws
    collectedCount.value = statsRes.data.uniqueDishesCount || 0
    mostFrequent.value = statsRes.data.mostFrequent

    if (groupsRes.data.length > 0) {
        const saved = localStorage.getItem('quickDrawGroupId')
        const found = groupsRes.data.find(g => g.id == saved)
        
        if (saved && found) {
             defaultGroupId.value = Number(saved)
        } else if (!defaultGroupId.value) { // Only set default if not already set
             defaultGroupId.value = groupsRes.data[0].id
        }
    }
    
    if (historyRes.data.length > 0) {
      lastDraw.value = historyRes.data[0]
    }

    dishes.value = dishesRes.data
    dishCount.value = dishesRes.data.length
  } catch (e) {
    console.error('Fetch stats failed', e)
  } finally {
    loading.value = false
  }
}

// Watch selection to update stats ONLY
import { watch } from 'vue'
watch(defaultGroupId, async (newVal) => {
    savePreference()
    if (newVal) {
        try {
            const res = await gachaApi.getStats({ groupId: newVal, _t: Date.now() })
            totalDraws.value = res.data.totalDraws
            collectedCount.value = res.data.uniqueDishesCount || 0 // New
            mostFrequent.value = res.data.mostFrequent
        } catch (e) {
            console.error('Update stats failed', e)
        }
    }
})


const quickDraw = async () => {
    if (!defaultGroupId.value) return
    
    drawing.value = true
    try {
        const res = await gachaApi.draw(defaultGroupId.value)
        
        // Show result
        lastDraw.value = {
            name: res.data.dish.name,
            image_url: res.data.dish.image_url,
            rarity: res.data.rarity_rolled,
            description: res.data.dish.description
        }
        
        // Refetch ALL stats to ensure accuracy (Total Draws, Most Frequent, etc.)
        await fetchStats()
        
    } catch (e) {
        alert(e.response?.data?.message || '抽卡失敗')
    } finally {
        drawing.value = false
    }
}

onMounted(async () => {
  await fetchStats()
})
</script>

<template>
  <div class="dashboard">
    <!-- Floating Background Elements -->
    <div class="background-shapes">
        <span class="shape shape-1"></span>
        <span class="shape shape-2"></span>
        <span class="shape shape-3"></span>
        <span class="shape shape-4"></span>
        <span class="shape shape-5"></span>
        <span class="shape shape-6"></span>
    </div>

    <div class="hero">
      <p class="kicker">Daily Restaurant Draw</p>
      <h1>嗨，{{ authStore.user?.name || '美食家' }}<span class="hero-period">.</span></h1>
      <p class="hero-greeting">{{ greeting }}</p>

      <div class="action-buttons">
        <RouterLink to="/gacha" class="btn-primary hero-cta">
          開始抽卡
        </RouterLink>
      </div>
    </div>

    <div class="stats-grid">
      <!-- 1. Achievements Dashboard (New) -->
      <div class="glass-panel stat-card dashboard-card">
          <div class="card-header-row">
            <span class="card-index">01</span>
            <h3>成就紀錄</h3>
          </div>
          <div class="dashboard-stats">
              <div class="stat-item">
                  <span class="stat-value highlight">{{ userStats.currentStreak }}<small>天</small></span>
                  <span class="stat-label">連續登入</span>
              </div>
              <div class="stat-divider"></div>
              <div class="stat-item">
                  <span class="stat-value">{{ userStats.totalLoginDays }}<small>天</small></span>
                  <span class="stat-label">總登入</span>
              </div>
          </div>
      </div>

      <!-- 2. Today's Fortune (Modified) -->
      <div class="glass-panel stat-card fortune-card">
        <div class="card-header-row">
            <span class="card-index">02</span>
            <h3>今日運勢</h3>
        </div>
        
        <div v-if="lastDraw" class="fortune-content">
           <div class="fortune-image-wrapper">
             <img v-if="lastDraw.image_url" :src="lastDraw.image_url" class="fortune-img">
             <span v-else class="no-img-placeholder"></span>
             
             <!-- Rarity Badge Overlay -->
             <span class="rarity-tag" :class="lastDraw.rarity">
               {{ lastDraw.rarity === 'common' ? '普通' : lastDraw.rarity === 'rare' ? '稀有' : lastDraw.rarity === 'epic' ? '史詩' : '傳說' }}
             </span>
           </div>
           
           <div class="fortune-details">
             <p class="restaurant-name">{{ lastDraw.name }}</p>
             <p class="restaurant-desc" v-if="lastDraw.description">{{ lastDraw.description }}</p>
           </div>
        </div>
        <div v-else class="stat-content-centered empty-state">
            <span class="empty-icon"></span>
            <p style="color: var(--text-muted); margin: 0.5rem 0 1.5rem;">尚未抽卡</p>
            <button @click="quickDraw" :disabled="drawing" class="btn-small">
                {{ drawing ? '抽卡中...' : '快來抽一張' }}
            </button>
        </div>
      </div>

      <!-- 3. Collection Stats -->
      <div class="glass-panel stat-card">
        <div class="card-header-row">
            <span class="card-index">03</span>
            <h3>餐廳圖鑑</h3>
        </div>
        <div class="stat-content-centered">
            <p class="big-number">{{ dishCount }}</p>
            <p class="stat-label" style="margin-bottom: 2rem;">收錄餐廳數</p>
            
            <div class="mini-gallery" v-if="dishes.length > 0">
            <div v-for="dish in dishes.slice(0, 9)" :key="dish.id" class="mini-thumb">
                <img v-if="dish.image_url" :src="dish.image_url" :title="dish.name">
                <span v-else class="no-img"></span>
            </div>
            <div v-if="dishes.length > 9" class="mini-thumb more">
                +{{ dishes.length - 9 }}
            </div>
            </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 3rem;
  padding: 1rem 0;
}

/* 開放式編輯排版：無框、靠左、大級距 */
.hero {
  text-align: left;
  padding: 5rem 0 3rem;
  position: relative;
  z-index: 2;
}

.hero-greeting {
  color: var(--text-muted);
  font-size: 1.15rem;
  letter-spacing: 0.08em;
  margin: 1.5rem 0 0;
  max-width: 36em;
}

.hero-period {
  color: var(--primary-color);
}

.action-buttons {
  margin-top: 3rem;
}

.hero-cta {
  font-size: 1rem;
  padding: 1rem 3rem;
  text-decoration: none;
  letter-spacing: 0.25em;
}

/* Background Animation */
.background-shapes {
    position: fixed;
    top: 0; left: 0; 
    width: 100%; height: 100%;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
}

.shape {
    position: absolute;
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(201, 165, 92, 0.35), transparent 70%);
    opacity: 0.15;
    animation: float 20s infinite linear;
}

.shape-1 { top: 10%; left: 10%; animation-duration: 25s; }
.shape-2 { top: 20%; right: 20%; animation-duration: 30s; animation-delay: -5s; width: 200px; height: 200px; }
.shape-3 { bottom: 30%; left: 15%; animation-duration: 22s; animation-delay: -10s; }
.shape-4 { bottom: 10%; right: 10%; animation-duration: 28s; animation-delay: -15s; width: 160px; height: 160px; }
.shape-5 { top: 50%; left: 50%; animation-duration: 35s; width: 240px; height: 240px; opacity: 0.1; }
.shape-6 { top: 80%; left: 40%; animation-duration: 20s; }

@keyframes float {
    0% { transform: translate(0, 0) rotate(0deg); }
    33% { transform: translate(30px, -50px) rotate(10deg); }
    66% { transform: translate(-20px, 20px) rotate(-10deg); }
    100% { transform: translate(0, 0) rotate(0deg); }
}

.hero h1 {
  font-size: clamp(3rem, 7vw, 5.5rem);
  font-weight: 600;
  margin: 1.2rem 0 0;
  color: var(--text-main);
  line-height: 1.15;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
}

.stat-card {
  padding: 2rem;
  display: flex;
  flex-direction: column;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  justify-content: flex-start; /* Changed from default to explicit start, though default is start */
  height: 100%; /* Ensure card fills the grid cell height */
}

/* ... existing hover ... */
.stat-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 25px rgba(0,0,0,0.5); /* Enhanced shadow for depth */
}

.stat-card h3 {
    font-family: var(--font-main);
    font-size: 0.85rem;
    font-weight: 500;
    letter-spacing: 0.3em;
    color: var(--text-main);
    margin: 0;
    text-align: left;
}

.card-index {
    font-family: var(--font-display);
    font-size: 0.8rem;
    font-style: italic;
    color: var(--primary-color);
    margin-right: 0.75rem;
}

.big-number {
    font-family: var(--font-display);
    font-size: 4.5rem;
    font-weight: 500;
    line-height: 1;
    margin: 1.5rem 0 0.5rem;
    color: var(--primary-color);
}

/* Center content inside the card specifically */
.stat-content-centered {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    margin-top: -1rem; /* Pull content UPWARDS drastically */
}

.mini-gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(60px, 1fr));
    gap: 10px;
    width: 100%;
    margin-top: 1rem; /* Fixed margin instead of auto */
}

.mini-thumb {
    width: 100%;
    aspect-ratio: 1; /* Square for consistency */
    border-radius: 8px;
    overflow: hidden;
    background: rgba(0,0,0,0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.2rem;
    border: 1px solid rgba(255,255,255,0.05);
    transition: transform 0.2s;
}

.mini-thumb:hover {
    transform: scale(1.1);
    z-index: 10;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}

.mini-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.mini-thumb.more {
    background: rgba(255,255,255,0.1);
    color: var(--text-muted);
    font-size: 0.9rem;
    font-weight: 600;
}
@media (max-width: 600px) {
  .hero {
    padding: 3rem 1rem;
  }
  .hero h1 {
    font-size: 2rem;
  }
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

.empty-icon {
    font-size: 4rem;
    color: rgba(255,255,255,0.1);
    margin-bottom: 0.5rem;
}

/* Fortune Card Specifics */
.fortune-content {
    display: flex;
    flex-direction: column;
    width: 100%;
    margin-top: 1rem;
}

.fortune-image-wrapper {
    position: relative;
    width: 100%;
    aspect-ratio: 16/9;
    border-radius: 12px;
    overflow: hidden;
    margin-bottom: 1rem;
    box-shadow: 0 4px 15px rgba(0,0,0,0.3);
}

.fortune-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s;
}

.fortune-card:hover .fortune-img {
    transform: scale(1.05);
}

.rarity-tag {
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 4px 14px;
    border-radius: 2px;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.2em;
    color: #14120f;
    text-transform: uppercase;
    backdrop-filter: blur(4px);
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.rarity-tag.common { background: rgba(163, 155, 141, 0.95); }
.rarity-tag.rare { background: rgba(122, 156, 192, 0.95); }
.rarity-tag.epic { background: rgba(165, 138, 192, 0.95); }
.rarity-tag.legend {
    background: linear-gradient(135deg, #dbb96f 0%, #a9853f 100%);
    box-shadow: 0 2px 10px rgba(201, 165, 92, 0.4);
}

.fortune-details {
    padding: 0 0.5rem;
}

.restaurant-name {
    font-family: var(--font-display);
    font-size: 1.6rem;
    font-weight: 600;
    margin-bottom: 0.25rem;
    color: var(--text-main);
}

.restaurant-desc {
    color: var(--text-muted);
    font-size: 0.95rem;
    line-height: 1.5;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}


.card-header-row {
    display: flex;
    justify-content: flex-start;
    align-items: baseline;
    border-bottom: 1px solid rgba(236, 231, 221, 0.1);
    padding-bottom: 0.9rem;
    width: 100%;
}

.card-header-row h3 {
    margin: 0;
    border: none;
    padding: 0;
}

.btn-icon-small {
    background: rgba(255,255,255,0.1);
    border: none;
    cursor: pointer;
    font-size: 1.2rem;
    padding: 4px 8px;
    border-radius: 50%;
    transition: background 0.2s, transform 0.2s;
    color: white;
}

.btn-icon-small:hover:not(:disabled) {
    background: rgba(255,255,255,0.2);
    transform: rotate(30deg);
}

.dashboard-stats {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    flex: 1;
    margin-top: 1rem;
    gap: 1rem;
}

.stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    flex: 1;
    min-width: 0; /* Crucial for text-overflow to work in flex child */
}

.stat-value {
    font-family: var(--font-display);
    font-size: 3.2rem;
    font-weight: 500;
    line-height: 1;
    color: var(--text-main);
}

.stat-value small {
    font-size: 1rem;
    color: var(--text-muted);
    margin-left: 0.2rem;
}

.stat-value.highlight {
    color: var(--primary-color);
}

.stat-label {
    font-size: 0.78rem;
    letter-spacing: 0.2em;
    color: var(--text-muted);
    width: 100%;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    padding: 0 0.5rem;
}

.stat-divider {
    width: 1px;
    height: 40px;
    background: rgba(255,255,255,0.1);
    flex-shrink: 0;
}

.quick-draw-settings {
    margin-top: 1.5rem;
    padding-top: 1rem;
    border-top: 1px solid rgba(255,255,255,0.1);
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: 1rem;
}

.settings-label {
    font-size: 0.9rem;
    color: var(--text-muted);
    white-space: nowrap;
}

.group-select {
    flex: 1;
    background: rgba(0,0,0,0.3);
    border: 1px solid rgba(255,255,255,0.1);
    color: var(--text-main);
    padding: 0.4rem 0.8rem;
    border-radius: 6px;
    font-size: 0.9rem;
    outline: none;
    cursor: pointer;
    min-width: 0; /* fixes flex overflow */
}

.group-select:hover {
    background: rgba(0,0,0,0.4);
    border-color: rgba(255,255,255,0.2);
}

.group-select option {
    background: #1e1b16;
    color: var(--text-main);
}

</style>
