<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-container">
      <div class="modal-header">
        <h2>{{ formTitle }}</h2>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </div>
      <form @submit.prevent="submitForm">
        <div class="modal-body">
          <div class="form-group">
            <label for="course_code">Course Code</label>
            <input type="text" id="course_code" v-model="form.course_code" :disabled="isEditing" required placeholder="e.g., CS101" />
            <p v-if="courseCodeError" class="error-text">{{ courseCodeError }}</p>
          </div>
          <div class="form-group">
            <label for="course_name">Course Name</label>
            <input type="text" id="course_name" v-model="form.course_name" required placeholder="e.g., Introduction to Computer Science" />
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
          <button type="submit" class="btn-primary" :disabled="isLoading || !!courseCodeError">{{ isEditing ? 'Update' : 'Create' }}</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue';

const props = defineProps({
  isEditing: { type: Boolean, default: false },
  courseData: { type: Object, default: () => null },
  allCourses: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'submit']);

const form = ref({ course_code: '', course_name: '' });
const courseCodeError = ref('');

// Watcher for Course Code validation
watch(() => form.value.course_code, (newCode) => {
  if (props.isEditing) return; // Don't validate code in edit mode
  if (!newCode) {
    courseCodeError.value = '';
    return;
  }
  const codeToCheck = newCode.trim().toUpperCase();
  const isCodeTaken = props.allCourses.some(course => course.course_code.toUpperCase() === codeToCheck);
  courseCodeError.value = isCodeTaken ? 'This Course Code is already in use.' : '';
});

// Watcher to populate form data when editing
watch(() => props.courseData, (newData) => {
  courseCodeError.value = '';
  if (newData && props.isEditing) {
    form.value = {
      course_code: newData.course_code || '',
      course_name: newData.course_name || '',
    };
  } else {
    form.value = { course_code: '', course_name: '' };
  }
}, { immediate: true });

const formTitle = computed(() => props.isEditing ? 'Edit Course' : 'Create New Course');

const submitForm = () => {
  if (courseCodeError.value) return;
  // When updating, the backend only needs the course name
  const payload = props.isEditing ? { course_name: form.value.course_name } : { ...form.value };
  emit('submit', payload);
};
</script>

<style scoped>
/* NOTE: These styles are identical to the other form modals */
.modal-overlay{position:fixed;top:0;left:0;width:100%;height:100%;background-color:rgba(0,0,0,0.6);display:flex;justify-content:center;align-items:center;z-index:1000}.modal-container{background:white;border-radius:8px;width:90%;max-width:500px;box-shadow:0 5px 15px rgba(0,0,0,0.3)}.modal-header{padding:1.5rem;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:center}.modal-header h2{margin:0;font-size:1.25rem}.close-btn{background:none;border:none;font-size:2rem;cursor:pointer;color:#9ca3af}.modal-body{padding:1.5rem}.form-group{margin-bottom:1rem}.form-group label{display:block;margin-bottom:0.5rem;font-weight:500}input[type="text"]{width:100%;padding:0.75rem;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box}input:disabled{background-color:#f3f4f6;cursor:not-allowed}.modal-footer{padding:1.5rem;border-top:1px solid #e5e7eb;display:flex;justify-content:flex-end;gap:1rem}.btn-primary{background-color:#3b82f6;color:white}.btn-primary:disabled{background-color:#9ca3af;cursor:not-allowed}.btn-secondary{background-color:#e5e7eb;color:#1f2937}button{padding:0.75rem 1.5rem;border:none;border-radius:6px;cursor:pointer;font-weight:600}.error-text{color:#ef4444;font-size:0.875rem;margin-top:0.5rem}
</style>
