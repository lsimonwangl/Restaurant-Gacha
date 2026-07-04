import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';
import LoginView from '../views/LoginView.vue';
import RegisterView from '../views/RegisterView.vue';

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'home',
            component: HomeView,
        },
        {
            path: '/login',
            name: 'login',
            component: LoginView,
        },
        {
            path: '/register',
            name: 'register',
            component: RegisterView,
        },
        {
            path: '/gacha',
            name: 'gacha',
            component: () => import('../views/GachaView.vue'),
            meta: { requiresAuth: true }
        },
        {
            path: '/restaurants',
            name: 'restaurants',
            component: () => import('../views/RestaurantsView.vue'),
            meta: { requiresAuth: true }
        },
        {
            path: '/nearby',
            name: 'nearby',
            component: () => import('../views/NearbyView.vue'),
            meta: { requiresAuth: true }
        },
        {
            path: '/explore',
            name: 'explore',
            component: () => import('../views/ExploreView.vue'),
        },
        {
            path: '/stats',
            name: 'stats',
            component: () => import('../views/StatsView.vue'),
            meta: { requiresAuth: true }
        },
        {
            path: '/profile',
            name: 'profile',
            component: () => import('../views/ProfileView.vue'),
            meta: { requiresAuth: true }
        },
    ],
});

// Navigation guard：只有標記 requiresAuth 的頁面需要登入
router.beforeEach((to, from, next) => {
    const loggedIn = localStorage.getItem('token');

    if (to.meta.requiresAuth && !loggedIn) {
        return next('/login');
    }

    next();
});

export default router;
