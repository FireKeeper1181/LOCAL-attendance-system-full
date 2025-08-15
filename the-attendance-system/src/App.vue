<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue' // Added watch, onMounted, onUnmounted for outside click
import { RouterView, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'

import sideBar from '@/components/sideBar.vue'
import GenerateQRCode from '@/components/GenerateQRCode.vue'


//Initialize windowWidth, in a pure client-side environment. For SSR, you'd initialize this to a default and update in onMounted
const windowWidth = ref(window.innerWidth)
const isMobile = computed(() => windowWidth.value <= 768)
const isDesktop = computed(() => windowWidth.value > 768)


// State for sidebar visibility and collapse
const isMobileOpen = ref(false)
const isCollapsed = ref(false) // This prop is passed to sidebar, even if not dynamically toggled from App.vue yet

//Function to update windowWidth on resize
const handleResize = () => {
  windowWidth.value = window.innerWidth
}

//Add and remove resize event listener
onMounted(() => {
  window.addEventListener("resize", handleResize)
})

onUnmounted(() => {
  window.removeEventListener("resize", handleResize)
})

// Methods for sidebar interaction
const toggleMobileSidebar = () => {
  isMobileOpen.value = !isMobileOpen.value
}

//Toggle desktop sidebar
const toggleDesktopSidebar = () => {
  isCollapsed.value = !isCollapsed.value
}

// This handler is called when the sidebar emits 'close-sidebar'
const handleCloseSidebar = () => {
  isMobileOpen.value = false
}

// --- Logic for handleClickOutside (for the sidebar to close when clicking outside on mobile) ---
// This needs to be in App.vue because App.vue controls the `isMobileOpen` state.
const handleClickOutside = (event) => {
  // Check if the sidebar is open on mobile
  if (isMobileOpen.value) {
    // Get the sidebar DOM element
    const sidebarElement = document.querySelector('.sidebar')
    // Check if the clicked element is the hamburger button or its child
    const hamburgerBtn = event.target.closest('.hamburger-btn')

    // If the sidebar exists, the click was outside it, AND the click was NOT the hamburger button
    if (sidebarElement && !sidebarElement.contains(event.target) && !hamburgerBtn) {
      isMobileOpen.value = false // Close the sidebar
    }
  }
}

// Lifecycle hooks to add/remove the click event listener
onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})

// Watch `isMobileOpen` to control body overflow, preventing scroll when sidebar is open
onMounted(() => {
  watch(isMobileOpen, (isOpen) => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
  })
})



const authStore = useAuthStore()
const router = useRouter()

const isAuthenticated = computed(() => authStore.isAuthenticated)

onMounted(async () => {
  await authStore.checkAuth()

})


router.beforeEach((to, from, next) => {

  if (!authStore.isAuthenticated && to.meta.requiresAuth && to.path !== '/login') {
    next("/login")

  }

  else if (to.path === "/login" && authStore.isAuthenticated) {
    next("/")
  }

  else {
    if (to.meta.requiresAdmin && authStore.user && authStore.user.role !== "admin") {
      next("/")
    } else if (to.meta.requiresLecturerOrAdmin && authStore.user && !(authStore.user.role === "lecturer" || authStore.user.role === "admin")) {
      next("/")
    } else {
      next()
    }
  }
})


const handleMenuSelection = () => {
  if (window.innerWidth <= 768) {
    isMobileOpen.value = false
  }
}

</script>
<template>
  <div class="app-layout">
    <sideBar
      v-if="authStore.isAuthenticated"
      :is-collapsed="isCollapsed"
      :is-mobile-open="isMobileOpen"
      @close-sidebar="handleCloseSidebar"
      @menu-selected="handleMenuSelection"
    />

    <div
      v-if="isMobileOpen"
      class="mobile-overlay"
      @click="handleCloseSidebar"
    ></div>

    <div class="main-content">
      <button
        v-if="isAuthenticated && isDesktop"
        :class="['sidebar-toggle-btn', { 'is-collapsed': isCollapsed }]"
        @click="toggleDesktopSidebar"
      >
        <i :class="isCollapsed ? 'pi pi-angle-double-right' : 'pi pi-angle-double-left'"></i>
      </button>

      <div v-if="isAuthenticated && isMobile" class="mobile-header">
        <button @click="toggleMobileSidebar" class="hamburger-btn">
          <i class="pi pi-bars"></i>
        </button>
        <div class="header-title">Dashboard</div>
        <div style="width: 2rem"></div>
      </div>

      <div class="page-content-wrapper">
        <RouterView />
        <GenerateQRCode />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Main app layout */
.app-layout {
  display: flex;
  height: 100vh; /* Change min-height to height */
  width: 100vw;
  overflow: hidden; /* Prevent the whole layout from scrolling */
  position: relative;
  background-color: #f8f9fa;
  box-sizing: border-box !important;
}

/* Main content area that shifts */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  transition: width 0.3s ease;
  box-sizing: border-box !important;
}

/* Page content wrapper to apply standard padding to views */
.page-content-wrapper {
  flex: 1; /* Allows it to take remaining space */
  padding: 1.5rem;
  overflow-y: auto;  /*Enable scrolling for content if it overflows */
  min-height: 0;
}

/* Mobile Header (your existing styles, refined) */
.mobile-header {
  display: none; /* Hidden by default, shown on mobile via media query */
  background: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 1rem;
  align-items: center;
  justify-content: space-between;
  min-height: 60px; /* Ensure some height for consistency */
  z-index: 5; /* Ensure it's above content but below sidebar overlay */
}

.hamburger-btn {
  background: none;
  border: none;
  font-size: 1.25rem;
  color: #4b5563;
  cursor: pointer;
  padding: 0.5rem;
}

.hamburger-btn:hover {
  color: #1f2937;
}

.header-title {
  font-size: 1.25rem;
  font-weight: bold;
  color: #3730a3;
}

.mobile-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 99; /* Below sidebar (100) but above everything else */
  transition: opacity 0.3s ease;
}

/* Desktop Sidebar Toggle Button */
.sidebar-toggle-btn {
  position: fixed; /* Changed from fixed to absolute */
  top: 18px; /* Aligns vertically with the sidebar header space (60px height) */
  left: clamp(17rem, 20vw, 18rem); /* Start at the edge of the expanded sidebar */
  transform: translateX(-50%); /* Center the button on the edge */

  z-index: 15; /* Ensure it's above other content */
  background-color: #3730a3;
  color: white;
  border: none;
  border-radius: 50%;
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1.2rem;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  transition: left 0.3s ease, background-color 0.2s ease; /* Animate the 'left' property */
}

.sidebar-toggle-btn:hover {
  background-color: #4338ca;
}

/* Adjust button position when sidebar is collapsed */
.sidebar-toggle-btn.is-collapsed {
  left: 3.2rem; /* Match the collapsed sidebar width */
}


/* Media Queries for Responsiveness */
@media (max-width: 768px) {
  .mobile-header { display: flex; }
  .sidebar-toggle-btn { display: none; }
  .app-layout { display: block; }
  .page-content-wrapper {padding: 1.5rem;  }
}
@media (min-width: 769px) {
  .hamburger-btn, .mobile-overlay { display: none; }
}
</style>
