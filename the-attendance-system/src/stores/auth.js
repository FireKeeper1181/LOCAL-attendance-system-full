import { ref, computed } from "vue"
import { defineStore } from "pinia"
import axios from "axios"

const API_BASE_URL = "/api"

export const useAuthStore = defineStore('auth', () => {
  //State
  const user = ref(null)
  const token = ref(localStorage.getItem('token') || null)
  const isLoading = ref(false)
  const error = ref(null)

  //Computed properties
  const isAuthenticated = computed(() => !!user.value && !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isLecturer = computed(() => user.value?.role === 'lecturer')
  const isStudent = computed(() => user.value?.role === 'student')
  const userId = computed(() => {
    if (!user.value) return null
    if (user.value.role === 'admin') return user.value.lecturer_id;
    if (user.value.role === 'student') return user.value.student_id;
    if (user.value.role === 'lecturer') return user.value.lecturer_id;
    return null
  })

  const axiosInstance = axios.create({
    baseURL: API_BASE_URL,
  })

  axiosInstance.interceptors.request.use(
    (config) => {
      const storedToken = localStorage.getItem("token")
      if (storedToken) {
        config.headers.Authorization = `Bearer ${storedToken}`
      }
      return config
    },
    (err) => {
      return Promise.reject(err)
    }
  )


  axiosInstance.interceptors.response.use(
    (response) => response,
    (err) => {
      if (err.response && err.response.status === 401) {
        console.warn("Unauthorized access detected. Clearing authentication.")
        clearAuth()
      }
      return Promise.reject(err)
    }
  )

  const authAxios = computed(() => axiosInstance)


  //Actions
  const login = async (credentials) => {
    try {
      isLoading.value = true
      error.value = null

      const response = await axios.post(`${API_BASE_URL}/login`, credentials)

      const data = response.data

      // Structure user data based on role
      if (data.user) {
        if (data.user.role === 'student') {
          user.value = {
            role: 'student',
            student_id: data.user.student_id,
            name: data.user.name,
            email: data.user.email,
            currentSemesterCourse: data.user.currentSemesterCourse || []
          }
        } else if (data.user.role === 'lecturer') {
          user.value = {
            role: 'lecturer',
            lecturer_id: data.user.lecturer_id,
            name: data.user.name,
            email: data.user.email,
            courseList: data.user.courseList || []
          }
        } else if (data.user.role === 'admin') {
          user.value = {
            role: "admin",
            lecturer_id: data.user.lecturer_id,
            name: data.user.name,
            email: data.user.email
          }
        }
      } else {
        throw new Error("Login successful but no user data returned.")
      }

      token.value = data.token
      localStorage.setItem('token', data.token)

      return data

    } catch (err) {
      error.value = err.response?.data?.message || err.message || "Login failed"
      console.error("Login error:", err)
      throw err

    } finally {
      isLoading.value = false
    }
  }

  const logout = async () => {
    try {
      if (token.value) {
        await authAxios.value.post('/logout')
      }
    } catch (err) {
      console.error('Logout failed', err)

    } finally {
      // Use clearAuth for consistency
      clearAuth();
    }
  }


  //Dedicated action to clear authentication state
  const clearAuth = () => {
    user.value = null;
    token.value = null;
    error.value = null;
    localStorage.removeItem('token');
  };

  const checkAuth = async () => {
    const storedToken = localStorage.getItem('token')
    if (!storedToken) {
      clearAuth(); // Use clearAuth here
      return false;
    }

    try {
      isLoading.value = true

      const response = await authAxios.value.get('/verify')

      const userData = response.data

      if (userData) {
        if (userData.role === 'student') {
          user.value = {
            role: 'student',
            student_id: userData.student_id,
            name: userData.name,
            email: userData.email,
            currentSemesterCourse: userData.currentSemesterCourse || []
          }
        } else if (userData.role === 'lecturer') {
          user.value = {
            role: 'lecturer',
            lecturer_id: userData.lecturer_id,
            name: userData.name,
            email: userData.email,
            courseList: userData.courseList || []
          }
        } else if (userData.role === 'admin') {
          user.value = {
            role: 'admin',
            lecturer_id: userData.lecturer_id,
            name: userData.name,
            email: userData.email
          }
        } else {
          console.warn('checkAuth: Unknown user role or unexpected data structure:', userData);
          clearAuth(); // Use clearAuth here
          return false;
        }
      } else {
        console.warn('checkAuth: Successful response but no user data found.');
        clearAuth(); // Use clearAuth here
        return false;
      }

      token.value = storedToken
      return true

    } catch (err) {
      console.error("Auth verification failed:", err)
      clearAuth(); // Use clearAuth here
      return false

    } finally {
      isLoading.value = false
    }
  }

  return {
    user, token, isLoading, error, isAuthenticated, isAdmin,
    isLecturer, isStudent, userId, login, logout, checkAuth,
    clearAuth, authAxios
  }
})
