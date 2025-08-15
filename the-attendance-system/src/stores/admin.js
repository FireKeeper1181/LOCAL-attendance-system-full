import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
import axios from 'axios';
import { useAuthStore } from './auth';

// Define the base URL for your API
const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL}/api`; // Ensure this matches your backend URL

export const useAdministratorStore = defineStore('admin', () => {
  const authStore = useAuthStore();

  // State
  const students = ref([]);
  const lecturers = ref([]);
  const courses = ref([]);
  const sections = ref([]); // Added for section management
  const sectionStudents = ref([]); // To store students for a specific section
  const sectionAttendanceRecords = ref([]); // Specific for section attendance reports
  const studentAttendanceRecords = ref([]); // Specific for individual student attendance reports
  const currentQrCode = ref(null); // To store details of a fetched QR code
  const isLoading = ref(false);
  const error = ref(null);

  // Computed
  const totalStudents = computed(() => students.value.length);
  const totalLecturers = computed(() => lecturers.value.length);
  const totalCourses = computed(() => courses.value.length);
  const totalSections = computed(() => sections.value.length); // Added for sections

  // Helper to get auth headers for axios
  const getAuthHeaders = () => {
    return {
      headers: {
        'Authorization': `Bearer ${authStore.token}`
      }
    };
  };



  // --- Lecturer Management ---
  const createLecturer = async (lecturerData) => {
    isLoading.value = true;
    error.value = null;
    try {
      // The component sends `name`, `email`, `password`, `is_admin`
      const response = await axios.post(`${API_BASE_URL}/admin/lecturers`, lecturerData, getAuthHeaders());
      await fetchLecturers(); // Refresh the list after creating
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to create lecturer.';
      error.value = errorMessage;
      console.error("Error creating lecturer:", err);
      throw new Error(errorMessage); // Throw error so component can catch it
    } finally {
      isLoading.value = false;
    }
  };

  const updateLecturer = async (lecturerId, lecturerData) => {
    isLoading.value = true;
    error.value = null;
    try {
      // The component sends `name`, `email`, `password`, `is_admin`
      const response = await axios.put(`${API_BASE_URL}/admin/lecturers/${lecturerId}`, lecturerData, getAuthHeaders());
      await fetchLecturers(); // Refresh the list after updating
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to update lecturer.';
      error.value = errorMessage;
      console.error("Error updating lecturer:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const deleteLecturer = async (lecturerId) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.delete(`${API_BASE_URL}/admin/lecturers/${lecturerId}`, getAuthHeaders());
      await fetchLecturers(); // Refresh the list after deleting
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to delete lecturer.';
      error.value = errorMessage;
      console.error("Error deleting lecturer:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };




  // --- Student Management ---
  const createStudent = async (studentData) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.post(`${API_BASE_URL}/admin/students`, studentData, getAuthHeaders());
      await fetchStudents(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to create student.';
      error.value = errorMessage;
      console.error("Error creating student:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const updateStudent = async (studentId, studentData) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.put(`${API_BASE_URL}/admin/students/${studentId}`, studentData, getAuthHeaders());
      await fetchStudents(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to update student.';
      error.value = errorMessage;
      console.error("Error updating student:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const deleteStudent = async (studentId) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.delete(`${API_BASE_URL}/admin/students/${studentId}`, getAuthHeaders());
      await fetchStudents(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to delete student.';
      error.value = errorMessage;
      console.error("Error deleting student:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };





  // Individual fetch functions for students and lecturers to keep state updated
  const fetchStudents = async () => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.get(`${API_BASE_URL}/admin/students`, getAuthHeaders());
      students.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to fetch students.';
      console.error("Error fetching students:", err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchLecturers = async () => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.get(`${API_BASE_URL}/admin/lecturers`, getAuthHeaders());
      lecturers.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to fetch lecturers.';
      console.error("Error fetching lecturers:", err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // --- Course Management ---
  const createCourse = async (courseData) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.post(`${API_BASE_URL}/admin/courses`, courseData, getAuthHeaders());
      await fetchCourses(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to create course.';
      error.value = errorMessage;
      console.error("Error creating course:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const updateCourse = async (courseCode, courseData) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.put(`${API_BASE_URL}/admin/courses/${courseCode}`, courseData, getAuthHeaders());
      await fetchCourses(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to update course.';
      error.value = errorMessage;
      console.error("Error updating course:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const deleteCourse = async (courseCode) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.delete(`${API_BASE_URL}/admin/courses/${courseCode}`, getAuthHeaders());
      await fetchCourses(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to delete course.';
      error.value = errorMessage;
      console.error("Error deleting course:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const fetchCourses = async () => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.get(`${API_BASE_URL}/admin/courses`, getAuthHeaders());
      courses.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to fetch courses.';
      console.error("Error fetching courses:", err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // --- Section Management ---
  const createSection = async (sectionData) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.post(`${API_BASE_URL}/sections`, sectionData, getAuthHeaders());
      await fetchSections(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to create section.';
      error.value = errorMessage;
      console.error("Error creating section:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const updateSection = async (sectionId, sectionData) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.put(`${API_BASE_URL}/sections/${sectionId}`, sectionData, getAuthHeaders());
      await fetchSections(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to update section.';
      error.value = errorMessage;
      console.error("Error updating section:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const deleteSection = async (sectionId) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.delete(`${API_BASE_URL}/sections/${sectionId}`, getAuthHeaders());
      await fetchSections(); // Refresh the list
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to delete section.';
      error.value = errorMessage;
      console.error("Error deleting section:", err);
      throw new Error(errorMessage);
    } finally {
      isLoading.value = false;
    }
  };

  const fetchSections = async () => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.get(`${API_BASE_URL}/sections`, getAuthHeaders());
      sections.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to fetch sections.';
      console.error("Error fetching sections:", err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };


  // --- Student Enrollment in Sections ---
  const fetchStudentsInSection = async (section_id) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.get(`${API_BASE_URL}/sections/${section_id}/students`, getAuthHeaders());
      sectionStudents.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to fetch students for section ${section_id}.`;
      console.error(`Error fetching students in section ${section_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const addStudentToSection = async (section_id, student_id) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.post(`${API_BASE_URL}/sections/${section_id}/students`, { student_id }, getAuthHeaders());
      await fetchStudentsInSection(section_id); // Refresh
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to add student ${student_id} to section ${section_id}.`;
      console.error(`Error adding student ${student_id} to section ${section_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const batchAddStudentsToSection = async (section_id, student_ids) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.post(`${API_BASE_URL}/sections/${section_id}/students/batch-add`, { student_ids }, getAuthHeaders());
      await fetchStudentsInSection(section_id); // Refresh
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to batch add students to section ${section_id}.`;
      console.error(`Error batch adding students to section ${section_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const removeStudentFromSection = async (section_id, student_id) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.delete(`${API_BASE_URL}/sections/${section_id}/students/${student_id}`, getAuthHeaders());
      await fetchStudentsInSection(section_id); // Refresh
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to remove student ${student_id} from section ${section_id}.`;
      console.error(`Error removing student ${student_id} from section ${section_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const batchRemoveStudentsFromSection = async (section_id, student_ids) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.post(`${API_BASE_URL}/sections/${section_id}/students/batch-remove`, { student_ids }, getAuthHeaders());
      await fetchStudentsInSection(section_id); // Refresh
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to batch remove students from section ${section_id}.`;
      console.error(`Error batch removing students from section ${section_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  /**
   * NEW: Fetches all students already enrolled in ANY section of a given course.
   * This is used to prevent an admin from adding a student to a second section of the same course.
   * @param {string} courseCode - The course code to check against.
   * @returns {Promise<Array>} An array of student enrollment objects.
   */
  const fetchEnrolledStudentsForCourse = async (courseCode) => {
    try {
      // Uses the existing backend endpoint GET /api/courses/:course_code/enrolled-students
      const response = await axios.get(`${API_BASE_URL}/courses/${courseCode}/enrolled-students`, getAuthHeaders());
      return response.data;
    } catch (err) {
      console.error(`Error fetching enrolled students for course ${courseCode}:`, err);
      throw new Error(err.response?.data?.message || `Failed to fetch enrolled students for course ${courseCode}.`);
    }
  };


  // --- QR Code Management ---
  const generateQrCode = async (course_code, expires_in_minutes) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.post(`${API_BASE_URL}/qrcodes`, { course_code, expires_in_minutes }, getAuthHeaders());
      currentQrCode.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to generate QR code.';
      console.error("Error generating QR code:", err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };


  /**
   * Fetches details of a specific QR code by its ID.
   * This action is now ENABLED as the backend route GET /api/qrcodes/:qrcode_id exists.
   * @param {number} qrcode_id - The ID of the QR code to fetch.
   * @returns {Promise<Object>} The QR code details.
   */
  const fetchQrCodeDetails = async (qrcode_id) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await authStore.authAxios.get(`/qrcodes/${qrcode_id}`);
      currentQrCode.value = response.data; // Assuming backend returns the QR code object directly
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to fetch QR code ${qrcode_id}.`;
      console.error(`Error fetching QR code ${qrcode_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const invalidateQrCode = async (qrcode_id) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.delete(`${API_BASE_URL}/qrcodes/${qrcode_id}`, getAuthHeaders());
      currentQrCode.value = null; // Clear current QR code after invalidation
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to invalidate QR code ${qrcode_id}.`;
      console.error(`Error invalidating QR code ${qrcode_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  // --- Attendance Reports ---
  const fetchSectionAttendance = async (section_id) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.get(`${API_BASE_URL}/sections/${section_id}/attendance`, getAuthHeaders());
      sectionAttendanceRecords.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to fetch attendance for section ${section_id}.`;
      console.error(`Error fetching attendance for section ${section_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchStudentAttendance = async (student_id) => {
    isLoading.value = true;
    error.value = null;
    try {
      const response = await axios.get(`${API_BASE_URL}/students/${student_id}/attendance`, getAuthHeaders());
      studentAttendanceRecords.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || err.message || `Failed to fetch attendance for student ${student_id}.`;
      console.error(`Error fetching attendance for student ${student_id}:`, err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };



  // --- Reports Management ---

  const fetchDashboardSummary = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/reports/dashboard-summary`, getAuthHeaders());
      return response.data;
    } catch (error) {
      console.error('Failed to fetch dashboard summary:', error);
      throw new Error(error.response?.data?.message || 'Could not fetch dashboard summary.');
    }
  };

  const fetchAuditLogs = async (logType) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/reports/logs/${logType}`, getAuthHeaders());
        return response.data;
    } catch (error) {
        console.error(`Failed to fetch ${logType} logs:`, error);
        throw new Error(error.response?.data?.message || `Could not fetch ${logType} logs.`);
    }
  };

  const fetchAtRiskStudents = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/reports/at-risk-students`, getAuthHeaders());
        return response.data;
    } catch (error) {
        console.error('Failed to fetch at-risk students:', error);
        throw new Error(error.response?.data?.message || 'Could not fetch at-risk students.');
    }
  };

  const fetchCourseDetails = async (courseCode) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/reports/course-details/${courseCode}`, getAuthHeaders());
        return response.data;
    } catch (error) {
        console.error(`Failed to fetch details for course ${courseCode}:`, error);
        throw new Error(error.response?.data?.message || 'Could not fetch course details.');
    }
  };


  const fetchAttendanceReport = async (filters) => {
    try {
      // Convert the filters object into URL query parameters
      const params = new URLSearchParams();
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.course_code) params.append('course_code', filters.course_code);
      if (filters.lecturer_id) params.append('lecturer_id', filters.lecturer_id);
      if (filters.section_id) params.append('section_id', filters.section_id);

      const response = await axios.get(`${API_BASE_URL}/reports/attendance?${params.toString()}`, getAuthHeaders());
      return response.data;
    } catch (err) {
      console.error("Error generating attendance report:", err);
      throw new Error(err.response?.data?.message || "Failed to generate attendance report.");
    }
  };

  const fetchSectionsForCourse = async (courseCode) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/courses/${courseCode}/sections`, getAuthHeaders());
      return response.data;
    } catch (err) {
      console.error(`Error fetching sections for course ${courseCode}:`, err);
      throw new Error(err.response?.data?.message || `Failed to fetch sections for course ${courseCode}.`);
    }
  };





  // --- Load All Initial Data ---
  const loadAllData = async () => {
    isLoading.value = true;
    error.value = null;
    try {
      // Load students, lecturers, courses, and sections in parallel
      const [studentsRes, lecturersRes, coursesRes, sectionsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/admin/students`, getAuthHeaders()),
        axios.get(`${API_BASE_URL}/admin/lecturers`, getAuthHeaders()),
        axios.get(`${API_BASE_URL}/admin/courses`, getAuthHeaders()),
        axios.get(`${API_BASE_URL}/sections`, getAuthHeaders()) // Fetch all sections
      ]);

      students.value = studentsRes.data;
      lecturers.value = lecturersRes.data;
      courses.value = coursesRes.data;
      sections.value = sectionsRes.data;

    } catch (err) {
      error.value = err.response?.data?.message || err.message || "Error loading all admin data:";
      console.error("Error loading all admin data:", err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    students,
    lecturers,
    courses,
    sections,
    sectionStudents,
    sectionAttendanceRecords,
    studentAttendanceRecords,
    currentQrCode,
    isLoading,
    error,
    totalStudents,
    totalLecturers,
    totalCourses,
    totalSections,
    createLecturer,
    updateLecturer,
    deleteLecturer,
    createStudent,
    updateStudent,
    deleteStudent,
    createCourse,
    updateCourse,
    deleteCourse,
    createSection,
    updateSection,
    deleteSection,
    fetchStudentsInSection,
    addStudentToSection,
    batchAddStudentsToSection,
    removeStudentFromSection,
    batchRemoveStudentsFromSection,
    fetchEnrolledStudentsForCourse,
    generateQrCode,
    fetchQrCodeDetails,
    invalidateQrCode,
    fetchSectionAttendance,
    fetchStudentAttendance,
    loadAllData,
    fetchAttendanceReport,
    fetchStudents,
    fetchLecturers,
    fetchCourses,
    fetchSections,
    fetchSectionsForCourse,
    fetchDashboardSummary,
    fetchAuditLogs,
    fetchAtRiskStudents,
    fetchCourseDetails,
  };
});
