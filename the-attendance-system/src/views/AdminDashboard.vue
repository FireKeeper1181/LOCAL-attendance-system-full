<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAdministratorStore } from '@/stores/admin';
import { useToast } from 'vue-toastification';

import StatCard from '@/components/dashboard/StatCard.vue';
import TodayAttendanceCard from '@/components/dashboard/TodayAttendanceCard.vue';
import AtRiskStudentsCard from '@/components/dashboard/AtRiskStudentCard.vue';
import AttendanceOverviewChart from '@/components/dashboard/AttendanceOverviewChart.vue';
import LowestAttendanceChart from '@/components/dashboard/LowestAttendanceChart.vue';
import AuditLogModal from '@/components/dashboard/AuditLogModal.vue';
import ItemListModal from '@/components/dashboard/ItemListModal.vue';

// --- STATE MANAGEMENT ---
const adminStore = useAdministratorStore();
const toast = useToast();

const isLoading = ref(true);
const error = ref(null);
const dashboardData = ref(null);


// --- MODAL STATE  ---
const isModalLoading = ref(false);

const isLogModalOpen = ref(false);
const modalTitle = ref('');
const modalLogs = ref([]);

const isItemListModalOpen = ref(false);
const itemListTitle = ref('');
const itemListItems = ref([]);
const itemListHeaders = ref([]);

onMounted(async () => {
  try {
    dashboardData.value = await adminStore.fetchDashboardSummary();
  } catch (err) {
    error.value = 'Failed to load dashboard data. Please try again later.';
    toast.error(error.value);
  } finally {
    isLoading.value = false;
  }
});

const todayAttendance = computed(() => {
    if (!dashboardData.value) return { percentage: 0, vsYesterday: 0 };
    return dashboardData.value.todayAttendance;
});

const comparisonData = computed(() => {
    // This logic can be expanded if the API provides more comparison points
    const difference = todayAttendance.value.percentage - todayAttendance.value.vsYesterday;
    let status = 'stable';
    if (difference > 0) status = 'increase';
    if (difference < 0) status = 'decrease';

    return {
        status: status,
        text: `${status === 'increase' ? 'Higher' : 'Lower'} than yesterday (${todayAttendance.value.vsYesterday}%)`,
    };
});

const overviewChartData = computed(() => {
    if (!dashboardData.value) return { labels: [], datasets: [] };
    const chart = dashboardData.value.charts.overview7d;
    return {
        labels: chart.map(item => new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' })),
        datasets: [{
            label: 'Overall Attendance',
            backgroundColor: 'rgba(59, 130, 246, 0.2)',
            borderColor: '#3B82F6',
            tension: 0.4,
            data: chart.map(item => item.count), // Assuming count is the value to plot
        }],
    };
});

const lowestAttendanceData = computed(() => {
    if (!dashboardData.value) return { labels: [], datasets: [] };
    const chart = dashboardData.value.charts.lowestAttendanceCourses;
    return {
        labels: chart.map(c => c.course_code),
        datasets: [{
            label: 'Attendance %',
            backgroundColor: ['#FCA5A5', '#FDBA74', '#FCD34D', '#A7F3D0', '#93C5FD'],
            data: chart.map(c => parseFloat(c.attendance_percentage.toFixed(1))),
        }],
    };
});

const attendancePeriod = ref('yesterday');

const overviewPeriod = ref('7d'); // '7d' or '30d'

// --- Mock Data (simulating data from your database) ---
const mockStudentLogs = [{ id: 1, name: 'Alice Johnson', entity_id: 'S001', email: 'alice@example.com', action: 'CREATED', timestamp: '2025-08-07T10:00:00Z' }];
const mockLecturerLogs = [{ id: 1, name: 'Dr. Evelyn Reed', entity_id: 'L01', email: 'e.reed@example.com', action: 'CREATED', timestamp: '2025-08-05T11:00:00Z' }];
const mockCourseLogs = [{ id: 1, name: 'Quantum Physics II', entity_id: 'PHY301', action: 'UPDATED', timestamp: '2025-08-07T12:00:00Z' }];
const mockSectionLogs = [{ id: 1, name: 'PHY301 - Section A', entity_id: 'SEC55', action: 'CREATED', timestamp: '2025-08-07T14:00:00Z' }];
const mockAtRiskStudents = [{ id: 1, student_id: 'S101', name: 'David Miller', attendance_percentage: 58 }];
const atRiskHeaders = [{ key: 'student_id', label: 'Student ID' }, { key: 'name', label: 'Name' }, { key: 'attendance_percentage', label: 'Attendance Rate' }];
const mockCourseDetails = { PHY203: [{ id: 1, section: 'Section A', lecturer: 'Dr. Evelyn Reed' }]};
const courseDetailHeaders = [{ key: 'section', label: 'Section Name' }, { key: 'lecturer', label: 'Assigned Lecturer' }];

const overviewChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    y: {
      suggestedMin: 75,
      suggestedMax: 100,
      ticks: {
        callback: function (value) {
          return value + '%';
        },
      },
    },
  },
  plugins: {
    legend: {
      display: false,
    },
  },
};


const overviewChartData7d = {
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  datasets: [
    {
      label: 'Overall Attendance',
      backgroundColor: 'rgba(59, 130, 246, 0.2)',
      borderColor: '#3B82F6',
      tension: 0.4,
      data: [85, 88, 82, 91, 93, 90, 87],
    },
  ],
};

const overviewChartData30d = {
  labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
  datasets: [
    {
      label: 'Overall Attendance',
      backgroundColor: 'rgba(59, 130, 246, 0.2)',
      borderColor: '#3B82F6',
      tension: 0.4,
      data: [88, 90, 86, 91],
    },
  ],
};

const todayPercentage = computed(() => mockAttendanceStats.today);


const setAttendancePeriod = (period) => {
  attendancePeriod.value = period;
};

const lowestAttendanceOptions = {
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: 'y',
  scales: {
    x: {
      beginAtZero: true,
      max: 100,
      ticks: {
        callback: function (value) {
          return value + '%';
        },
      },
    },
  },
  plugins: {
    legend: {
      display: false,
    },
    title: {
        display: false,
    }
  },
};

const setOverviewPeriod = (period) => {
  overviewPeriod.value = period;
};

const handleCourseClick = async (courseCode) => {
  isModalLoading.value = true;
  isItemListModalOpen.value = true;
  itemListTitle.value = `Details for ${courseCode}`;
  itemListHeaders.value = [
      { key: 'section', label: 'Section Name' },
      { key: 'lecturer', label: 'Assigned Lecturer' },
  ];

  try {
    itemListItems.value = await adminStore.fetchCourseDetails(courseCode);
  } catch (err) {
    toast.error(err.message);
    isItemListModalOpen.value = false;
  } finally {
    isModalLoading.value = false;
  }
};

const handleCardClick = async (cardType) => {
  isModalLoading.value = true; // Show loading state in modal

  try {
    if (cardType === 'at-risk-students') {
      // Handle At-Risk Students Modal
      isItemListModalOpen.value = true;
      itemListTitle.value = 'At Risk Students';
      itemListHeaders.value = [
          { key: 'student_id', label: 'Student ID' },
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
      ];
      itemListItems.value = await adminStore.fetchAtRiskStudents();

    } else {
      // Handle All Audit Log Modals
      isLogModalOpen.value = true;
      modalTitle.value = `Recent ${cardType.charAt(0).toUpperCase() + cardType.slice(1)} Activity`;
      modalLogs.value = await adminStore.fetchAuditLogs(cardType);
    }
  } catch (err) {
    toast.error(err.message || 'Failed to load modal data.');
    // Close modals on error
    isLogModalOpen.value = false;
    isItemListModalOpen.value = false;
  } finally {
    isModalLoading.value = false;
  }
};

</script>


<template>
  <div class="dashboard-container">
    <header class="dashboard-header">
      <h1>Admin Dashboard</h1>
      <p>An overview of system activity and key metrics.</p>
    </header>

    <div v-if="isLoading" class="loading-state">
      <p>Loading Dashboard...</p>
    </div>
    <div v-else-if="error" class="error-state">
      <p>{{ error }}</p>
    </div>

    <div v-else-if="dashboardData" class="dashboard-grid">
      <StatCard title="Total Students" :value="dashboardData.totalStudents" icon="pi pi-users" color="#EF4444" @card-click="handleCardClick('students')" />
      <StatCard title="Total Lecturers" :value="dashboardData.totalLecturers" icon="pi pi-id-card" color="#3B82F6" @card-click="handleCardClick('lecturers')" />
      <StatCard title="Total Courses" :value="dashboardData.totalCourses" icon="pi pi-book" color="#10B981" @card-click="handleCardClick('courses')" />
      <StatCard title="Total Sections" :value="dashboardData.totalSections" icon="pi pi-sitemap" color="#F97316" @card-click="handleCardClick('sections')" />

      <div class="attendance-card-wrapper">
          <TodayAttendanceCard
            :percentage="todayAttendance.percentage"
            :status="comparisonData.status"
            :comparisonText="comparisonData.text"
          />
      </div>

      <AtRiskStudentsCard :count="dashboardData.atRiskStudentCount" thresholdText="Below 80% attendance" @card-click="handleCardClick('at-risk-students')" />

      <div class="chart-card-container">
        <div class="chart-wrapper">
            <AttendanceOverviewChart
                :chart-data="overviewChartData"
                :chart-options="overviewChartOptions"
            />
        </div>
      </div>

      <div class="chart-card-container">
        <h3 class="chart-title">Courses with Lowest Attendance</h3>
        <div class="chart-wrapper">
          <LowestAttendanceChart
            :chart-data="lowestAttendanceData"
            :chart-options="lowestAttendanceOptions"
            @course-clicked="handleCourseClick"
          />
        </div>
      </div>
    </div>

    <AuditLogModal :is-open="isLogModalOpen" :title="modalTitle" :logs="modalLogs" @close="isLogModalOpen = false" />
    <ItemListModal :is-open="isItemListModalOpen" :title="itemListTitle" :items="itemListItems" :headers="itemListHeaders" @close="isItemListModalOpen = false" />
  </div>
</template>


<style scoped>
.dashboard-container {
  padding: 1.5rem;
  width: 100%;
  box-sizing: border-box;
}


.dashboard-header {
  margin-bottom: 1.5rem;
}

.dashboard-header h1 {
  font-size: 2rem;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.dashboard-header p {
  color: #6b7280;
  margin-top: 0.25rem;
  font-size: 1rem;
}

/* A NEW, SIMPLER GRID DEFINITION */
.dashboard-grid {
  display: grid;
  gap: 1.5rem;
  /* Define 4 columns that can shrink to 0, preventing overflow */
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

/* --- Component-Specific Grid Placement --- */

/* By default, components will take up 1 grid column. We only need to define spans for larger items. */
/* We target the components directly using their root class from their own files */
.attendance-card-wrapper, /* UPDATED */
.at-risk-card,
.chart-card-container {
  grid-column: span 2; /* All larger cards will span 2 columns */
}

.attendance-card-wrapper {
  /* This container will hold both the filter and the card */
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.attendance-filter-group {
  display: flex;
  flex-wrap: wrap; /* ADD THIS LINE */
  gap: 0.5rem;
  background-color: #f3f4f6;
  padding: 0.5rem;
  border-radius: 0.5rem;
  align-self: flex-start; /* Make the filter group only as wide as its content */
}

.attendance-filter-group button {
  background-color: transparent;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  cursor: pointer;
  font-weight: 600;
  color: #4b5563;
  transition: all 0.2s ease;
}

.attendance-filter-group button.active {
  background-color: #ffffff;
  color: #111827;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
}

/* --- Chart-Specific Styling --- */

/* This is the card container FOR THE CHART */
.chart-card-container {
  background-color: #ffffff;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  border: 1px solid #e5e7eb;
  min-height: 380px;
  display: flex;
  flex-direction: column; /* This is crucial */
}

.chart-title {
  margin: 0 0 1rem 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #111827;
  flex-shrink: 0;
}

/* The stable wrapper for the chart itself */
.chart-wrapper {
  flex-grow: 1; /* Fills available vertical space */
  position: relative; /* Provides positioning context for the chart canvas */
  min-height: 0; /* A final fix for flex-item sizing in some browsers */
  overflow: hidden; /* ADD THIS LINE: Force containment of the chart */
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap; /* Allow wrapping on small screens */
  gap: 1rem;
  margin-bottom: 1rem;
}

.chart-title {
  margin: 0; /* Remove margin since the header now handles spacing */
}

.chart-filter-group {
  display: flex;
  background-color: #f3f4f6;
  border-radius: 0.375rem;
  padding: 0.25rem;
}

.chart-filter-group button {
  background-color: transparent;
  border: none;
  padding: 0.375rem 0.75rem;
  border-radius: 0.25rem;
  cursor: pointer;
  font-weight: 500;
  font-size: 0.875rem;
  color: #4b5563;
  transition: all 0.2s ease;
}

.chart-filter-group button.active {
  background-color: #ffffff;
  color: #111827;
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
}

.placeholder-text {
  flex-grow: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
  font-style: italic;
}


/* --- Responsive Adjustments --- */

@media (max-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  /* This tells our larger cards to only span 1 column on the 2-column grid */
  .attendance-card,
  .at-risk-card,
  .chart-card-container {
    grid-column: span 1;
  }
}

@media (max-width: 767px) {
  .dashboard-grid {
    grid-template-columns: 1fr; /* Single column on mobile */
  }

  /* On mobile, all items should take up 1 full column */
  .attendance-card,
  .at-risk-card,
  .chart-card-container {
    grid-column: span 1;
  }
  .dashboard-container {
    /* Remove the extra padding on mobile to prevent overflow */
    padding: 0;
  }
  .attendance-filter-group {
    flex-direction:row;
    align-items: flex-start;
    overflow: hidden;
  }
  .attendance-filter-group button {
    width: 100%;
    margin-bottom: 0.25rem;
  }
}
</style>
