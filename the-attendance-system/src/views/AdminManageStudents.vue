<template>
  <div class="page-container">
    <header class="page-header">
      <h1>Manage Students</h1>
      <button class="btn-add-new" @click="openAddModal">
        <i class="pi pi-plus"></i>
        Add New Student
      </button>
    </header>

    <SearchInput
      v-model="searchQuery"
      placeholder="Search by ID, name, or email..."
    />

    <div class="content-card">
      <div v-if="isLoading" class="loading-state">Loading...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>

      <div v-else-if="students.length > 0">
        <table class="data-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="student in filteredStudents" :key="student.student_id">
              <td data-label="Student ID">{{ student.student_id }}</td>
              <td data-label="Name">{{ student.name }}</td>
              <td data-label="Email">{{ student.email }}</td>
              <td data-label="Actions">
                <button class="btn-icon" @click="openEditModal(student)" title="Edit"><i class="pi pi-pencil"></i></button>
                <button class="btn-icon btn-delete" @click="confirmDelete(student)" title="Delete"><i class="pi pi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <span v-if="searchQuery">No students match your search.</span>
        <span v-else>No students found. Add one to get started.</span>
      </div>
    </div>
  </div>

  <Teleport to="body">
    <StudentFormModal
      v-if="isModalOpen"
      :is-editing="isEditing"
      :student-data="selectedStudent"
      :all-students="students"
      :is-loading="isSubmitting"
      @close="closeModal"
      @submit="handleSubmit"
    />

    <ConfirmationModal
      v-if="isDeleteModalOpen"
      title="Confirm Deletion"
      :message="`Are you sure you want to permanently delete ${studentToDelete?.name}? This action cannot be undone.`"
      confirmButtonText="Yes, Delete"
      @close="isDeleteModalOpen = false"
      @confirm="handleDelete"
    />
  </Teleport>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue';
import { useToast } from 'vue-toastification';
import { useAdministratorStore } from '@/stores/admin';
import StudentFormModal from '@/components/admin/StudentFormModal.vue';
import ConfirmationModal from '@/components/common/ConfirmationModal.vue';
import SearchInput from '@/components/common/SearchInput.vue';

const adminStore = useAdministratorStore();
const toast = useToast();

const students = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);
const error = ref(null);


const searchQuery = ref('');
const filteredStudents = computed(() => {
  if (!searchQuery.value) {
    return students.value; // Return all if search is empty
  }

  const searchTerm = searchQuery.value.toLowerCase().trim();

  return students.value.filter(student => {
    // Check against multiple fields. Ensure fields exist and are strings.
    const nameMatch = student.name?.toLowerCase().includes(searchTerm);
    const emailMatch = student.email?.toLowerCase().includes(searchTerm);
    const idMatch = student.student_id?.toString().toLowerCase().includes(searchTerm);

    return nameMatch || emailMatch || idMatch;
  });
});


const isModalOpen = ref(false);
const isEditing = ref(false);
const selectedStudent = ref(null);

const isDeleteModalOpen = ref(false)
const studentToDelete = ref(null)

const fetchStudents = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    students.value = await adminStore.fetchStudents();
  } catch (err) {
    error.value = 'Failed to load students.';
    toast.error(error.value);
  } finally {
    isLoading.value = false;
  }
};

onMounted(fetchStudents);

const openAddModal = () => {
  isEditing.value = false;
  selectedStudent.value = null;
  isModalOpen.value = true;
};

const openEditModal = (student) => {
  isEditing.value = true;
  selectedStudent.value = { ...student };
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const handleSubmit = async (formData) => {
  isSubmitting.value = true;
  try {
    if (isEditing.value) {
      await adminStore.updateStudent(selectedStudent.value.student_id, formData);
      toast.success('Student updated successfully!');
    } else {
      await adminStore.createStudent(formData);
      toast.success('Student created successfully!');
    }
    await fetchStudents();
    closeModal();
  } catch (err) {
    toast.error(err.message || 'An error occurred.');
  } finally {
    isSubmitting.value = false;
  }
};

const confirmDelete = (student) => {
  studentToDelete.value = student;
  isDeleteModalOpen.value = true;
};

const handleDelete = async () => {
  try {
    await adminStore.deleteStudent(studentToDelete.value.student_id);
    toast.success(`Student ${studentToDelete.value.name} deleted successfully!`);
    await fetchStudents(); // Refresh the list
  } catch (err) {
    toast.error(err.message || 'Failed to delete student.');
  } finally {
    isDeleteModalOpen.value = false; // Close the modal
  }
};
</script>

<style scoped>
/* NOTE: These styles are nearly identical to AdminManageLecturers.vue */
.page-container{padding:1.5rem}.page-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem}.page-header h1{font-size:2rem;font-weight:700;margin:0}.btn-add-new{background-color:#3b82f6;color:white;padding:0.75rem 1.5rem;border:none;border-radius:6px;cursor:pointer;font-weight:600;display:flex;align-items:center;gap:0.5rem}.content-card{background:white;border-radius:8px;padding:2rem;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1),0 2px 4px -2px rgba(0,0,0,0.1)}.data-table{width:100%;border-collapse:collapse}.data-table th,.data-table td{padding:1rem;text-align:left;border-bottom:1px solid #e5e7eb}.data-table th{font-weight:600;color:#6b7280;font-size:0.75rem;text-transform:uppercase}.data-table td{color:#111827}.btn-icon{background:none;border:none;cursor:pointer;padding:0.5rem;border-radius:50%;margin-right:0.5rem;color:#6b7280}.btn-icon:hover{background-color:#f3f4f6}.btn-delete:hover{color:#ef4444}.loading-state,.empty-state,.error-state{text-align:center;padding:3rem;color:#6b7280}
@media (max-width: 767px) {
  .data-table thead { display: none; }
  .data-table tr { display: block; margin-bottom: 1rem; border-radius: 8px; border: 1px solid #e5e7eb; padding: 1rem; box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.05); }
  .data-table td { display: block; text-align: right; padding: 0.5rem 0; border-bottom: none; position: relative; padding-left: 50%; }
  .data-table td:last-child { border-bottom: none; }
  .data-table td::before { content: attr(data-label); position: absolute; left: 0; width: 45%; padding-right: 10px; white-space: nowrap; text-align: left; font-weight: 600; color: #6b7280; }
}
</style>
