import { defineStore } from 'pinia'
import { ref } from 'vue'

const CACHE_KEY = 'nearby-cache'
// 掃描策略改變時 +1，舊快取（不同排序邏輯的結果）自動作廢
const CACHE_VERSION = 2

const loadCache = () => {
    try {
        const c = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}
        return c.version === CACHE_VERSION ? c : {}
    } catch {
        return {}
    }
}

export const useNearbyStore = defineStore('nearby', () => {
    // 原本快取只存在記憶體，F5 重新整理就消失、每次進頁面都重掃；改為從 localStorage 還原
    const cached = loadCache()
    const restaurants = ref(cached.restaurants || [])
    const lastLocation = ref(cached.lastLocation || null)
    const lastSearchTime = ref(cached.lastSearchTime || 0)

    // Distance threshold in meters (e.g., 200m)
    // If user moves less than this, we reuse cache.
    const CACHE_DISTANCE_THRESHOLD = 200
    const CACHE_TIME_THRESHOLD = 1000 * 60 * 30 // 30 minutes

    const calculateDistance = (loc1, loc2) => {
        if (!loc1 || !loc2) return Infinity
        const R = 6371e3 // metres
        const φ1 = loc1.lat * Math.PI / 180
        const φ2 = loc2.lat * Math.PI / 180
        const Δφ = (loc2.lat - loc1.lat) * Math.PI / 180
        const Δλ = (loc2.lng - loc1.lng) * Math.PI / 180

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

        return R * c
    }

    const shouldRefresh = (currentLoc) => {
        if (restaurants.value.length === 0) return true
        if (!lastLocation.value) return true

        // Check time expiry
        if (Date.now() - lastSearchTime.value > CACHE_TIME_THRESHOLD) return true

        // Check distance
        const dist = calculateDistance(lastLocation.value, currentLoc)
        console.log(`[Cache Check] Distance moved: ${Math.round(dist)}m`)

        if (dist > CACHE_DISTANCE_THRESHOLD) {
            return true
        }

        return false
    }

    const setRestaurants = (data, loc) => {
        restaurants.value = data
        lastLocation.value = loc
        lastSearchTime.value = Date.now()
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({
                version: CACHE_VERSION,
                restaurants: data,
                lastLocation: loc,
                lastSearchTime: lastSearchTime.value
            }))
        } catch (e) {
            console.warn('Nearby cache persist failed:', e)
        }
    }

    return {
        restaurants,
        lastLocation,
        shouldRefresh,
        setRestaurants
    }
})
