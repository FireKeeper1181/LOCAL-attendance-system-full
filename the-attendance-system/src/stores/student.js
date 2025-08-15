import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
import { useAuthStore } from './auth';

export const useStudentStore = defineStore('student', () => {
    const authStore = useAuthStore();

    // State
    const enrolledCourses = ref([]);
    const attendanceRecords = ref([]); // This will hold the full Present/Absent history
    const isLoading = ref(false);
    const offlineAttendanceQueue = ref(JSON.parse(localStorage.getItem('offlineQueue') || '[]'));
    const error = ref(null);
    // Note: Offline queue can be added back if needed, removed for simplicity for now.

    // Actions
    const fetchEnrolledCourses = async () => {
        isLoading.value = true;
        error.value = null;
        try {
            // This now calls the new, secure /api/student/courses endpoint
            const response = await authStore.authAxios.get('/student/courses');
            enrolledCourses.value = response.data;
        } catch (err) {
            error.value = 'Failed to fetch enrolled courses.';
            console.error(error.value, err);
        } finally {
            isLoading.value = false;
        }
    };

    const fetchAttendanceRecords = async () => {
        isLoading.value = true;
        error.value = null;
        try {
            // This now calls the new endpoint that returns both Present and Absent records
            const response = await authStore.authAxios.get('/student/attendance-history');
            attendanceRecords.value = response.data;
        } catch (err) {
            error.value = 'Failed to fetch attendance records.';
            console.error(error.value, err);
        } finally {
            isLoading.value = false;
        }
    };

    const markAttendance = async (qrString, sectionId) => {
      try {
          const response = await authStore.authAxios.post('/attendance/record', {
              qr_string: qrString,
              section_id: sectionId
          });

          await fetchAttendanceRecords();

          // Manually add the isSynced flag to the returned record for the component
          const returnedRecord = response.data.record || {};
          returnedRecord.isSynced = true;
          return returnedRecord;

      } catch (err) {
          console.error("Failed to mark attendance:", err);

          // Create a more informative error to throw
          const errorMessage = err.response?.data?.message || "Failed to mark attendance.";
          throw new Error(errorMessage);
      }
    };

    // Computed property for a high-level attendance summary
    const attendanceSummary = computed(() => {
        const total = attendanceRecords.value.length;
        if (total === 0) return { total: 0, present: 0, percentage: 0 };

        const present = attendanceRecords.value.filter(r => r.status === 'Present').length;
        const percentage = total > 0 ? (present / total) * 100 : 0;

        return {
            total,
            present,
            percentage: parseFloat(percentage.toFixed(1))
        };
    });

    return {
        enrolledCourses,
        attendanceRecords,
        offlineAttendanceQueue,
        isLoading,
        error,
        fetchEnrolledCourses,
        fetchAttendanceRecords, // This function is now correctly defined and exposed
        markAttendance,
        attendanceSummary
    };
});
