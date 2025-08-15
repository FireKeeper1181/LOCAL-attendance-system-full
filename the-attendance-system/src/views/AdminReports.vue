<template>
  <div class="page-container">
    <header class="page-header">
      <h1>Attendance Reports</h1>
    </header>

    <div class="content-card filter-panel">
      <div class="filter-grid">
        <div class="form-group">
          <label for="dateRange">Date Range</label>
          <DatePicker v-model="dateRange" selectionMode="range" :manualInput="false" dateFormat="yy-mm-dd" showIcon />
        </div>
        <div class="form-group">
          <label for="course">Course</label>
          <select id="course" v-model="filters.course_code">
            <option :value="null">All Courses</option>
            <option  v-for="course in allCourses" :key="course.course_code" :value="course.course_code">
              {{ course.course_name }} ({{ course.course_code }})
            </option>
          </select>
        </div>
        <div class="form-group">
          <label for="lecturer">Lecturer</label>
          <select id="lecturer" v-model="filters.lecturer_id" :disabled="!filters.course_code">
            <option :value="null">All Lecturers</option>
            <option v-for="lecturer in lecturersForSelectedCourse" :key="lecturer.lecturer_id" :value="lecturer.lecturer_id">
              {{ lecturer.name }}
            </option>
          </select>
        </div>
        <div class="form-group">
          <label for="section">Section</label>
          <select id="section" v-model="filters.section_id" :disabled="!filters.course_code">
            <option :value="null">All Sections</option>
            <option v-for="section in sectionsForSelectedLecturer" :key="section.section_id" :value="section.section_id">
              {{ section.section_name }}
            </option>
          </select>
        </div>

      </div>
      <div class="filter-actions">
        <button class="btn-secondary" @click="resetFilters">Reset</button>
        <button class="btn-primary" @click="generateReport" :disabled="isLoading">
          <i class="pi pi-search"></i> {{ isLoading ? 'Generating...' : 'Generate Report' }}
        </button>
      </div>
    </div>

    <!-- Show message when searched but no data -->
    <div v-if="hasSearched && (!reportData || reportData.length === 0)" class="content-card">
      <div class="empty-state">
        <i class="pi pi-info-circle" style="font-size: 3rem; color: #6b7280; margin-bottom: 1rem;"></i>
        <h3 style="color: #6b7280; margin: 0;">No attendance records found</h3>
        <p style="color: #9ca3af; margin: 0.5rem 0 0 0;">Try adjusting your filters or date range.</p>
      </div>
    </div>

    <!-- Report Display -->
    <div v-if="reportData && reportData.length > 0" class="content-card report-display">
      <div class="report-header">
        <h2>Attendance Report</h2>
        <div class="export-buttons">
          <button class="btn-export pdf" @click="exportToPDF">
            <i class="pi pi-file-pdf"></i> Export PDF
          </button>
          <button class="btn-export excel" @click="exportToExcel">
            <i class="pi pi-file-excel"></i> Export Excel
          </button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="summary-cards">
        <div class="summary-card">
          <h4>Total Records</h4>
          <p style="color: #3b82f6;">{{ summary.totalRecords }}</p>
        </div>
        <div class="summary-card">
          <h4>Present</h4>
          <p style="color: #10b981;">{{ summary.totalPresent }}</p>
        </div>
        <div class="summary-card">
          <h4>Absent</h4>
          <p style="color: #ef4444;">{{ summary.totalAbsent }}</p>
        </div>
        <div class="summary-card">
          <h4>Attendance Rate</h4>
          <p style="color: #8b5cf6;">{{ summary.attendanceRate.toFixed(1) }}%</p>
        </div>
      </div>

      <!-- Data Table -->
      <div class="table-container">
        <table class="data-table" id="report-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Student</th>
              <th>Course</th>
              <th>Section</th>
              <th>Lecturer</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in reportData" :key="`${record.student_id}-${record.section_id}-${record.attended_at}`">
              <td data-label="Date">{{ formatDate(record.attended_at) }}</td>
              <td data-label="Student">{{ record.student_name }}</td>
              <td data-label="Course">{{ record.course_name }} ({{ record.course_code }})</td>
              <td data-label="Section">{{ record.section_name }}</td>
              <td data-label="Lecturer">{{ record.lecturer_name }}</td>
              <td data-label="Status">
                <span :class="['status-pill', record.is_present ? 'status-present' : 'status-absent']">
                  {{ record.is_present ? 'Present' : 'Absent' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed, watch } from 'vue';
import { useAdministratorStore } from '@/stores/admin';
import { useToast } from 'vue-toastification';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import DatePicker from 'primevue/datepicker';

const adminStore = useAdministratorStore();
const toast = useToast();

const isLoading = ref(false);
const hasSearched = ref(false);

// Data for dropdowns
const allCourses = ref([]);
const allLecturers = ref([]);
const allSections = ref([]);

const dateRange = ref();

// Filters and report data
const filters = ref({
  course_code: null,
  section_id: null,
  lecturer_id: null,
});
const reportData = ref(null);

const sectionsForSelectedCourse = computed(() => {
  if (!filters.value.course_code) return [];
  return allSections.value.filter(s => s.course_code === filters.value.course_code);
});

const lecturersForSelectedCourse = computed(() => {
  if (!filters.value.course_code) return allLecturers.value; // Show all if no course is selected

  const relevantLecturerIds = new Set(
    sectionsForSelectedCourse.value.map(s => s.lecturer_id)
  );
  return allLecturers.value.filter(l => relevantLecturerIds.has(l.lecturer_id));
});

watch(() => filters.value.course_code, () => {
  // Reset the dependent filters when the course changes
  filters.value.lecturer_id = null;
  filters.value.section_id = null;
});

watch(() => filters.value.lecturer_id, () => {
  // Reset the section if the lecturer changes
  filters.value.section_id = null;
});

const sectionsForSelectedLecturer = computed(() => {
  if (!filters.value.lecturer_id) return sectionsForSelectedCourse.value; // Show all sections for the course
  return sectionsForSelectedCourse.value.filter(s => s.lecturer_id === filters.value.lecturer_id);
});

onMounted(async () => {
  isLoading.value = true;
  try {
    [allCourses.value, allLecturers.value, allSections.value] = await Promise.all([
      adminStore.fetchCourses(),
      adminStore.fetchLecturers(),
      adminStore.fetchSections(),
    ]);
  } catch {
    toast.error('Failed to load filter data.');
  } finally {
    isLoading.value = false;
  }
});

const resetFilters = () => {
  dateRange.value = null;
  filters.value = { course_code: null, section_id: null, lecturer_id: null };
  reportData.value = null;
  hasSearched.value = false;
};

const formatDateForAPI = (date) => {
  if (!date) return null;
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const generateReport = async () => {
  isLoading.value = true;
  hasSearched.value = true;
  reportData.value = null;

  try {
    // PREPARE FILTERS FOR THE API CALL
    const apiFilters = { ...filters.value };

    if (dateRange.value && dateRange.value[0]) {
      apiFilters.startDate = formatDateForAPI(dateRange.value[0]);
    }

    if (dateRange.value && dateRange.value[1]) {
      apiFilters.endDate = formatDateForAPI(dateRange.value[1]);
    }

    console.log("Sending these filters to the backend:", apiFilters);

    reportData.value = await adminStore.fetchAttendanceReport(apiFilters);

    if (reportData.value.length === 0) {
      toast.info('No records found for the selected filters.');
    } else {
      toast.success(`Found ${reportData.value.length} attendance records.`);
    }
  } catch (err) {
    toast.error(err.message || 'Failed to generate report.');
    console.error('Report generation error:', err);
  } finally {
    isLoading.value = false;
  }
};

const summary = computed(() => {
  if (!reportData.value || reportData.value.length === 0) {
    return { attendanceRate: 0, totalPresent: 0, totalAbsent: 0, totalRecords: 0 };
  }
  const totalPresent = reportData.value.filter(r => r.is_present).length;
  const totalRecords = reportData.value.length;
  return {
    totalPresent,
    totalAbsent: totalRecords - totalPresent,
    totalRecords,
    attendanceRate: totalRecords > 0 ? (totalPresent / totalRecords) * 100 : 0,
  };
});

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString();
};

// --- EXPORT FUNCTIONS ---
const exportToPDF = () => {
  try {
    const doc = new jsPDF();
    const title = "Attendance Report";
    const filterText = `Generated on: ${new Date().toLocaleDateString()}`;

    doc.setFontSize(18);
    doc.text(title, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(filterText, 14, 30);

    autoTable(doc, {
      html: '#report-table',
      startY: 35,
      theme: 'grid',
      headStyles: { fillColor: [22, 160, 133] },
    });

    doc.save('attendance_report.pdf');
    toast.success("PDF export started!");
  } catch (e) {
    toast.error("Failed to generate PDF.");
    console.error(e);
  }
};

const exportToExcel = () => {
  try {
    const table = document.getElementById('report-table');
    const workbook = XLSX.utils.table_to_book(table, { sheet: "Attendance Report" });
    XLSX.writeFile(workbook, 'attendance_report.xlsx');
    toast.success("Excel export started!");
  } catch (e) {
    toast.error("Failed to generate Excel file.");
    console.error(e);
  }
};
</script>

<style scoped>
/* Using our consistent modern styling */
:deep(.p-calendar-w-btn .p-inputtext) {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}
.page-container{padding:1.5rem}.page-header{margin-bottom:1.5rem}.page-header h1{font-size:2rem;font-weight:700;margin:0}
.content-card{background:white;border-radius:8px;padding:2rem;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1),0 2px 4px -2px rgba(0,0,0,0.1);margin-top:1.5rem}
.summary-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1rem;margin-bottom:2rem}
.summary-card{background-color:#f9fafb;border:1px solid #f3f4f6;border-radius:8px;padding:1rem;text-align:center}
.summary-card h4{margin:0 0 0.5rem 0;color:#6b7280;font-size:0.875rem;font-weight:500}
.summary-card p{margin:0;font-size:2rem;font-weight:700}
.filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1.5rem}
.form-group label{display:block;margin-bottom:0.5rem;font-weight:500;color:#374151}
input,select{width:100%;padding:0.75rem;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box}
.filter-actions{display:flex;justify-content:flex-end;gap:1rem;margin-top:1.5rem;border-top:1px solid #e5e7eb;padding-top:1.5rem}
button{border:none;border-radius:6px;cursor:pointer;font-weight:600;display:flex;align-items:center;justify-content:center;gap:0.5rem;padding:0.75rem 1.5rem;transition:background-color 0.2s}
.btn-primary{background-color:#4f46e5;color:white}.btn-primary:hover{background-color:#4338ca}.btn-primary:disabled{background-color:#9ca3af;cursor:not-allowed}
.btn-secondary{background-color:#ffffff;color:#374151;border:1px solid #d1d5db}.btn-secondary:hover{background-color:#f9fafb}
.btn-export{padding:0.5rem 1rem;font-size:0.875rem}.excel{background-color:#1e8746;color:white}.excel:hover{background-color:#14532d}.pdf{background-color:#d71b4a;color:white}.pdf:hover{background-color:#9f1239}
.report-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1.5rem}
.report-header h2{margin:0;font-size:1.5rem}
.export-buttons{display:flex;flex-wrap:wrap;gap:0.75rem}
.table-container{overflow-x:auto;width:100%}
.data-table{width:100%;border-collapse:collapse}
.data-table th,.data-table td{padding:0.75rem 1rem;text-align:left;border-bottom:1px solid #e5e7eb;white-space:nowrap}
.data-table th{color:#6b7280;font-size:0.75rem;font-weight:600;text-transform:uppercase}
.status-pill{padding:0.25rem 0.75rem;border-radius:9999px;font-weight:500;font-size:0.875rem}
.status-present{background-color:#dcfce7;color:#166534}
.status-absent{background-color:#fee2e2;color:#991b1b}
.empty-state{text-align:center;padding:3rem;color:#6b7280}
@media (max-width: 767px) {
  .data-table thead { display: none; }
  .data-table tr { display: block; margin-bottom: 1rem; border-radius: 8px; border: 1px solid #e5e7eb; padding: 1rem; }
  .data-table td { display: block; text-align: right; padding: 0.5rem 0; border:none; position: relative; padding-left: 50%; }
  .data-table td::before { content: attr(data-label); position: absolute; left: 0; width: 45%; text-align: left; font-weight: 600; color: #6b7280; }
}
:deep(.p-datepicker-range) {
  background-color: rgba(16, 185, 129, 0.2) !important;
}
.filter-panel select {
  background-color: #f3f4f6;
  font-weight: 600;
}
</style>
