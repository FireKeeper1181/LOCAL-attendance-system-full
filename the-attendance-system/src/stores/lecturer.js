import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useAuthStore } from './auth'
import { io } from "socket.io-client";

export const useLecturerStore = defineStore('lecturer', () => {
  const authStore = useAuthStore()

  const socket = io(import.meta.env.VITE_API_BASE_URL);

  // State
  const activeQrCode = ref(null); // Will hold the full QR code object { qr_string, course_code, etc. }
  const isQrModalMinimized = ref(false);
  const isQrModalActive = ref(false); // Tracks if the system is active at all
  const sections = ref([])
  const activeQRCodes = ref([])
  const attendanceRecords = ref([])
  const isLoading = ref(false)
  const error = ref(null)
  const lecturerAttendanceReports = ref([])
  const realTimeAttendees = ref([]);


  // Computed
  const activeSections = computed(() => sections.value)

  const lecturerCourses = computed(() => {
    const courseCodes = new Set()
    sections.value.forEach(section => {
      if (section.course_code) {
        courseCodes.add(section.course_code)
      }
    })
    return Array.from(courseCodes)
  })

  // Actions


  const fetchDashboardSummary = async () => {
    try {
        if (!authStore.user?.lecturer_id) return null;
        const response = await authStore.authAxios.get(`/lecturers/${authStore.user.lecturer_id}/dashboard-summary`);
        return response.data;
    } catch (err) {
        console.error("Error fetching lecturer dashboard summary:", err);
        // Don't throw an error that crashes the page, just return null or an empty object
        return null;
    }
  };

  const fetchStudentsInSection = async (sectionId) => {
    try {
      const response = await authStore.authAxios.get(`/sections/${sectionId}/students`);
      return response.data;
    } catch (err) {
      console.error(`Error fetching students for section ${sectionId}:`, err);
      throw err;
    }
  };

  const fetchAllCourses = async () => {
    try {
      isLoading.value = true;
      const response = await authStore.authAxios.get('/courses'); // Uses the new /api/courses route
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


  /**
   * Fetches all students who are already enrolled in ANY section of a given course.
   * @param {string} courseCode - The course code to check against.
   * @returns {Promise<Array>} An array of student enrollment objects.
   */
  const fetchEnrolledStudentsForCourse = async (courseCode) => {
      try {
          const response = await authStore.authAxios.get(`/courses/${courseCode}/enrolled-students`);
          return response.data;
      } catch (err) {
          console.error(`Error fetching enrolled students for course ${courseCode}:`, err);
          // We throw the error so the component can handle it, e.g., show a toast.
          throw err;
      }
  };





  /**
   * Generates a new QR code for a course.
   * @param {string} courseCode - The code of the course to generate QR for.
   * @param {number} expiresInMinutes - The duration in minutes until the QR code expires.
   * @returns {Promise<Object>} The newly generated QR code object.
   */
  const generateQRCode = async (courseCode, expiresInMinutes = 10, session_id = null) => {
    try {
      isLoading.value = true
      error.value = null

      const payload = {
        course_code: courseCode,
        expires_in_minutes: expiresInMinutes
      };

      if (session_id) {
        payload.session_id = session_id;
      }

      // --- DIAGNOSTIC LINE ADDED HERE ---
      console.log('authStore.authAxios in generateQRCode (lecturer):', authStore.authAxios);

      const response = await authStore.authAxios.post("/qrcodes", payload)

      const newQRCode = response.data.qrcode // Backend returns { message, qrcode }
      // The `activeQRCodes` is a local frontend state.
      // If backend returns actual active QRs or if this is for immediate display, push it.
      // If you need a comprehensive list, you'd fetch it separately on load.
      setGeneratedQrCode(newQRCode);

      listenForAttendance(courseCode)

    } catch (err) {
      error.value = err.response?.data?.message || err.message || "Failed to generate QR code"
      console.error("Error generated QR code:", err)
      throw err

    } finally {
      isLoading.value = false
    }
  }


  /**
   * Views attendance records for a specific section.
   * Note: Backend currently returns ALL attendance for a section, not filtered by date.
   * Date filtering must be done client-side if needed.
   * @param {number} sectionID - The ID of the section.
   * @returns {Promise<Array>} An array of attendance records.
   */
  const viewAttendance = async (sectionID) => { // Removed 'date' parameter
    try {
      isLoading.value = true
      error.value = null

      // --- DIAGNOSTIC LINE ADDED HERE ---
      console.log('authStore.authAxios in viewAttendance (lecturer):', authStore.authAxios);

      // Corrected endpoint
      const response = await authStore.authAxios.get(`/sections/${sectionID}/attendance`)

      attendanceRecords.value = response.data
      return response.data

    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to view attendance'
      console.error('Error viewing attendance:', err)
      throw err

    } finally {
      isLoading.value = false
    }
  }


  /**
   * Assigns (creates) a new section.
   * @param {Object} sectionData - Contains section_name and course_code.
   * @param {string} sectionData.section_name - Name of the section.
   * @param {string} sectionData.course_code - Course code for the section.
   * @returns {Promise<Object>} The newly created section object.
   */
  const assignSection = async (sectionData) => {
    try {
      isLoading.value = true
      error.value = null

      const payload = {
        section_name: sectionData.section_name, // Match backend payload
        course_code: sectionData.course_code,   // Match backend payload
        lecturer_id: authStore.user.lecturer_id // From authStore user
      }

      // --- DIAGNOSTIC LINE ADDED HERE ---
      console.log('authStore.authAxios in assignSection (lecturer):', authStore.authAxios);

      // Corrected endpoint
      const response = await authStore.authAxios.post('/sections', payload)

      const newSection = response.data.section // Backend returns { message, section }
      sections.value.push(newSection) // Add to local state
      return newSection

    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to assign section'
      console.error('Error assigning section:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  }


  const fetchAllStudents = async () => {
    try {
      const response = await authStore.authAxios.get('/students');
      return response.data;
    } catch (err) {
      console.error('Error fetching all students:', err);
      throw err;
    }
  };

  const updateSection = async (sectionId, sectionData) => {
    try {
        await authStore.authAxios.put(`/sections/${sectionId}`, sectionData);
        // After a successful update, refresh the sections list
        await updateCourseList();
    } catch (err) {
        console.error('Error updating section:', err);
        throw err.response?.data || err;
    }
  };

  const deleteSection = async (sectionId) => {
    try {
        await authStore.authAxios.delete(`/sections/${sectionId}`);
        // After a successful delete, refresh the sections list
        await updateCourseList();
    } catch (err) {
        console.error('Error deleting section:', err);
        throw err.response?.data || err;
    }
  };


  /**
   * Fetches all attendance reports for the logged-in lecturer.
   * Corresponds to GET /api/lecturers/:lecturer_id/attendance-reports
   * @param {string} startDate Optional start date for filtering (YYYY-MM-DD).
   * @param {string} endDate Optional end date for filtering (YYYY-MM-DD).
   * @returns {Promise<Array>} An array of attendance report objects.
   */
  const fetchLecturerAttendanceReports = async (startDate = null, endDate = null, courseCode = null, sectionId = null) => {
    try {
      isLoading.value = true
      error.value = null

      if (!authStore.user?.lecturer_id) {
        console.warn("Lecturer ID not available. Cannot fetch attendance reports.");
        return [];
      }

      // Base URL for the endpoint
      let url = `/lecturers/${authStore.user.lecturer_id}/attendance-reports`;

      // Build query parameters
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (courseCode) params.append('course_code', courseCode); // Add course_code
      if (sectionId) params.append('section_id', sectionId); // Add section_id

      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await authStore.authAxios.get(url);
      lecturerAttendanceReports.value = response.data;
      return response.data;

    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to generate attendance reports'
      console.error('Error generating attendance reports:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  }



  /**
   * Fetches the sections assigned to the logged-in lecturer.
   * This effectively serves as their "course list" (sections they teach).
   */
  const updateCourseList = async () => {
    try {
      isLoading.value = true
      error.value = null

      if (!authStore.user?.lecturer_id) {
        console.warn("Lecturer ID not available. Cannot fetch sections.");
        return;
      }

      // --- DIAGNOSTIC LINE ADDED HERE ---
      console.log('authStore.authAxios in updateCourseList (lecturer):', authStore.authAxios);

      // Corrected endpoint and uses lecturer_id from authStore
      const response = await authStore.authAxios.get(`/lecturers/${authStore.user.lecturer_id}/sections`)

      // Assuming 'sections.value' will now hold the sections assigned to this lecturer
      sections.value = response.data
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to update lecturer sections'
      console.error('Error updating lecturer sections:', err)
      // No re-throw here as this is often called on mount and failure shouldn't block app
    } finally {
      isLoading.value = false
    }
  }



  /**
   * Deactivates (deletes) a QR code.
   * @param {number} qrCodeID - The ID of the QR code to deactivate.
   */
  const deactivateQRCode = async (qrCodeID) => {
    try {
      isLoading.value = true
      error.value = null

      // --- DIAGNOSTIC LINE ADDED HERE ---
      console.log('authStore.authAxios in deactivateQRCode (lecturer):', authStore.authAxios);

      // Corrected method and endpoint
      await authStore.authAxios.delete(`/qrcodes/${qrCodeID}`)

      // Remove the QR code from the activeQRCodes list
      activeQRCodes.value = activeQRCodes.value.filter(qr => qr.qrcode_id !== qrCodeID)
      // Optionally, refetch active QRCodes if your backend has a GET /qrcodes/active endpoint

    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to deactivate QR code'
      console.error('Error deactivating QR code:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  }


  /**
   * Adds multiple students to a specific section in a batch.
   * @param {number} sectionID - The ID of the section to add students to.
   * @param {Array<number>} studentIDs - An array of student IDs to add.
   * @returns {Promise<Object>} The backend response message.
   */
  const addStudentsToSectionBatch = async (sectionID, studentIDs) => {
    try {
      isLoading.value = true
      error.value = null

      if (!Array.isArray(studentIDs) || studentIDs.length === 0) {
        throw new Error("An array of student IDs is required for batch add.");
      }

      // --- DIAGNOSTIC LINE ADDED HERE ---
      console.log('authStore.authAxios in addStudentsToSectionBatch (lecturer):', authStore.authAxios);

      const response = await authStore.authAxios.post(`/sections/${sectionID}/students/batch-add`, {
        student_ids: studentIDs // Matches backend's expected payload
      });
      return response.data; // e.g., { message: "Students added to section in batch successfully." }
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to add students in batch'
      console.error('Error adding students in batch:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  };


  /**
   * Removes multiple students from a specific section in a batch.
   * @param {number} sectionID - The ID of the section to remove students from.
   * @param {Array<number>} studentIDs - An array of student IDs to remove.
   * @returns {Promise<Object>} The backend response message.
   */
  const removeStudentsFromSectionBatch = async (sectionID, studentIDs) => {
    try {
      isLoading.value = true
      error.value = null

      if (!Array.isArray(studentIDs) || studentIDs.length === 0) {
        throw new Error("An array of student IDs is required for batch remove.");
      }

      // --- DIAGNOSTIC LINE ADDED HERE ---
      console.log('authStore.authAxios in removeStudentsFromSectionBatch (lecturer):', authStore.authAxios);

      const response = await authStore.authAxios.post(`/sections/${sectionID}/students/batch-remove`, {
        student_ids: studentIDs // Matches backend's expected payload
      });
      return response.data; // e.g., { message: "X student(s) removed from section in batch successfully." }
    } catch (err) {
      error.value = err.response?.data?.message || err.message || 'Failed to remove students in batch'
      console.error('Error removing students in batch:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  };


  /**
   * Fetches detailed attendance for a specific section and date.
   * @param {number} sectionId
   * @param {string} reportDate (YYYY-MM-DD)
   * @returns {Promise<Array>} Array of student attendance details.
   */
  const fetchDetailedAttendance = async (sectionId, reportDate) => {
    // This action doesn't manage store's global isLoading/error to avoid conflicts
    // with other actions. The modal component manages its own loading/error.
    try {
      const response = await authStore.authAxios.get(`/attendance-reports/details/${sectionId}/${reportDate}`);
      return response.data; // Return the detailed attendance data
    } catch (err) {
      console.error('Error fetching detailed attendance:', err);
      throw err; // Re-throw to allow component/modal to catch
    }
  };


  /**
   * Updates (marks present/absent) a student's attendance for a specific section and date.
   * @param {number} sectionId
   * @param {number} studentId
   * @param {string} reportDate (YYYY-MM-DD)
   * @param {boolean} isPresent - true to mark present, false to mark absent
   * @returns {Promise<Object>} Backend response message.
   */
  const updateStudentAttendance = async (sectionId, studentId, reportDate, isPresent) => {
    // This action also doesn't manage store's global isLoading/error
    try {
      const response = await authStore.authAxios.post(`/attendance/update`, {
        section_id: sectionId,
        student_id: studentId,
        report_date: reportDate,
        is_present: isPresent,
      });
      return response.data; // Returns { message: "..." }
    } catch (err) {
      console.error('Error updating student attendance:', err);
      throw err; // Re-throw to allow component/modal to catch
    }
  };


  /**
    * Sets the active QR code data and opens the modal.
    * @param {object} qrCodeObject - The QR code object from the backend.
    */
  const setGeneratedQrCode = (qrCodeObject) => {
    activeQrCode.value = qrCodeObject;
    isQrModalActive.value = true;
    isQrModalMinimized.value = false; // Always show full modal on new generation
  };

  /**
    * Toggles the minimized state of the QR modal.
    * This should ONLY minimize if a QR code is already generated.
    */
  const toggleMinimizeQrCode = () => {
    if (isQrModalActive.value && activeQrCode.value) {
      isQrModalMinimized.value = !isQrModalMinimized.value;
    }
  };

  /**
   * Closes the QR modal, adding a confirmation prompt if a QR is active.
   */
  const closeQrCode = () => {
    if (activeQrCode.value) {
      if (window.confirm("This will permanently close and discard the current QR code. Continue?")) {
        stopListeningForAttendance()
        activeQrCode.value = null;
        isQrModalActive.value = false;
        isQrModalMinimized.value = false;

        // NEW: Emit event to notify component about modal closure
        // This will trigger cleanup in the component
        window.dispatchEvent(new CustomEvent('qr-modal-closed'));
      }
      // If user cancels, do nothing
    } else {
      // If no QR code was ever generated, just close it without a prompt
      isQrModalActive.value = false;

      // NEW: Also emit event for consistency
      window.dispatchEvent(new CustomEvent('qr-modal-closed'));
    }
  };

  /**
   * Real-time attendance action
   */
  const listenForAttendance = async (courseCode) => {


    try {
      //Fetch ALL sections for the given course code
      const response = await authStore.authAxios.get(`/courses/${courseCode}/sections`)
      const allSectionsForCourse = response.data

      if (allSectionsForCourse.length > 0 ) {
        console.log(`Joining all rooms for course ${courseCode}`, allSectionsForCourse.map(s => s.section_id))

        //Join a socket room for every section of the course
        allSectionsForCourse.forEach(section => {
          socket.emit("join_section", section.section_id)
        })

        //Set up the listener for new attendance
        // socket.on("attendance_update", (attendee) => {
        //   console.log("Received attendance_update:", attendee)
        //   realTimeAttendees.value.unshift(attendee)
        // })


      }
    } catch (error) {
      console.error("Failed to fetch all sections for real-time listener: ", error)

      //Handle error appropriately, maybe show a message to the lecturer
      error.value = "Could not start real-time session for all sections."

    }
  };

  const clearRealTimeAttendees = () => {
    realTimeAttendees.value = [];
  };

  /**
   * Stop listening for real-time attendance action
   */
  const stopListeningForAttendance = () => {
    socket.off(`attendance_update`) //Remove the listener to prevent memory leaks
    console.log("Stopped listening for attendance updates.")
  };





  return {
    fetchDashboardSummary,
    fetchStudentsInSection,
    sections,
    activeQRCodes,
    attendanceRecords,
    isLoading,
    error,
    activeSections,
    lecturerCourses,
    lecturerAttendanceReports,
    generateQRCode,
    viewAttendance,
    assignSection,
    fetchLecturerAttendanceReports,
    updateCourseList,
    deactivateQRCode,
    addStudentsToSectionBatch,
    removeStudentsFromSectionBatch,
    fetchDetailedAttendance,
    updateStudentAttendance,
    activeQrCode,
    isQrModalMinimized,
    isQrModalActive,
    setGeneratedQrCode,
    toggleMinimizeQrCode,
    closeQrCode,
    realTimeAttendees,
    listenForAttendance,
    clearRealTimeAttendees,
    stopListeningForAttendance,
    fetchAllStudents,
    updateSection,
    deleteSection,
    fetchAllCourses,
    fetchEnrolledStudentsForCourse,
    socket,
  }
})
