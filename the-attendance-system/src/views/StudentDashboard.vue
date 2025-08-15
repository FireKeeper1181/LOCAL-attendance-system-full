<script setup>
import { onMounted, computed, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useStudentStore } from '@/stores/student';
import { useAuthStore } from '@/stores/auth';
import { useAttendanceProcessor } from '@/composables/useAttendanceProcessor';
import { useRoute } from 'vue-router';

import QRCodeScanner from '@/components/QRCodeScanner.vue';

import { defineAsyncComponent } from 'vue';

const NotificationManager = defineAsyncComponent(() =>
  import('@/components/Notifications/NotificationManager.vue')
);

const studentStore = useStudentStore();
const authStore = useAuthStore();
const route = useRoute();

// Destructure with the CORRECT names from your latest student.js store
const {
  enrolledCourses,
  attendanceRecords,
  offlineAttendanceQueue,
  isLoading,
  error,
  attendanceSummary
} = storeToRefs(studentStore);

const {
  statusMessage: attendanceStatusMessage,
  error: attendanceError,
  processCheckIn
} = useAttendanceProcessor();

const currentStudentName = computed(() => authStore.user?.name);

// Fetch necessary data when the component mounts
onMounted(async () => {
  // Call both fetch actions in parallel for faster loading
  const dataFetchPromise = Promise.all([
    studentStore.fetchEnrolledCourses(),
    studentStore.fetchAttendanceRecords()
  ]);

  checkForAttendanceLink(route.query);

  await dataFetchPromise;
});

watch(() => route.query, (newQuery) => {
  checkForAttendanceLink(newQuery);
});

const checkForAttendanceLink = (query) => {
  // Check if the essential parameters from a QR link exist in the URL
  if (query.qr_string && query.course_code) {
    // If they exist, run the attendance process!
    processCheckIn(query);
  }
};
</script>



<template>
  <div class="page-container">
    <header class="page-header">
      <h1>Welcome, {{ currentStudentName || 'Student' }}!</h1>
    </header>

    <NotificationManager />

    <QRCodeScanner />

    <div class="content-card dashboard-overview">
      <h2 class="card-title">Your Snapshot</h2>
      <div v-if="isLoading" class="loading-state">Loading your data...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>
      <div v-else class="overview-cards">
        <div class="card">
          <h3>Enrolled Courses</h3>
          <p>{{ enrolledCourses.length }}</p>
        </div>
        <div class="card">
          <h3>Overall Attendance</h3>
          <p>{{ attendanceSummary.percentage }}%</p>
          <small v-if="attendanceSummary.total > 0">({{ attendanceSummary.present }} / {{ attendanceSummary.total }} classes)</small>
        </div>
        <div class="card">
          <h3>Pending Sync</h3>
          <p>{{ offlineAttendanceQueue.length }}</p>
          <small v-if="offlineAttendanceQueue.length > 0">Records saved offline</small>
        </div>
      </div>
    </div>

    <div class="content-card">
      <h2 class="card-title">Your Enrolled Courses</h2>
      <div v-if="isLoading" class="loading-state">Loading courses...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>
      <div v-else-if="enrolledCourses.length > 0" class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Course Code</th>
              <th>Course Name</th>
              <th>Section Name</th>
              <th>Lecturer</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="course in enrolledCourses" :key="course.section_id">
              <td data-label="Course Code">{{ course.course_code }}</td>
              <td data-label="Course Name">{{ course.course_name }}</td>
              <td data-label="Section">{{ course.section_name }}</td>
              <td data-label="Lecturer">{{ course.lecturer_name || 'N/A' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty-state">You are not currently enrolled in any courses.</p>
    </div>
  </div>

  <div v-if="attendanceStatusMessage || attendanceError" class="attendance-overlay">
    <div class="feedback-card">
      <div v-if="attendanceStatusMessage" class="feedback-message success">{{ attendanceStatusMessage }}</div>
      <div v-if="attendanceError" class="feedback-message error">Error: {{ attendanceError }}</div>
    </div>
  </div>
</template>



<style scoped>
/* Using modern, consistent styling */
.page-container {
  padding: 1.5rem;
}
.page-header {
  margin-bottom: 1.5rem;
}
.page-header h1 {
  font-size: 2rem;
  font-weight: 700;
  margin: 0;
}
.content-card {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
  margin-top: 1.5rem;
}
.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 1.5rem 0;
}

/* Overview Cards */
.overview-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
}
.card {
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 1rem;
  text-align: center;
}
.card h3 {
  margin: 0 0 0.5rem 0;
  font-size: 0.875rem;
  font-weight: 500;
  color: #6b7280;
}
.card p {
  font-size: 2rem;
  font-weight: 700;
  color: #111827;
  margin: 0;
}
.card small {
  font-size: 0.75rem;
  color: #6b7280;
}

/* Table Styles */
.table-container { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th, .data-table td { padding: 1rem; text-align: left; border-bottom: 1px solid #e5e7eb; }
.data-table th { font-weight: 600; color: #6b7280; font-size: 0.75rem; text-transform: uppercase; }

/* State Indicators */
.loading-state, .empty-state, .error-state {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.attendance-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.feedback-card {
  background-color: white;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
  min-width: 300px;
  text-align: center;
}

/* Your existing .feedback-message styles will work here */
 /* .feedback-message.success {  }
.feedback-message.error {  }  */
</style>
