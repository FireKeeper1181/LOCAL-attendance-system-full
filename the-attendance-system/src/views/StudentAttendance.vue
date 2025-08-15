<template>
  <div class="page-container">
    <header class="page-header">
      <h1>My Attendance History</h1>
    </header>

    <div v-if="offlineAttendanceQueue.length > 0" class="offline-queue-card">
      <h2>Offline Records Pending Sync</h2>
      <p>You have {{ offlineAttendanceQueue.length }} record(s) saved offline that need to be synced.</p>
      <button @click="handleSyncOfflineData" :disabled="isLoading">
        {{ isLoading ? 'Syncing...' : 'Sync Now' }}
      </button>
    </div>

    <div class="content-card">
      <div v-if="isLoading && attendanceRecords.length === 0" class="loading-state">Loading attendance history...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>
      <div v-else-if="attendanceRecords.length > 0">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Course</th>
              <th>Section</th>
              <th>Status</th>
              <th>Check-in Time</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in attendanceRecords" :key="`${record.date}-${record.section_name}`">
              <td data-label="Date">{{ formatDate(record.date) }}</td>
              <td data-label="Course">{{ record.course_code }} - {{ record.course_name }}</td>
              <td data-label="Section">{{ record.section_name }}</td>
              <td data-label="Status">
                <span :class="['status-pill', record.status === 'Present' ? 'status-present' : 'status-absent']">
                  {{ record.status }}
                </span>
              </td>
              <td data-label="Check-in Time">
                {{ record.attended_at ? formatTime(record.attended_at) : 'N/A' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-state">No attendance records found.</div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useStudentStore } from '@/stores/student';

const studentStore = useStudentStore();

// This is the corrected destructuring. It uses `attendanceRecords` directly.
const { attendanceRecords, offlineAttendanceQueue, isLoading, error } = storeToRefs(studentStore);

onMounted(() => {
  studentStore.fetchAttendanceRecords();
});

const handleSyncOfflineData = () => {
  // Your sync logic here if you keep the offline feature
};

// Helper functions for formatting
const formatDate = (dateString) => new Date(dateString).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const formatTime = (dateString) => new Date(dateString).toLocaleTimeString();
</script>

<style scoped>
/* Using modern styles from other views for consistency */
.page-container { padding: 1.5rem; }
.page-header { margin-bottom: 1.5rem; }
.page-header h1 { font-size: 2rem; font-weight: 700; margin: 0; }
.content-card { background: white; border-radius: 8px; padding: 2rem; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1); }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th, .data-table td { padding: 1rem; text-align: left; border-bottom: 1px solid #e5e7eb; }
.data-table th { font-weight: 600; color: #6b7280; font-size: 0.75rem; text-transform: uppercase; }
.loading-state, .empty-state, .error-state { text-align: center; padding: 3rem; color: #6b7280; }
.status-pill { padding: 0.25rem 0.75rem; border-radius: 9999px; font-weight: 500; font-size: 0.875rem; }
.status-present { background-color: #dcfce7; color: #166534; }
.status-absent { background-color: #fee2e2; color: #991b1b; }
.offline-queue-card { background-color: #fefce8; border: 1px solid #fde047; color: #713f12; padding: 1.5rem; border-radius: 8px; margin-bottom: 1.5rem; }
</style>
