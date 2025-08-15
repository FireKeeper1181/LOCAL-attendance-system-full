<script setup>
import { ref, onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useLecturerStore } from '../stores/lecturer';
import { useAuthStore } from '../stores/auth';
import { useCourseStore } from '../stores/course';
import { useSectionStore } from '../stores/section';
import DatePicker from 'primevue/datepicker';

import LecturerAttendanceReportsTable from '@/components/LecturerAttendanceReportsTable.vue';
import AttendanceDetailModal from '../components/AttendanceDetailModal.vue';

const lecturerStore = useLecturerStore();
const authStore = useAuthStore();
const courseStore = useCourseStore();
const sectionStore = useSectionStore();

const { lecturerAttendanceReports, isLoading, error } = storeToRefs(lecturerStore);
const { courses } = storeToRefs(courseStore);
const { lecturerSections } = storeToRefs(sectionStore);

// Filter parameters
const dateRange = ref();
const selectedCourseCode = ref('');
const selectedSectionId = ref('');

// Modal state
const showAttendanceModal = ref(false);
const selectedReportForModal = ref(null); // To store the report data for the modal

// Computed property to get unique courses for the dropdown from lecturerSections
const availableCourses = computed(() => {
  const uniqueCourses = new Map();
  lecturerSections.value.forEach(section => {
    if (!uniqueCourses.has(section.course_code)) {
      uniqueCourses.set(section.course_code, {
        course_code: section.course_code,
        course_name: section.course_name
      });
    }
  });
  return Array.from(uniqueCourses.values());
});

// Computed property to get sections for the dropdown based on selectedCourseCode
const sectionsForSelectedCourse = computed(() => {
  if (!selectedCourseCode.value) {
    return lecturerSections.value; // Show all sections if no course selected
  }
  return lecturerSections.value.filter(section => section.course_code === selectedCourseCode.value);
});


const fetchReports = async () => {
  let startDateValue = null;
  let endDateValue = null;

  if (dateRange.value) {
    // If it's an array (range selection)
    if (Array.isArray(dateRange.value)) {
      startDateValue = dateRange.value[0] ? dateRange.value[0].toISOString().split('T')[0] : null;
      endDateValue = dateRange.value[1] ? dateRange.value[1].toISOString().split('T')[0] : null;
    }
    // If it's a single date object
    else if (dateRange.value instanceof Date) {
      startDateValue = dateRange.value.toISOString().split('T')[0];
      // When only one date is picked, the end date is the same as the start date
      endDateValue = startDateValue;
    }
  }

  if (authStore.user?.lecturer_id) {
    try {
      await lecturerStore.fetchLecturerAttendanceReports(
        startDateValue,
        endDateValue,
        selectedCourseCode.value,
        selectedSectionId.value
      );
    } catch (err) {
      console.error("Failed to fetch attendance reports in component:", err);
    }
  } else {
    console.warn("Lecturer ID not available. Cannot fetch attendance reports.");
  }
};

const fetchLecturerSections = async () => {
  if (authStore.user?.lecturer_id) {
    await sectionStore.fetchLecturerSections(authStore.user.lecturer_id);
  }
};

// Function to open the modal
const openAttendanceModal = (report) => {
  selectedReportForModal.value = report;
  showAttendanceModal.value = true;
};

// Function to close the modal
const closeAttendanceModal = () => {
  showAttendanceModal.value = false;
  selectedReportForModal.value = null;
};

onMounted(() => {
  fetchLecturerSections(); // Fetch sections for dropdowns first
  fetchReports(); // Then fetch initial reports
});
</script>

<template>
  <div class="lecturer-attendance-report-view">
    <h1>Attendance Reports</h1>

    <div class="filter-section">
      <div class="filter-group">
        <label for="dateRange">Date Range</label>
        <DatePicker v-model="dateRange" selectionMode="range" :manualInput="false" dateFormat="yy-mm-dd" showIcon />
      </div>
      <div class="filter-group">
        <label for="courseCode">Course</label>
        <select id="courseCode" v-model="selectedCourseCode" @change="selectedSectionId = ''">
          <option value="">All Courses</option>
          <option v-for="course in availableCourses" :key="course.course_code" :value="course.course_code">
            {{ course.course_code }} - {{ course.course_name }}
          </option>
        </select>
      </div>
      <div class="filter-group">
        <label for="sectionId">Section</label>
        <select id="sectionId" v-model="selectedSectionId" :disabled="!selectedCourseCode">
          <option value="">All Sections</option>
          <option v-for="section in sectionsForSelectedCourse" :key="section.section_id" :value="section.section_id">
            {{ section.section_name }}
          </option>
        </select>
      </div>
      <div class="filter-group action-group">
        <button @click="fetchReports" :disabled="isLoading">
          <i class="pi pi-filter"></i> Apply Filters
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="loading-indicator">Loading reports...</div>
    <div v-else-if="error" class="error-message">Error: {{ error }}</div>
    <div v-else>
      <LecturerAttendanceReportsTable
        :reports="lecturerAttendanceReports"
        @row-clicked="openAttendanceModal" />
    </div>

    <AttendanceDetailModal
      v-if="showAttendanceModal && selectedReportForModal"
      :sectionId="selectedReportForModal.section_id"
      :reportDate="selectedReportForModal.report_date"
      :courseCode="selectedReportForModal.course_code"
      :sectionName="selectedReportForModal.section_name"
      @close="closeAttendanceModal"
      @attendance-updated="fetchReports" />
  </div>
</template>

<style scoped>
.lecturer-attendance-report-view {
  padding: 1.5rem;
}
h1 {
  font-size: 2rem;
  font-weight: 700;
  margin: 0 0 1.5rem 0;
}

/* Modern Filter Panel Styling */
.filter-section {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);
  margin-bottom: 1.5rem;
  display: flex;
  flex-wrap: wrap; /* Allow filters to wrap on smaller screens */
  gap: 1.5rem;
  align-items: flex-end;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 200px; /* Give dropdowns a minimum width */
  flex: 1; /* Allow them to grow */
}

.filter-group label {
  font-weight: 500;
  color: #374151;
  font-size: 0.875rem;
}

.filter-group select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  box-sizing: border-box;
}

.action-group {
  flex: 0 1 auto; /* Don't allow button group to grow */
}

.action-group button {
  background-color: #3b82f6;
  color: white;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}
.action-group button:disabled {
  background-color: #9ca3af;
  cursor: not-allowed;
}

/* Loading/Error States */
.loading-indicator, .error-message {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}
</style>
