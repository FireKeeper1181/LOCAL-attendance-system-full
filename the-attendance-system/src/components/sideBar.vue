<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores';


const props = defineProps({
  isCollapsed: {
    type: Boolean,
    default: false
  },
  isMobileOpen: {
    type: Boolean,
    default: false
  }
});


const emit = defineEmits(['close-sidebar', 'menu-selected']);

const authStore = useAuthStore()

const isAdmin = computed(() => authStore.isAdmin)
const isLecturer = computed(() => authStore.isLecturer)
const isStudent = computed(() => authStore.isStudent)

const router = useRouter()
const route = useRoute()

const adminMenuItems = [
  { name: 'Admin Dashboard', icon: 'pi pi-fw pi-home', to: '/admin/dashboard' },
  { name: 'Manage Lecturers', icon: 'pi pi-fw pi-users', to: '/admin/lecturers' },
  { name: 'Manage Students', icon: 'pi pi-fw pi-user', to: '/admin/students' },
  { name: 'Manage Courses', icon: 'pi pi-fw pi-book', to: '/admin/courses' },
  { name: 'Manage Sections', icon: 'pi pi-fw pi-book', to: '/admin/sections' },
  { name: 'Reports', icon: 'pi pi-fw pi-chart-bar', to: '/admin/reports' },
];

const lecturerMenuItems = [
  { name: 'Lecturer Dashboard', icon: 'pi pi-fw pi-home', to: '/lecturer/dashboard' },
  { name: 'Courses & Sections', icon: 'pi pi-fw pi-book', to: '/lecturer/courses-sections' },
  { name: 'Attendance Report', icon: 'pi pi-fw pi-list', to: '/lecturer/attendance-report' },
];

const studentMenuItems = [
  { name: 'Student Dashboard', icon: 'pi pi-fw pi-home', to: '/student/dashboard' },
  { name: 'My Attendance', icon: 'pi pi-fw pi-calendar', to: '/student/attendance' },
  { name: 'My Courses', icon: 'pi pi-fw pi-book', to: '/student/courses' },
];


const handleLogout = async () => {
  await authStore.logout();
  router.push('/login'); // Redirect to login page after logout
  emit('close-sidebar'); // Emit to close sidebar on logout, especially for mobile
};

const handleLinkClick = () => {
  emit('menu-selected'); // Notify App.vue to potentially close sidebar on mobile
};

const profileData = ref({
  name: "",
  role: "",
  avatar: 'https://randomuser.me/api/portraits/lego/1.jpg'
});

const sidebarRef = ref(null);


// Computed property to check if a menu item is active
const isActiveMenuItem = computed(() => (itemPath) => {
  return route.path === itemPath;
});

// Methods
const handleMenuClick = (item) => {
  router.push(item.to); // Navigate using Vue Router

  // Close sidebar on mobile after menu selection
  if (window.innerWidth <= 768) {
    emit('close-sidebar');
  }

  // Emit 'menu-selected' only once here
  emit("menu-selected");
};


// NOTE: handleClickOutside logic is handled in App.vue as it controls isMobileOpen.
// This component should not have its own global click listener for this purpose.
// onMounted(() => { /* removed handleClickOutside listener */ });
// onUnmounted(() => { /* removed handleClickOutside listener */ });
</script>

<template>
  <aside :class="['sidebar', { 'is-collapsed': props.isCollapsed, 'is-mobile-open': props.isMobileOpen }]" ref="sidebarRef">
    <div class="sidebar-header">
      <h3>User Menu</h3>
    </div>

    <nav class="sidebar-nav">
      <ul>
        <template v-if="isAdmin">
          <li v-for="item in adminMenuItems" :key="item.name">
            <a :class="['menu-item', { 'active-link': isActiveMenuItem(item.to) }]" @click="handleMenuClick(item)">
              <i :class="item.icon"></i>
              <span v-show="!props.isCollapsed">{{ item.name }}</span>
            </a>
          </li>
        </template>

        <template v-else-if="isLecturer">
          <li v-for="item in lecturerMenuItems" :key="item.name">
            <a :class="['menu-item', { 'active-link': isActiveMenuItem(item.to) }]" @click="handleMenuClick(item)">
              <i :class="item.icon"></i>
              <span v-show="!props.isCollapsed">{{ item.name }}</span>
            </a>
          </li>
        </template>

        <template v-else-if="isStudent">
          <li v-for="item in studentMenuItems" :key="item.name">
            <a :class="['menu-item', { 'active-link': isActiveMenuItem(item.to) }]" @click="handleMenuClick(item)">
              <i :class="item.icon"></i>
              <span v-show="!props.isCollapsed">{{ item.name }}</span>
            </a>
          </li>
        </template>
      </ul>
      <div class="sidebar-footer">
        <button @click="handleLogout" class="logout-button">
          <i class="pi pi-fw pi-sign-out"></i>
          <span v-show="!props.isCollapsed">Logout</span>
        </button>
      </div>
    </nav>
  </aside>
</template>

<style scoped>
/* Basic Sidebar Styling */
.sidebar {
  width: clamp(20rem, 20vw, 18rem); /* Open width width: clamp(16rem, 20vw, 18rem);*/
  background-color: #333;
  color: #fff;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  transition: width 0.3s ease, transform 0.3s ease; /* Smooth transition */
  position: sticky; /* Make it stick to the top */
  top: 0;
  height: 100vh; /* Ensure it takes full viewport height */
  z-index: 10; /* Ensure it's above other content on desktop */
  box-sizing: border-box !important; /* <-- ADD THIS */
  padding: 1.25rem; /* Standardized padding */
}

.sidebar.is-collapsed {
  width: 6rem; /* Collapsed width */
}

/* Mobile specific styling for sidebar */
@media (max-width: 768px) {
  .sidebar {
    position: fixed; /* Overlay on mobile */
    left: 0;
    top: 0;
    height: 100vh;
    transform: translateX(-100%); /* Hide by default on mobile */
    z-index: 100; /* Bring to front on mobile */
    box-shadow: 2px 0 5px rgba(0, 0, 0, 0.2);
    width: 250px; /* Mobile sidebar width */
  }

  .sidebar.is-mobile-open {
    transform: translateX(0); /* Show when open on mobile */
  }
}

.sidebar-header {
  margin-bottom: 30px;
  text-align: center;
  height: 30px; /* Give it a fixed height */
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0; /* Prevent header from shrinking */
  padding: 0 20px;
  margin-bottom: 30px;
}

/* User Profile Section Styling */
.user-profile {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #444;
}

.user-profile .avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 10px;
  border: 2px solid #fff;
}

.user-profile .profile-info .name {
  font-weight: bold;
  margin-bottom: 5px;
  text-align: center;
}

.user-profile .profile-info .department {
  font-size: 0.85em;
  color: #bbb;
  text-align: center;
}

.sidebar-nav {
  flex-grow: 1; /* Allows this section to fill available space */
  overflow-y: auto; /* Adds a scrollbar ONLY to this section if needed */
}

.sidebar-nav ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.sidebar-nav li {
  margin-bottom: 10px;
}

/* Changed from router-link to 'a' tag for manual click handling */
.sidebar-nav .menu-item {
  display: flex;
  align-items: center;
  color: #fff;
  text-decoration: none;
  padding: 10px;
  border-radius: 5px;
  transition: background-color 0.3s ease;
  cursor: pointer; /* Indicate it's clickable */
}

.sidebar-nav .menu-item:hover,
.sidebar-nav .menu-item.active-link {
  background-color: #555;
}

.sidebar-nav i {
  margin-right: 10px;
  font-size: 1.2em;
  flex-shrink: 0; /* Prevent icon from shrinking */
}

/* Hide text and adjust icon margin when sidebar is collapsed */
.sidebar.is-collapsed .sidebar-nav span {
  display: none;
}
.sidebar.is-collapsed .sidebar-nav i {
  margin-right: 0;
  justify-content: center; /* Center icon when text is hidden */
  width: 100%; /* Take full width for centering */
}
/* Ensure header text is hidden when collapsed */
.sidebar.is-collapsed .sidebar-header h3 {
  display: none;
}

.sidebar-footer {
  margin-top: auto; /* Pushes the footer to the bottom */
  padding-top: 20px;
  border-top: 1px solid #444;
}

.logout-button {
  width: 100%;
  display: flex;
  align-items: center;
  /* Adjust justification based on collapsed state */
  justify-content: flex-start; /* Default to left */
  padding: 10px;
  background-color: #dc3545; /* Red for logout */
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1em;
  transition: background-color 0.3s ease;
}

.logout-button:hover {
  background-color: #c82333;
}

.logout-button i {
  margin-right: 10px;
}

/* Adjust logout button justification when collapsed */
.sidebar.is-collapsed .logout-button {
  justify-content: center;
}

.sidebar.is-collapsed .logout-button span {
  display: none;
}
.sidebar.is-collapsed .logout-button i {
  margin-right: 0;
}
</style>
