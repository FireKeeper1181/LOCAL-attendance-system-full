<template>
  <div class="page-container">
    <header class="page-header">
      <h1>Dashboard</h1>
      <button class="generate-qr-button" @click="openQrModal">
        <i class="pi pi-qrcode"></i>
        Generate QR Code
      </button>
    </header>

    <div v-if="isLoading" class="loading-state">Loading dashboard...</div>
    <div v-else-if="error" class="error-state">{{ error }}</div>

    <div v-else-if="dashboardData" class="dashboard-grid">
      <StatCard title="My Sections" :value="dashboardData.totalSections" icon="pi pi-sitemap" color="#F97316" />
      <StatCard title="Total Enrolled Students" :value="dashboardData.totalEnrolledStudents" icon="pi pi-users" color="#EF4444" />
      <TodayAttendanceCard :percentage="dashboardData.todayAttendanceRate" status="increase" comparisonText="Across all your sections today" />

      <div class="recent-activity-card">
        <h3>Recent Attendance</h3>
        <div v-if="dashboardData.recentAttendance.length > 0" class="activity-list">
          <div v-for="(item, index) in dashboardData.recentAttendance" :key="index" class="activity-item">
            <span>Attendance recorded for <strong>{{ item.section_name }}</strong></span>
            <span class="timestamp">{{ formatRelativeTime(item.attended_at) }}</span>
          </div>
        </div>
        <div v-else class="empty-state">
          <p>No recent attendance activity.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useLecturerStore } from '@/stores/lecturer';
import StatCard from '@/components/dashboard/StatCard.vue'; // Reusing
import TodayAttendanceCard from '@/components/dashboard/TodayAttendanceCard.vue'; // Reusing

const lecturerStore = useLecturerStore();

const isLoading = ref(true);
const error = ref(null);
const dashboardData = ref(null);

onMounted(async () => {
  try {
    dashboardData.value = await lecturerStore.fetchDashboardSummary();
  } catch (err) {
    error.value = "Failed to load dashboard data.";
  } finally {
    isLoading.value = false;
  }
});

const openQrModal = () => {
  // This action in your store sets the state to show the global QR modal
  lecturerStore.setGeneratedQrCode(null);
};

// Helper function for formatting timestamps
const formatRelativeTime = (timestamp) => {
  const now = new Date();
  const past = new Date(timestamp);
  const diffInSeconds = Math.floor((now - past) / 1000);

  const minutes = Math.floor(diffInSeconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};
</script>

<style scoped>
/* Using styles from Admin dashboard for consistency */
.page-container { padding: 1.5rem; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
.page-header h1 { font-size: 2rem; font-weight: 700; margin: 0; }

.generate-qr-button {
  background-color: #10B981;
  color: white;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1rem;
}

.dashboard-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
}

.loading-state, .error-state { text-align: center; padding: 3rem; color: #6b7280; }

.recent-activity-card {
  background-color: #ffffff;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  border: 1px solid #e5e7eb;
  grid-column: span 2; /* Make it wider */
}
.recent-activity-card h3 {
  margin: 0 0 1rem 0;
  font-size: 1.125rem;
  font-weight: 600;
}
.activity-list { display: flex; flex-direction: column; gap: 1rem; }
.activity-item { display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem; }
.timestamp { color: #6b7280; font-size: 0.85rem; }
.empty-state { text-align: center; color: #9ca3af; padding: 2rem 0; }
</style>
