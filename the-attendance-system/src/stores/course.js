import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useAuthStore } from './auth'

export const useCourseStore = defineStore('course', () => {
  const authStore = useAuthStore()

  // State
  const courses = ref([])
  const sections = ref([])
  const enrollments = ref([])
  const isLoading = ref(false)
  const error = ref(null)

  // Actions


  /**
   * Fetches details for a specific course by its code.
   * NOTE: The current backend route for this is Admin-only.
   * If other roles need to view course details, a new backend route
   * (e.g., GET /api/courses/:course_code) without admin restriction is required.
   * @param {string} courseCode - The code of the course to fetch.
   * @returns {Promise<Object>} The course details.
   */
  const getCourseDetails = async (courseCode) => {
    try {
      isLoading.value = true
      error.value = null

      // Corrected endpoint to match backend's /api/admin/courses/:course_code
      const response = await authStore.authAxios.get(`/admin/courses/${courseCode}`)

      // Backend returns the course object directly
      return response.data

    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to retrieve course details'
      console.error('Error fetching course details:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  }


  /**
   * Fetches all sections associated with a specific course.
   * Corresponds to GET /api/courses/:course_code/sections
   * @param {string} courseCode - The code of the course.
   * @returns {Promise<Array>} An array of section objects.
   */
  const fetchCourseSections = async (courseCode) => {
    try {
      isLoading.value = true
      error.value = null
      console.log(`Fetching sections for course ${courseCode}.`);

      const response = await authStore.authAxios.get(`/courses/${courseCode}/sections`);

      sections.value = response.data; // Update local state
      return response.data;

    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to retrieve course sections';
      console.error('Error fetching course sections:', err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  }


  /**
   * Fetches all student enrollments for a specific course.
   * Corresponds to GET /api/courses/:course_code/enrollments
   * @param {string} courseCode - The code of the course.
   * @returns {Promise<Array>} An array of enrollment/student objects.
   */
  const fetchCourseEnrollments = async (courseCode) => {
    try {
      isLoading.value = true
      error.value = null
      console.log(`Fetching enrollments for course ${courseCode}.`);

      const response = await authStore.authAxios.get(`/courses/${courseCode}/enrollments`);

      enrollments.value = response.data; // Update local state
      return response.data;

    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to retrieve course enrollments';
      console.error('Error fetching course enrollments:', err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  const fetchAllCourses = async () => {
    try {
      isLoading.value = true;
      const response = await authStore.authAxios.get('/courses');
      courses.value = response.data;
      return response.data;
    } catch (err) {
      error.value = 'Failed to fetch courses.';
      console.error(err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };


  return {
    courses,
    sections,
    enrollments,
    isLoading,
    error,
    getCourseDetails,
    fetchCourseSections,
    fetchCourseEnrollments,
    fetchAllCourses,
  }
})
