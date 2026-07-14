<script setup>
import { ref, onMounted, watch, shallowRef, toRaw } from 'vue'
import { NSelect } from 'naive-ui'
import { dishesApi } from '../api/dishes'
import { loadGoogleMaps } from '../utils/googleMaps'
import RestaurantReviewsModal from '../components/RestaurantReviewsModal.vue'
import { useNearbyStore } from '../stores/nearby'

const mapContainer = ref(null)
const loading = ref(true)
const error = ref(null)
const minRating = ref(0) // Default: All ratings
const maxPrice = ref(null) // Default: Any price
const nearbyRestaurants = ref([]) // Stores results from Google Places
const markers = shallowRef([]) // Use shallowRef for non-reactive complex objects
let map = null
let placesService = null
let infoWindow = null
let currentLocation = null
const nextPageToken = ref(null)
const saving = ref(false)
const isExpanded = ref(false)

const isMobile = ref(window.innerWidth < 600)
const useDeepSearch = ref(false) // Toggle for RankBy.DISTANCE

const checkMobile = () => {
    isMobile.value = window.innerWidth < 600
    if (!isMobile.value) {
        isExpanded.value = false // Reset
    }
}
// Add listener in onMounted and remove in onUnmounted (implicit in script setup if we use lifecycle hooks)
// Since we already have onMounted, we'll append to it. 
// However, cleaner to just use window.addEventListener here.
window.addEventListener('resize', checkMobile)

const ratings = [
    { value: 0, label: '全部顯示' },
    { value: 3.0, label: '3.0 顆星以上' },
    { value: 4.0, label: '4.0 顆星以上' },
    { value: 4.5, label: '4.5 顆星以上' }
]

const prices = [
    { value: null, label: '不限預算' },
    { value: 1, label: '$ 200元以下' },
    { value: 2, label: '$$ 200-600元' },
    { value: 3, label: '$$$ 600-1500元' },
    { value: 4, label: '$$$$ 1500元以上' }
]

// Custom Map Style (Dark Mode friendly)
const mapStyle = [
  { featureType: "poi", stylers: [{ visibility: "off" }] }, // Hide default POIs
  { featureType: "transit", stylers: [{ visibility: "off" }] }, // Hide transit icons
]

const saveToDatabase = async (place) => {
    if (saving.value) return
    if (!confirm(`確定要將「${place.name}」加入到您的餐廳資料庫嗎？`)) return

    saving.value = true
    try {
        // 1. Fetch detailed info first to ensure we have phone/hours
        const detailedPlace = await new Promise((resolve) => {
             if (!placesService) return resolve(place)
             
             placesService.getDetails({
                 placeId: place.place_id,
                 fields: ['name', 'rating', 'user_ratings_total', 'formatted_address', 'formatted_phone_number', 'opening_hours', 'photos', 'geometry']
             }, (result, status) => {
                 if (status === window.google.maps.places.PlacesServiceStatus.OK) {
                     resolve(result)
                 } else {
                     console.warn('Failed to fetch details for save, using basic info', status)
                     resolve(place)
                 }
             })
        })

        const formData = new FormData()
        formData.append('name', detailedPlace.name)
        formData.append('address', detailedPlace.formatted_address || detailedPlace.vicinity || '')
        formData.append('description', `Google 評分: ${detailedPlace.rating || 'N/A'}`)
        formData.append('place_id', place.place_id) // Important for future updates
        
        if (detailedPlace.geometry && detailedPlace.geometry.location) {
            // getDetails 回傳 LatLng 物件（方法）；快取 fallback 是純數值
            const loc = detailedPlace.geometry.location
            formData.append('lat', typeof loc.lat === 'function' ? loc.lat() : loc.lat)
            formData.append('lng', typeof loc.lng === 'function' ? loc.lng() : loc.lng)
        }

        // New Fields
        if (detailedPlace.rating) formData.append('rating', detailedPlace.rating)
        if (detailedPlace.user_ratings_total) formData.append('review_count', detailedPlace.user_ratings_total)
        if (detailedPlace.formatted_phone_number) formData.append('phone', detailedPlace.formatted_phone_number)
        if (detailedPlace.opening_hours && detailedPlace.opening_hours.weekday_text) {
             formData.append('opening_hours', JSON.stringify(detailedPlace.opening_hours.weekday_text))
        }

        // Auto Rarity Logic
        const rating = detailedPlace.rating || 0
        let rarity = 'common'
        if (rating >= 4.5) rarity = 'legend' // SSR
        else if (rating >= 4.0) rarity = 'epic' // SR
        else if (rating >= 3.5) rarity = 'rare' // R
        formData.append('rarity', rarity)

        // Image URL
        if (detailedPlace.photos && detailedPlace.photos.length > 0) {
             const photoUrl = detailedPlace.photos[0].getUrl({ maxWidth: 800 })
             formData.append('image_url', photoUrl)
        } else if (detailedPlace.photoUrl) {
             formData.append('image_url', detailedPlace.photoUrl)
        }

        await dishesApi.create(formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
        
        alert('匯入成功！')
    } catch (e) {
        console.error(e)
        alert('匯入失敗: ' + (e.response?.data?.message || e.message))
    } finally {
        saving.value = false
    }
}

const clearMarkers = () => {
    // Thoroughly remove markers from map
    markers.value.forEach(m => {
        const rawMarker = toRaw(m)
        if (rawMarker) rawMarker.setMap(null)
    })
    markers.value = []
}

// Reviews Logic
const showReviewsModal = ref(false)
const selectedPlaceReviews = ref(null)
const reviewsLoading = ref(false)

const fetchReviews = (place) => {
    if (!placesService) return
    
    reviewsLoading.value = true
    selectedPlaceReviews.value = { ...place, reviews: [] } // Init with basic info
    showReviewsModal.value = true

    const request = {
        placeId: place.place_id,
        fields: ['name', 'rating', 'user_ratings_total', 'reviews', 'formatted_address', 'formatted_phone_number', 'opening_hours', 'website']
    }

    placesService.getDetails(request, (placeDetails, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK) {
            selectedPlaceReviews.value = placeDetails
        } else {
            console.error('Failed to fetch details:', status)
        }
        reviewsLoading.value = false
    })
}

const updateMarkers = () => {
    if (!map || !window.google) return
    
    clearMarkers()

    // Filter restaurants based on rating + price (前端過濾，換條件不重掃)
    const priceOk = (place) => {
        if (maxPrice.value === null) return true
        if (maxPrice.value === 1) return (place.price_level ?? 0) <= 1
        return place.price_level === maxPrice.value
    }
    const filtered = nearbyRestaurants.value.filter(place =>
        (place.rating || 0) >= minRating.value && priceOk(place)
    )

    // 依離使用者的距離排序，只畫最近的 N 間，避免整張地圖被 marker 洗版
    // ponytail: 等距圓柱近似（北緯 25 度），幾公里內排序足夠，不需要 haversine
    const distTo = (p) => {
        if (!currentLocation || !p.geometry?.location) return Infinity
        const dLat = (p.geometry.location.lat - currentLocation.lat) * 111320
        const dLng = (p.geometry.location.lng - currentLocation.lng) * 101000
        return Math.hypot(dLat, dLng)
    }
    filtered.sort((a, b) => distTo(a) - distTo(b))
    const visible = filtered.slice(0, MAX_VISIBLE_MARKERS)

    console.log(`Displaying ${visible.length} google places results`)

    const newMarkers = []
    visible.forEach(place => {
        const marker = new window.google.maps.Marker({
            position: place.geometry.location,
            map: map,
            title: place.name,
            animation: window.google.maps.Animation.DROP,
        })

        marker.addListener('click', () => {
            const ratingStars = '★'.repeat(Math.round(place.rating || 0))
            
            // Get photo URL if available (掃描時已解成純網址)
            const photoUrl = place.photoUrl || null
            
            const imageHtml = photoUrl 
                ? `<img src="${photoUrl}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" alt="${place.name}">` 
                : ''

            // Price level display
            const priceLevel = place.price_level ? '$'.repeat(place.price_level) : ''

            const content = `
                <div style="color: #333; padding: 5px; max-width: 220px;">
                    <h3 style="margin: 0 0 5px 0; font-size: 1.1em; font-weight: bold;">${place.name}</h3>
                    ${imageHtml}
                    <div style="color: #d99a2b; margin-bottom: 5px; font-weight: bold;">
                        ${place.rating || 'N/A'} ${ratingStars} (${place.user_ratings_total || 0})
                        <span style="color: #6f9c46; margin-left: 5px;">${priceLevel}</span>
                    </div>
                    <p style="margin: 0 0 8px 0; font-size: 0.9em; color: #555;">${place.vicinity}</p>
                    <div style="display: flex; gap: 5px; margin-top: 8px; flex-wrap: wrap;">
                         <button id="btn-reviews-${place.place_id}" style="width: 100%; background: #6f9c46; color: #1b1608; font-weight: 600; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 0.9rem; margin-bottom: 4px;">查看評論</button>
                        <a href="https://www.google.com/maps/dir/?api=1&destination=${place.geometry.location.lat},${place.geometry.location.lng}" target="_blank" style="flex: 1; text-align: center; background: #7a9cc0; color: white; padding: 6px 10px; border-radius: 4px; text-decoration: none; font-size: 0.9rem;">導航</a>
                        <button id="btn-save-${place.place_id}" style="flex: 1; background: #6f9c46; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer; font-size: 0.9rem;">匯入</button>
                    </div>
                </div>
            `
            infoWindow.setContent(content)
            infoWindow.open(map, marker)

            // Bind click event after DOM is ready
            window.google.maps.event.addListenerOnce(infoWindow, 'domready', () => {
                const btnSave = document.getElementById(`btn-save-${place.place_id}`)
                if (btnSave) {
                    btnSave.addEventListener('click', () => saveToDatabase(place))
                }
                const btnReviews = document.getElementById(`btn-reviews-${place.place_id}`)
                if (btnReviews) {
                    btnReviews.addEventListener('click', () => fetchReviews(place))
                }
            })
        })
        
        newMarkers.push(marker)
    })
    
    
    markers.value = newMarkers
}

const MAX_VISIBLE_MARKERS = 40 // 地圖上最多同時顯示的餐廳數（取最近的）

const activeSearches = ref(0) // Track active API calls

const performSearch = (location, type) => {
    if (!placesService) return

    // 原本：radius 1500 搜尋，Google 以「知名度」排序，回傳圈內名店而非離你最近的店
    // const request = {
    //     location: location,
    //     radius: 1500, // 1.5km
    //     type: type
    // }
    // 改為：一律 rankBy DISTANCE 由近到遠回傳，才能真正抓到附近的餐廳
    const request = {
        location: location,
        rankBy: window.google.maps.places.RankBy.DISTANCE,
        type: type
    }

    // 原本：價格在 API 端過濾，換預算就整組重掃（20~60 發）
    // if (maxPrice.value !== null) {
    //     if (maxPrice.value === 1) {
    //          request.minPriceLevel = 0
    //          request.maxPriceLevel = 1
    //     } else {
    //          request.minPriceLevel = maxPrice.value
    //          request.maxPriceLevel = maxPrice.value
    //     }
    // }
    // 改為：掃描一律拿全部結果，價格改在 updateMarkers 前端過濾（換預算 0 發）

    // 原本：只有地毯式搜索才用 rankBy DISTANCE，現在預設就是了（見上方 request）
    // if (useDeepSearch.value) {
    //     request.rankBy = window.google.maps.places.RankBy.DISTANCE
    //     delete request.radius // Radius must not be supplied when using rankBy DISTANCE
    // }

    activeSearches.value++

    placesService.nearbySearch(request, (results, status, pagination) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
            // Append new results, avoiding duplicates
            const existingIds = new Set(nearbyRestaurants.value.map(r => r.place_id))
            const newResults = results.filter(r => !existingIds.has(r.place_id))

            // 轉成純資料物件：LatLng / photos 帶方法無法 JSON 序列化，先解掉才能進 localStorage 快取
            const plainResults = newResults.map(r => ({
                place_id: r.place_id,
                name: r.name,
                rating: r.rating,
                user_ratings_total: r.user_ratings_total,
                price_level: r.price_level,
                vicinity: r.vicinity,
                geometry: { location: { lat: r.geometry.location.lat(), lng: r.geometry.location.lng() } },
                photoUrl: (r.photos && r.photos.length > 0) ? r.photos[0].getUrl({ maxWidth: 400 }) : null
            }))

            nearbyRestaurants.value = [...nearbyRestaurants.value, ...plainResults]
            
            // Update Cache
            nearbyStore.setRestaurants(nearbyRestaurants.value, currentLocation)
            
            updateMarkers()

            // Fetch next page if available
            // Google requires a short delay before the next page token is valid
            if (pagination && pagination.hasNextPage) {
                 setTimeout(() => {
                    pagination.nextPage()
                }, 2000)
                // Note: We don't decrement activeSearches here because the callback will be called again
                return 
            }
        } else {
            // Only log errors if not ZERO_RESULTS (which is common for some types)
            if (status !== 'ZERO_RESULTS') {
                 console.warn(`Search failed for type ${type}:`, status)
            }
        }
        
        // If we reach here, this branch of search is complete (no more pages or error)
        activeSearches.value--
        if (activeSearches.value <= 0) {
            loading.value = false
            // Final check: if we really found nothing after ALL searches
            if (nearbyRestaurants.value.length === 0) {
                error.value = "附近沒有找到符合條件的餐廳"
            }
        }
    })
}

const triggerSearch = (location) => {
    // Clear previous results
    nearbyRestaurants.value = []
    error.value = null
    loading.value = true 
    activeSearches.value = 0

    // 原本的發數方式：固定掃 4 種類型（5 點 × 4 類型 = 20 發起跳，翻頁上限 60 發）
    // const typesToSearch = ['restaurant', 'cafe', 'bakery', 'bar']
    // 改為：預設只掃 restaurant（5 發起跳）；開「地毯式搜索」才掃全類型
    const typesToSearch = useDeepSearch.value
        ? ['restaurant', 'cafe', 'bakery', 'bar']
        : ['restaurant']

    // Radar Scan Strategy: Center + 4 Directions (approx 600m offset)
    // 0.0055 lat is approx 600m
    // 0.0060 lng is approx 600m (at 25deg lat)
    // 原本：一律掃 5 點（中心＋東西南北）
    // const scanPoints = [
    //     { lat: location.lat, lng: location.lng }, // Center
    //     { lat: location.lat + 0.0055, lng: location.lng }, // North
    //     { lat: location.lat - 0.0055, lng: location.lng }, // South
    //     { lat: location.lat, lng: location.lng + 0.0060 }, // East
    //     { lat: location.lat, lng: location.lng - 0.0060 }  // West
    // ]
    // 改為：rankBy DISTANCE 下中心一點就能拿到最近 60 間，偏移點只留給地毯式搜索擴大涵蓋
    const scanPoints = useDeepSearch.value ? [
        { lat: location.lat, lng: location.lng }, // Center
        { lat: location.lat + 0.0055, lng: location.lng }, // North
        { lat: location.lat - 0.0055, lng: location.lng }, // South
        { lat: location.lat, lng: location.lng + 0.0060 }, // East
        { lat: location.lat, lng: location.lng - 0.0060 }  // West
    ] : [
        { lat: location.lat, lng: location.lng } // Center
    ]
    
    // Only use Radar Scan if Deep Search is enabled? 
    // User requested "MORE results", so we should probably apply it generally or just for Deep Search?
    // User said "I just want Restaurant", implying general usage.
    // Let's apply it always, but maybe restrict radius for offsets?
    // Actually, simply calling performSearch for all points is fine. The deduplication logic handles overlaps.

    console.log(`Initiating Radar Scan on ${scanPoints.length} points...`)

    scanPoints.forEach(point => {
        typesToSearch.forEach(type => {
            performSearch(point, type)
        })
    })
}

const nearbyStore = useNearbyStore()

// Watch for filter changes
watch(minRating, () => {
    updateMarkers() // Client-side filter
})

// 原本：換預算就重掃 API
// watch(maxPrice, () => {
//     if (currentLocation) {
//         triggerSearch(currentLocation) // Server-side filter (requires re-fetch)
//     }
// })
watch(maxPrice, () => {
    updateMarkers() // 前端過濾，0 發
})

watch(useDeepSearch, () => {
    if (currentLocation) {
        console.log('Toggling Deep Search mode...')
        triggerSearch(currentLocation)
    }
})

const getPreciseLocation = () => {
    return new Promise((resolve, reject) => {
        // First try: High Accuracy
        navigator.geolocation.getCurrentPosition(
            resolve,
            (err) => {
                console.warn("High Accuracy failed, trying low accuracy...", err)
                // Second try: Low Accuracy (Fallback)
                navigator.geolocation.getCurrentPosition(
                    resolve,
                    (err2) => reject(err2), // If even low accuracy fails, reject
                    { 
                        enableHighAccuracy: false, 
                        timeout: 15000, 
                        maximumAge: 30000 
                    }
                )
            },
            { 
                enableHighAccuracy: true, 
                timeout: 5000, // Short timeout for high accuracy first attempt
                maximumAge: 0 
            }
        )
    })
}

const initMap = async (lat, lng) => {
    try {
        const google = await loadGoogleMaps()
        currentLocation = { lat, lng }
        
        // Initialize Map
        map = new google.maps.Map(mapContainer.value, {
            center: currentLocation,
            zoom: 15,
            styles: mapStyle, // Apply dark style
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true
        })

        // Current Location Marker (Blue Dot)
        new google.maps.Marker({
            position: currentLocation,
            map: map,
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 10,
                fillColor: "#4285F4",
                fillOpacity: 1,
                strokeColor: "white",
                strokeWeight: 2,
            },
            title: "你目前的位置",
            zIndex: 999 
        })

        infoWindow = new google.maps.InfoWindow()
        placesService = new google.maps.places.PlacesService(map)

        // SMART CACHE CHECK
        if (nearbyStore.shouldRefresh(currentLocation)) {
             console.log('New location detected (or cache expired), triggering search...')
             triggerSearch(currentLocation)
        } else {
             console.log('Using cached restaurant data')
             nearbyRestaurants.value = nearbyStore.restaurants
             updateMarkers()
             loading.value = false
        }

    } catch (e) {
        console.error("Map Init Error:", e)
        error.value = "地圖載入失敗"
    }
}



const refreshLocation = () => {
    loading.value = true
    error.value = null
    
    getPreciseLocation()
        .then((position) => {
            console.log('Manual refresh: location updated')
            currentLocation = { lat: position.coords.latitude, lng: position.coords.longitude }
            // Force search and update cache
            triggerSearch(currentLocation)
        })
        .catch((err) => {
             console.error("Refresh Error:", err)
             error.value = "無法更新位置，請稍後再試"
             loading.value = false
        })
}

onMounted(async () => {
    loading.value = true
    try {
        if (navigator.geolocation) {
            getPreciseLocation()
                .then((position) => {
                    initMap(position.coords.latitude, position.coords.longitude)
                    loading.value = false
                })
                .catch((err) => {
                    console.error("Geolocation Error:", err)
                    let msg = "無法取得您的位置。"
                    if (err.code === 1) msg = "您拒絕了定位權限，請至瀏覽器設定開啟。"
                    else if (err.code === 2) msg = "無法偵測到您的位置。"
                    else if (err.code === 3) msg = "定位請求逾時，系統已切換至預設地點。"
                    
                    // Fallback to Taipei Main Station
                    initMap(25.0478, 121.5170).then(() => {
                        error.value = msg
                    })
                    loading.value = false
                })
        } else {
            error.value = "您的瀏覽器不支援定位功能。"
            loading.value = false
            initMap(25.0478, 121.5170)
        }
    } catch (e) {
        console.error(e)
        error.value = "地圖載入發生錯誤"
        loading.value = false
    }
})

</script>

<template>
    <div class="map-page">
        <!-- Control Panel -->
        <div class="controls glass-panel">
            <div class="header-text">
                <h2>探索美食</h2>
                <span class="subtitle">由近到遠搜尋附近餐廳</span>
            </div>

            <div class="control-group" v-show="isExpanded || !isMobile">
                <label>最低評分：</label>
                <n-select v-model:value="minRating" :options="ratings" size="small" style="width: 150px;" />
            </div>

            <div class="control-group" v-show="isExpanded || !isMobile">
                <label>預算：</label>
                <n-select v-model:value="maxPrice" :options="prices" size="small" style="width: 170px;" />
            </div>

            <div class="control-group" v-show="isExpanded || !isMobile">
                <label style="display: flex; align-items: center; cursor: pointer; gap: 8px;">
                    <input type="checkbox" v-model="useDeepSearch" style="width: 16px; height: 16px;">
                    <span>地毯式搜索 (包含小店)</span>
                </label>
                <small style="color: #8a8377; font-size: 0.75rem;">擴大掃描範圍，加入咖啡廳、麵包店、酒吧</small>
            </div>

            <div class="stats" v-if="!loading && (isExpanded || !isMobile)">
                找到 {{ nearbyRestaurants.length }} 間餐廳
                <span v-if="markers.length < nearbyRestaurants.length">・顯示最近 {{ markers.length }} 間</span>
            </div>

            <!-- Manually Refresh Button -->
            <button class="btn-refresh" @click="refreshLocation" v-if="!loading">
                <span></span> 重新整理位置
            </button>

            <!-- Pagination Button -->
            <button v-if="nextPageToken && !loading" class="btn-load-more" @click="loadMoreResults">
                載入更多
            </button>

            <!-- Mobile Toggle Button -->
            <button class="toggle-btn" v-if="isMobile" @click="isExpanded = !isExpanded">
                {{ isExpanded ? '收起篩選' : '展開篩選' }}
            </button>
        </div>

        <div v-if="loading" class="loading-overlay">
            <div class="spinner"></div>
            <p>正在搜尋附近好吃的...</p>
        </div>

        <div v-if="error" class="error-banner">
            {{ error }}
        </div>

        <div ref="mapContainer" class="map-container"></div>
        
        <!-- Filter Feedback -->
        <div v-if="nearbyRestaurants.length > 0 && markers.length === 0" class="no-match-overlay">
            <div class="glass-panel" style="padding: 1rem 2rem; text-align: center;">
                <p style="margin: 0; font-size: 1.1rem;">沒有符合評分條件的餐廳 </p>
                <button @click="minRating = 0" style="margin-top: 0.5rem; background: var(--primary-color); border: none; padding: 0.5rem 1rem; border-radius: 8px; color: white; cursor: pointer;">
                    顯示所有餐廳
                </button>
            </div>
        </div>
        
        <!-- Reviews Modal Component -->
        <RestaurantReviewsModal 
            :show="showReviewsModal"
            :place="selectedPlaceReviews"
            :loading="reviewsLoading"
            @close="showReviewsModal = false"
        />
    </div>
</template>

<style scoped>
.map-page {
    position: relative;
    width: 100%;
    flex: 1; /* Grow to fill the flex container */
    display: flex; /* Make map container fill this too */
    flex-direction: column;
}

.map-container {
    width: 100%;
    flex: 1; /* Reliably fill key flex parent */
    min-height: 0; /* Prevent overflow issues in nested flex */
}

.controls {
    position: absolute;
    top: 1rem;
    left: 1rem;
    z-index: 10;
    padding: 1rem 1.5rem;
    border-radius: 24px;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    backdrop-filter: blur(12px);
    background: rgba(251, 252, 246, 0.9);
    border: 1px solid var(--line-color);
    box-shadow: var(--shadow-md);
    min-width: 250px;
    transition: all 0.3s ease;
}

.header-text h2 {
    margin: 0;
    font-size: 1.2rem;
    color: var(--text-main);
}

.header-text .subtitle {
    font-size: 0.8rem;
    color: var(--text-muted);
}

.control-group {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    color: var(--text-muted);
    font-size: 0.9rem;
}

.rating-select {
    background: #ffffff;
    border: 1px solid var(--line-color);
    color: var(--text-main);
    padding: 0.5rem;
    border-radius: 8px;
    outline: none;
    cursor: pointer;
    font-size: 0.9rem;
    width: 100%;
}

.rating-select:hover {
    border-color: var(--primary-color);
}

.stats {
    color: var(--text-muted);
    font-size: 0.85rem;
    border-top: 1px solid var(--line-color);
    padding-top: 0.5rem;
}


.btn-refresh {
    background: linear-gradient(135deg, #6f9c46, #5f8a3f);
    color: white;
    border: none;
    padding: 0.8rem 1rem;
    border-radius: 999px;
    cursor: pointer;
    font-size: 0.95rem;
    font-weight: 600;
    margin-top: 0.8rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    box-shadow: 0 4px 6px rgba(111, 156, 70, 0.3);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.btn-refresh:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 12px rgba(111, 156, 70, 0.4);
    filter: brightness(1.1);
}

.btn-refresh:active {
    transform: translateY(0);
}

.btn-load-more {
    background: var(--primary-color);
    color: white;
    border: none;
    padding: 0.6rem 1rem;
    border-radius: 999px;
    cursor: pointer;
    font-size: 0.9rem;
    margin-top: 0.5rem;
    transition: background 0.2s;
}

.btn-load-more:hover {
    filter: brightness(1.1);
}

.toggle-btn {
    background: transparent;
    border: none;
    color: var(--primary-color);
    font-size: 0.9rem;
    cursor: pointer;
    padding: 0.5rem;
    margin-top: -0.5rem;
    font-weight: 600;
}

.loading-overlay {
    position: absolute;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(242, 245, 234, 0.85);
    backdrop-filter: blur(4px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 20;
    color: var(--text-main);
}


.error-banner {
    position: absolute;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(201, 105, 92, 0.95);
    color: white;
    padding: 10px 20px;
    border-radius: 8px;
    z-index: 20;
    font-weight: 500;
    box-shadow: var(--shadow-sm);
}

.spinner {
    width: 40px;
    height: 40px;
    border: 3px solid rgba(50, 56, 42, 0.12);
    border-top: 3px solid var(--primary-color);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: 1rem;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

@media (max-width: 600px) {
    .controls {
        top: auto;
        bottom: 2rem;
        left: 50%;
        transform: translateX(-50%);
        width: 90%;
        max-width: 350px;
        bottom: 1.5rem; /* slightly higher than edges */
    }
}
</style>
