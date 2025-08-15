<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-container">
      <div class="modal-header">
        <h2>{{ isEditing ? 'Edit Section' : 'Create New Section' }}</h2>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </div>
      <form @submit.prevent="submitForm">
        <div class="modal-body">
          <div class="form-group">
            <label for="section_name">Section Name</label>
            <input type="text" id="section_name" v-model="form.section_name" required placeholder="e.g., Section A, Group 1" />
          </div>
          <div class="form-group">
            <label for="course_code">Course</label>
            <select id="course_code" v-model="form.course_code" required>
              <option :value="''" disabled>Select a course</option>
              <option v-for="course in allCourses" :key="course.course_code" :value="course.course_code">
                {{ course.course_code }} - {{ course.course_name }}
              </option>
            </select>
          </div>
          <div v-if="!isLecturerRole" class="form-group">
            <label for="lecturer_id">Lecturer</label>
            <select id="lecturer_id" v-model="form.lecturer_id" required>
              <option :value="null" disabled>Select a lecturer</option>
              <option v-for="lecturer in allLecturers" :key="lecturer.lecturer_id" :value="lecturer.lecturer_id">
                {{ lecturer.name }}
              </option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
          <button type="submit" class="btn-primary" :disabled="isLoading">{{ isEditing ? 'Update Section' : 'Create Section' }}</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
const authStore = useAuthStore();
const isLecturerRole = computed(() => authStore.isLecturer);

const props = defineProps({
  isEditing: Boolean,
  sectionData: Object,
  allCourses: Array,
  allLecturers: Array,
  isLoading: Boolean,
});
const emit = defineEmits(['close', 'submit']);

const form = ref({
  section_name: '',
  course_code: '',
  lecturer_id: null,
});

watch(() => props.sectionData, (newData) => {
  if (newData && props.isEditing) {
    form.value = {
      section_name: newData.section_name || '',
      course_code: newData.course_code || '',
      lecturer_id: newData.lecturer_id || null,
    };
  } else {
    form.value = { section_name: '', course_code: '', lecturer_id: null };
  }
}, { immediate: true });

const submitForm = () => {
  emit('submit', { ...form.value });
};
</script>

<style scoped>
/* NOTE: Using the same proven modal styles */
.modal-overlay{position:fixed;top:0;left:0;width:100%;height:100%;background-color:rgba(0,0,0,0.6);display:flex;justify-content:center;align-items:center;z-index:1000}.modal-container{background:white;border-radius:8px;width:90%;max-width:500px;box-shadow:0 5px 15px rgba(0,0,0,0.3)}.modal-header{padding:1.5rem;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:center}.modal-header h2{margin:0;font-size:1.25rem}.close-btn{background:none;border:none;font-size:2rem;cursor:pointer;color:#9ca3af}.modal-body{padding:1.5rem}.form-group{margin-bottom:1rem}.form-group label{display:block;margin-bottom:0.5rem;font-weight:500}input,select{width:100%;padding:0.75rem;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box}input:disabled,select:disabled{background-color:#f3f4f6;cursor:not-allowed}.modal-footer{padding:1.5rem;border-top:1px solid #e5e7eb;display:flex;justify-content:flex-end;gap:1rem}.btn-primary{background-color:#3b82f6;color:white}.btn-primary:disabled{background-color:#9ca3af;cursor:not-allowed}.btn-secondary{background-color:#e5e7eb;color:#1f2937}button{padding:0.75rem 1.5rem;border:none;border-radius:6px;cursor:pointer;font-weight:600}
</style>
