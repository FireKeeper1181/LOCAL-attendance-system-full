import { createPinia } from 'pinia'

export const pinia = createPinia()

// Export all stores for easy importing
export { useAuthStore } from './auth'
export { useStudentStore } from './student'
export { useLecturerStore } from './lecturer'
export { useAdministratorStore } from './admin'
export { useCourseStore } from './course'
