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
            <label for="student_id">Student ID</label>
            <input type="text" id="student_id" v-model="form.student_id" :disabled="isEditing" required />
            <p v-if="studentIdError" class="error-text">{{ studentIdError }}</p>
          </div>
          <div class="form-group">
            <label for="name">Full Name</label>
            <input type="text" id="name" v-model="form.name" required />
          </div>
          <div class="form-group">
            <label for="email">Email Address</label>
            <input type="email" id="email" v-model="form.email" required />
            <p v-if="emailError" class="error-text">{{ emailError }}</p>
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" v-model="form.password" :placeholder="passwordPlaceholder" :required="!isEditing" />
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
          <button type="submit" class="btn-primary" :disabled="isLoading || !!emailError || !!studentIdError">{{ isEditing ? 'Update' : 'Create' }}</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue';

const props = defineProps({
  isEditing: { type: Boolean, default: false },
  studentData: { type: Object, default: () => null },
  allStudents: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'submit']);

const form = ref({
  student_id: '',
  name: '',
  email: '',
  password: '',
});

// Create separate error refs for both unique fields
const studentIdError = ref('');
const emailError = ref('');

// Watcher for Student ID validation
watch(() => form.value.student_id, (newId) => {
  if (props.isEditing) return; // Don't validate ID in edit mode
  if (!newId) {
    studentIdError.value = '';
    return;
  }
  const idToCheck = newId.trim();
  const isIdTaken = props.allStudents.some(student => student.student_id === idToCheck);
  studentIdError.value = isIdTaken ? 'This Student ID is already in use.' : '';
});

// Watcher for Email validation
watch(() => form.value.email, (newEmail) => {
  if (!newEmail) {
    emailError.value = '';
    return;
  }
  const emailToCheck = newEmail.trim().toLowerCase();
  const isEmailTaken = props.allStudents.some(student => {
    if (props.isEditing && student.student_id === props.studentData.student_id) {
      return false; // Exclude self in edit mode
    }
    return student.email.toLowerCase() === emailToCheck;
  });
  emailError.value = isEmailTaken ? 'This email address is already in use.' : '';
});

// Watcher to populate form data when editing
watch(() => props.studentData, (newData) => {
  studentIdError.value = '';
  emailError.value = '';
  if (newData && props.isEditing) {
    form.value = {
      student_id: newData.student_id || '',
      name: newData.name || '',
      email: newData.email || '',
      password: '',
    };
  } else {
    form.value = { student_id: '', name: '', email: '', password: '' };
  }
}, { immediate: true });

const formTitle = computed(() => props.isEditing ? 'Edit Student' : 'Create New Student');
const passwordPlaceholder = computed(() => props.isEditing ? 'Leave blank to keep current' : 'Required');

const submitForm = () => {
  if (emailError.value || studentIdError.value) return;
  // We need to map the form fields to match the backend expectations
  const payload = {
    name: form.value.name,
    email: form.value.email,
    password: form.value.password,
  };
  // Only include student_id for new students, as it's part of the route for updates
  if (!props.isEditing) {
    payload.student_id = form.value.student_id;
  }
  emit('submit', payload);
};
</script>

<style scoped>
/* NOTE: These styles are nearly identical to LecturerFormModal.vue */
.modal-overlay{position:fixed;top:0;left:0;width:100%;height:100%;background-color:rgba(0,0,0,0.6);display:flex;justify-content:center;align-items:center;z-index:1000}.modal-container{background:white;border-radius:8px;width:90%;max-width:500px;box-shadow:0 5px 15px rgba(0,0,0,0.3)}.modal-header{padding:1.5rem;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:center}.modal-header h2{margin:0;font-size:1.25rem}.close-btn{background:none;border:none;font-size:2rem;cursor:pointer;color:#9ca3af}.modal-body{padding:1.5rem}.form-group{margin-bottom:1rem}.form-group label{display:block;margin-bottom:0.5rem;font-weight:500}input[type="text"],input[type="email"],input[type="password"]{width:100%;padding:0.75rem;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box}input:disabled{background-color:#f3f4f6;cursor:not-allowed}.modal-footer{padding:1.5rem;border-top:1px solid #e5e7eb;display:flex;justify-content:flex-end;gap:1rem}.btn-primary{background-color:#3b82f6;color:white}.btn-primary:disabled{background-color:#9ca3af;cursor:not-allowed}.btn-secondary{background-color:#e5e7eb;color:#1f2937}button{padding:0.75rem 1.5rem;border:none;border-radius:6px;cursor:pointer;font-weight:600}.error-text{color:#ef4444;font-size:0.875rem;margin-top:0.5rem}
</style>

