<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <button class="close-button" @click="$emit('close')">&times;</button>
      <h2>Attendance Details for {{ reportDateFormatted }}</h2>
      <h3>{{ courseCode }} - {{ sectionName }}</h3>

      <div v-if="isLoading" class="loading-indicator">Loading detailed attendance...</div>
      <div v-else-if="error" class="error-message">Error: {{ error }}</div>
      <div v-else class="attendance-lists-container">
        <div class="attended-students-list">
          <h4>Attended Students ({{ attendedStudents.length }})</h4>
          <ul v-if="attendedStudents.length">
            <li v-for="student in attendedStudents" :key="student.student_id">
              {{ student.student_name }} ({{ student.student_id }})
              <span v-if="student.is_manual_override" class="manual-tag">(Manual)</span>
              <button
                v-if="student.is_manual_override" class="mark-absent-button"
                @click="updateAttendanceStatus(student.student_id, false)"
                :disabled="isUpdatingAttendance" title="Mark as absent (only for manual entries)"
              >
                Mark Absent
              </button>
            </li>
          </ul>
          <p v-else>No students attended this session.</p>
        </div>

        <div class="absent-students-list">
          <h4>Absent Students ({{ absentStudents.length }})</h4>
          <ul v-if="absentStudents.length">
            <li v-for="student in absentStudents" :key="student.student_id">
              {{ student.student_name }} ({{ student.student_id }})
              <button
                class="mark-present-button"
                @click="updateAttendanceStatus(student.student_id, true)"
                :disabled="isUpdatingAttendance"
                title="Mark as present"
              >
                Mark Present
              </button>
            </li>
          </ul>
          <p v-else>All students attended this session.</p>
        </div>
      </div>
      <div v-if="isUpdatingAttendance" class="updating-message">Updating attendance...</div>
      <div v-if="updateError" class="update-error-message">Error updating: {{ updateError }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { useLecturerStore } from '@/stores/lecturer'; // Re-using lecturer store for detailed attendance
import { useAuthStore } from '@/stores/auth';
import { useToast } from 'vue-toastification';

const props = defineProps({
  sectionId: {
    type: Number,
    required: true,
  },
  reportDate: { // YYYY-MM-DD string
    type: String,
    required: true,
  },
  courseCode: {
    type: String,
    required: true,
  },
  sectionName: {
    type: String,
    required: true,
  },
});

const emit = defineEmits(['close', 'attendance-updated']);

const lecturerStore = useLecturerStore();
const authStore = useAuthStore();
const toast = useToast();

const detailedAttendance = ref([]);
const isLoading = ref(false);
const error = ref(null);
const isUpdatingAttendance = ref(false);
const updateError = ref(null);

// Computed properties to split students into attended/absent
const attendedStudents = computed(() => detailedAttendance.value.filter(s => s.is_present));
const absentStudents = computed(() => detailedAttendance.value.filter(s => !s.is_present));

const reportDateFormatted = computed(() => {
  if (!props.reportDate) return '';
  const [year, month, day] = props.reportDate.split('-');
  return `${day}-${month}-${year}`; // DD-MM-YYYY format
});

const fetchDetailedAttendance = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    // Call a new action in lecturerStore (we'll add this next)
    detailedAttendance.value = await lecturerStore.fetchDetailedAttendance(props.sectionId, props.reportDate);
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to fetch detailed attendance.';
    console.error('Error fetching detailed attendance:', err);
    toast.error(error.value);
  } finally {
    isLoading.value = false;
  }
};

const updateAttendanceStatus = async (student_id, is_present) => {
  isUpdatingAttendance.value = true;
  updateError.value = null;
  try {
    const result = await lecturerStore.updateStudentAttendance(
      props.sectionId,
      student_id,
      props.reportDate,
      is_present
    );
    toast.success(result.message || 'Attendance updated!');
    // Re-fetch detailed attendance to update the lists in the modal
    await fetchDetailedAttendance();
    // Emit event to parent to re-fetch main attendance reports table
    emit('attendance-updated');
  } catch (err) {
    updateError.value = err.response?.data?.message || 'Failed to update attendance.';
    console.error('Error updating student attendance:', err);
    toast.error(updateError.value);
  } finally {
    isUpdatingAttendance.value = false;
  }
};

// Fetch data when component is mounted or props change
onMounted(fetchDetailedAttendance);
watch([() => props.sectionId, () => props.reportDate], fetchDetailedAttendance);
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
  width: 90%;
  max-width: 800px;
  max-height: 90vh; /* Limit height and allow scrolling */
  overflow-y: auto; /* Enable scrolling for content */
  position: relative;
  animation: fadeInScale 0.3s ease-out;
}

@keyframes fadeInScale {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.close-button {
  position: absolute;
  top: 15px;
  right: 15px;
  background: none;
  border: none;
  font-size: 1.8em;
  cursor: pointer;
  color: #888;
  padding: 5px;
  line-height: 1;
}

.close-button:hover {
  color: #333;
}

h2, h3 {
  text-align: center;
  color: #2c3e50;
  margin-bottom: 15px;
}

.attendance-lists-container {
  display: flex;
  flex-wrap: wrap; /* Allows wrapping on smaller screens */
  gap: 20px;
  margin-top: 20px;
}

.attended-students-list,
.absent-students-list {
  flex: 1; /* Allows columns to take equal space */
  min-width: 300px; /* Minimum width before wrapping */
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 15px;
  background-color: #f9f9f9;
}

.attended-students-list h4 {
  color: #28a745; /* Green for present */
  border-bottom: 2px solid #28a745;
  padding-bottom: 5px;
  margin-bottom: 15px;
}

.absent-students-list h4 {
  color: #dc3545; /* Red for absent */
  border-bottom: 2px solid #dc3545;
  padding-bottom: 5px;
  margin-bottom: 15px;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px dashed #e0e0e0;
}

li:last-child {
  border-bottom: none;
}

.manual-tag {
  background-color: #ffc107;
  color: #333;
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 0.75em;
  margin-left: 10px;
  font-weight: bold;
}

.mark-present-button,
.mark-absent-button {
  padding: 8px 12px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 0.85em;
  transition: background-color 0.2s ease;
  white-space: nowrap; /* Prevent button text from wrapping */
}

.mark-present-button {
  background-color: #007bff; /* Blue */
  color: white;
}

.mark-present-button:hover:not(:disabled) {
  background-color: #0056b3;
}

.mark-absent-button {
  background-color: #6c757d; /* Grey */
  color: white;
}

.mark-absent-button:hover:not(:disabled) {
  background-color: #5a6268;
}

.mark-present-button:disabled,
.mark-absent-button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.loading-indicator, .error-message, .updating-message, .update-error-message {
  text-align: center;
  padding: 15px;
  font-size: 1.1em;
}

.error-message, .update-error-message {
  color: #dc3545;
}
.updating-message {
    color: #007bff;
}
</style>
