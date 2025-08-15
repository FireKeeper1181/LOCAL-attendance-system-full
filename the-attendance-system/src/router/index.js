import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores'


//Login View
import Login from '@/views/Login.vue'

import Dashboard from '@/views/Dashboard.vue'

//Admin Views
import AdminDashboard from '@/views/AdminDashboard.vue'
import AdminManageLecturers from '@/views/AdminManageLecturers.vue'
import AdminManageStudents from '@/views/AdminManageStudents.vue'
import AdminManageCourses from '@/views/AdminManageCourses.vue'
import AdminManageSections from '@/views/AdminManageSections.vue'
import AdminReports from '@/views/AdminReports.vue'

//Lecturer Views
import LecturerDashboard from '@/views/LecturerDashboard.vue'
import LecturerCoursesSections from '@/views/LecturerCourses&Sections.vue'
import LecturerAttendanceReport from '@/views/LecturerAttendanceReport.vue'

//Student Views
import StudentDashboard from '@/views/StudentDashboard.vue'
import StudentAttendance from '@/views/StudentAttendance.vue'
import StudentCourses from '@/views/StudentCourses.vue'
import CheckIn from '../views/CheckIn.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: Login,
    },
    {
      path: '/',
      name: 'Dashboard',
      component: Dashboard,
      meta: { requiresAuth: true }
    },

    //Admin routes
    {
      path: '/admin/dashboard',
      name: 'AdminDashboard',
      component: AdminDashboard,
      meta: { requiresAuth: true, requiredRole: "admin" }
    },
    {
      path: '/admin/lecturers',
      name: 'AdminManageLecturers',
      component: AdminManageLecturers,
      meta: { requiresAuth: true, requiredRole: "admin" }
    },
    {
      path: '/admin/students',
      name: 'AdminManageStudents',
      component: AdminManageStudents,
      meta: { requiresAuth: true, requiredRole: "admin" }
    },
    {
      path: '/admin/courses',
      name: 'AdminManageCourses',
      component: AdminManageCourses,
      meta: { requiresAuth: true, requiredRole: "admin" }
    },
    {
      path: '/admin/sections',
      name: 'AdminManageSections',
      component: AdminManageSections,
      meta: { requiresAuth: true, requiredRole: "admin" }
    },
    {
      path: '/admin/reports',
      name: 'AdminReports',
      component: AdminReports,
      meta: { requiresAuth: true, requiredRole: "admin" }
    },


    //Lecturer routes
    {
      path: '/lecturer/dashboard',
      name: 'LecturerDashboard',
      component: LecturerDashboard,
      meta: { requiresAuth: true, requiredRole: "lecturer" }
    },
    {
      path: '/lecturer/courses-sections',
      name: 'LecturerCoursesSections',
      component: LecturerCoursesSections,
      meta: { requiresAuth: true, requiredRole: "lecturer" }
    },
    {
      path: '/lecturer/attendance-report',
      name: 'LecturerAttendanceReport',
      component: LecturerAttendanceReport,
      meta: { requiresAuth: true, requiredRole: "lecturer" }
    },


    //Student routes
    {
      path: '/student/dashboard',
      name: 'StudentDashboard',
      component: StudentDashboard,
      meta: { requiresAuth: true, requiredRole: "student" }
    },
    {
      path: '/student/attendance',
      name: 'StudentAttendance',
      component: StudentAttendance,
      meta: { requiresAuth: true, requiredRole: "student" }
    },
    {
      path: '/student/courses',
      name: 'StudentCourses',
      component: StudentCourses,
      meta: { requiresAuth: true, requiredRole: "student" }
    },
    {
      path: '/check-in',
      name: 'CheckIn',
      component: CheckIn,
      meta: { requiresAuth: true, requiredRole: "student" }
    },

  ],
})


router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore();

  if (!authStore.isAuthenticated && localStorage.getItem('token')) {
    try {
      await authStore.checkAuth();
    } catch (error) {
      console.error("Authentication check failed:", error);
      // If checkAuth fails, clear token and redirect to login to prevent loops with invalid tokens
      localStorage.removeItem('token');
      authStore.clearAuth();
      return next('/login');
    }
  }

  const isAuthenticated = authStore.isAuthenticated
  const userRole = authStore.user?.role
  const requiresAuth = to.meta.requiresAuth
  const requiredRole = to.meta.requiredRole

  //If route requires auth and user is not authenticated, redirect to login
  if (requiresAuth && !isAuthenticated) {
    console.log(`Redirecting to /login from ${to.path} (requires auth, not authenticated)`);
    return next("/login");
  }

  //If trying to access login page while authenticated, redirect to dashboard/home
  if (to.path === "/login" && isAuthenticated) {
    console.log(`Redirecting from /login for authenticated user (role: ${userRole})`);
    if (userRole === "admin") {
      return next("/admin/dashboard")
    } else if (userRole === "lecturer") {
      return next("/lecturer/dashboard")
    } else if (userRole === "student") {
      return next("/student/dashboard")
    }
    // Fallback if role is not recognized or no specific dashboard
    return next("/")
  }


  if (to.path === '/' && isAuthenticated) {
    console.log(`Redirecting from / for authenticated user (role: ${userRole})`);
    if (userRole === "admin") {
      return next("/admin/dashboard");
    } else if (userRole === "lecturer") {
      return next("/lecturer/dashboard");
    } else if (userRole === "student") {
      return next("/student/dashboard");
    }
    // Fallback: If role is unknown, allow original navigation to proceed or redirect to a generic home
    return next(); // Allows going to `/` if no specific dashboard for role
  }


  //If a role is required and user's role doesn't match
  if (requiresAuth && requiredRole && userRole !== requiredRole) {
    console.warn(`Access denied: User role (${userRole}) does not match required role (${requiredRole}) for route ${to.path}`)

    if (isAuthenticated) {
      if (userRole === "admin") return next("/admin/dashboard")
      if (userRole === "lecturer") return next("/lecturer/dashboard")
      if (userRole === "student") return next("/student/dashboard")

      return next("/")

    } else {
      return next("/login")
    }
  }

  next()
})

export default router
