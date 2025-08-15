<template>
  <div class="modal-overlay" @click.self="$emit('close')">

    <div class="modal-container">

      <div class="modal-header">

        <h2>{{ formTitle }}</h2>
        <button class="close-btn" @click="$emit('close')">&times;</button>

      </div>


      <form @submit.prevent>

        <div class="modal-body">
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

          <div class="form-group form-group-checkbox">
            <input type="checkbox" id="is_admin" v-model="form.is_admin" />
            <label for="is_admin">Make this user an Administrator?</label>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn-secondary" @click="$emit('close')">Cancel</button>
          <button type="button" class="btn-primary" :disabled="isLoading || !!emailError" @click="submitForm">{{ submitButtonText }}</button>
        </div>

      </form>
    </div>
  </div>
</template>



<script setup>
import { ref, watch, computed } from 'vue';

const props = defineProps({
  isEditing: { type: Boolean, default: false },
  lecturerData: { type: Object, default: () => null },
  allLecturers: { type: Array, default: () => [] }, // <-- ADD NEW PROP
  isLoading: { type: Boolean, default: false },
});

const emit = defineEmits(['close', 'submit']);

const form = ref({
  name: '',
  email: '',
  password: '',
  is_admin: false,
});

const emailError = ref(''); // <-- ADD REF FOR ERROR MESSAGE

// Watch for changes in the email field to perform live validation
watch(() => form.value.email, (newEmail) => {
  if (!newEmail) {
    emailError.value = '';
    return;
  }

  const emailToCheck = newEmail.trim().toLowerCase();

  const isEmailTaken = props.allLecturers.some(lecturer => {
    // If we are editing, we must exclude the current lecturer from the check
    if (props.isEditing && lecturer.lecturer_id === props.lecturerData.lecturer_id) {
      return false;
    }
    return lecturer.email.toLowerCase() === emailToCheck;
  });

  if (isEmailTaken) {
    emailError.value = 'This email address is already in use.';
  } else {
    emailError.value = '';
  }
});


watch(() => props.lecturerData, (newData) => {
  emailError.value = ''; // Reset error when data changes
  if (newData && props.isEditing) {
    form.value = {
      name: newData.name || '',
      email: newData.email || '',
      password: '',
      is_admin: newData.is_admin || false,
    };
  } else {
    form.value = { name: '', email: '', password: '', is_admin: false };
  }
}, { immediate: true });

const formTitle = computed(() => props.isEditing ? 'Edit Lecturer' : 'Create New Lecturer');
const passwordPlaceholder = computed(() => props.isEditing ? 'Leave blank to keep current' : 'Required');

const submitButtonText = computed(() => {
  if (emailError.value) {
    return 'Email Is Taken'; // This text will appear if there's an error
  }
  if (props.isLoading) {
    return 'Processing...';
  }
  return props.isEditing ? 'Update' : 'Create';
});

const submitForm = () => {
  // Double-check for error before submitting
  if (emailError.value) return;
  emit('submit', form.value);
};
</script>

<style scoped>
/* Modal styling */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0,0,0,0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}
.modal-container {
  background: white;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.3);
}
.modal-header {
  padding: 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.modal-header h2 {
  margin: 0;
  font-size: 1.25rem;
}
.close-btn {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: #9ca3af;
}
.modal-body {
  padding: 1.5rem;
}
.form-group {
  margin-bottom: 1rem;
}
.form-group-checkbox {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.form-group-checkbox label {
  margin-bottom: 0;
  font-weight: normal;
}
.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}
input[type="text"],
input[type="email"],
input[type="password"] {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  box-sizing: border-box;
}
.modal-footer {
  padding: 1.5rem;
  border-top: 1px solid #e5e7eb;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

button.btn-primary:disabled {
  background-color: #9ca3af;
  cursor: not-allowed;
}

.btn-primary { background-color: #3b82f6; color: white; }
.btn-secondary { background-color: #e5e7eb; color: #1f2937; }
button { padding: 0.75rem 1.5rem; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; }

.error-text {
  color: #ef4444; /* A nice red color for errors */
  font-size: 0.875rem;
  margin-top: 0.5rem;
}
</style>
