<template>
  <div class="content-card">
    <div v-if="reports && reports.length > 0">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Course</th>
            <th>Section</th>
            <th>Present / Total</th> <th>Attendance %</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="report in reports" :key="report.report_id" class="clickable-row" @click="$emit('row-clicked', report)">
            <td data-label="Date">{{ formatDate(report.report_date) }}</td>
            <td data-label="Course">{{ report.course_code }}</td>
            <td data-label="Section">{{ report.section_name }}</td>
            <td data-label="Present / Total">
              {{ report.present_students }} / {{ report.total_students }}
            </td>
            <td data-label="Attendance %">{{ formatPercentage(report.attendance_percentage) }}</td>
            <td data-label="Actions">
              <button class="btn-link">View Details</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="empty-state">
      <p>No attendance reports found for the selected criteria.</p>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'; // Import defineEmits

const props = defineProps({
  reports: {
    type: Array,
    required: true,
    default: () => [],
    validator: (value) => {
      if (value.length === 0) return true;
      return value.every(report =>
        report.report_id &&
        report.course_code &&
        report.section_name &&
        report.report_date &&
        typeof report.total_students === 'number' &&
        typeof report.present_students === 'number' &&
        typeof report.attendance_percentage === 'number'
      );
    },
  },
});

const emit = defineEmits(['row-clicked']); // Declare the emitted event

const formatDate = (dateString) => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}-${month}-${year}`;
};

const formatPercentage = (percentage) => {
  if (typeof percentage === 'number') {
    return percentage.toFixed(2) + '%';
  }
  return 'N/A%';
};
</script>

<style scoped>
.content-card {
  background: white;
  border-radius: 8px;
  padding: 2rem;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1);
  overflow-x: auto; /* Ensures table is scrollable on small screens if needed */
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

.data-table th, .data-table td {
  padding: 1rem;
  border-bottom: 1px solid #e5e7eb;
}

.data-table th {
  font-weight: 600;
  color: #6b7280;
  font-size: 0.75rem;
  text-transform: uppercase;
}

.clickable-row {
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.clickable-row:hover {
  background-color: #f9fafb;
}

.btn-link {
  background: none;
  border: none;
  color: #3b82f6;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
  padding: 0;
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}
</style>
