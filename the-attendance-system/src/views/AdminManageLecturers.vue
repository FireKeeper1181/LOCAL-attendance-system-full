<template>
  <div class="page-container">
    <header class="page-header">
      <h1>Manage Lecturers</h1>
      <button class="btn-add-new" @click="openAddModal">
        <i class="pi pi-plus"></i>
        Add New Lecturer
      </button>
    </header>

    <SearchInput
      v-model="searchQuery"
      placeholder="Search by ID, name, or email..."
    />

    <div class="content-card">
      <div v-if="isLoading" class="loading-state">Loading...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>

        <table v-if="filteredLecturers.length > 0" class="lecturers-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="lecturer in filteredLecturers" :key="lecturer.lecturer_id">
              <td data-label="ID">{{ lecturer.lecturer_id }}</td>
              <td data-label="Name">{{ lecturer.name }}</td>
              <td data-label="Email">{{ lecturer.email }}</td>
              <td data-label="Role">
                <span class="role-pill" :class="lecturer.is_admin ? 'role-admin' : 'role-lecturer'">
                  {{ lecturer.is_admin ? 'Admin' : 'Lecturer' }}
                </span>
              </td>
              <td data-label="Actions">
                <button class="btn-icon" @click="openEditModal(lecturer)" title="Edit" :disabled="lecturer.lecturer_id === currentUserId"><i class="pi pi-pencil"></i></button>
                <button class="btn-icon btn-delete" @click="confirmDelete(lecturer)" title="Delete" :disabled="lecturer.lecturer_id === currentUserId"><i class="pi pi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else class="empty-state">
          <span v-if="searchQuery">No lecturers match your search.</span>
          <span v-else>No lecturers found.</span>
        </div>
    </div>

  </div>

  <Teleport to="body">
    <LecturerFormModal
      v-if="isModalOpen"
      :is-editing="isEditing"
      :lecturer-data="selectedLecturer"
      :all-lecturers="lecturers" :is-loading="isSubmitting"
      @close="closeModal"
      @submit="handleSubmit"
    />

    <ConfirmationModal
      v-if="isDeleteModalOpen"
      title="Confirm Deletion"
      :message="`Are you sure you want to permanently delete ${lecturerToDelete?.name}? This action cannot be undone.`"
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
import { useAuthStore } from '@/stores/auth';
import LecturerFormModal from '@/components/admin/LecturerFormModal.vue';
import ConfirmationModal from '@/components/common/ConfirmationModal.vue';
import SearchInput from '@/components/common/SearchInput.vue';

const adminStore = useAdministratorStore();
const toast = useToast();

const authStore = useAuthStore();
const currentUserId = computed(() => authStore.user?.lecturer_id);

const lecturers = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);
const error = ref(null);

// Modal state
const isModalOpen = ref(false);
const isEditing = ref(false);
const selectedLecturer = ref(null);

const isDeleteModalOpen = ref(false);
const lecturerToDelete = ref(null);


const searchQuery = ref('');

const filteredLecturers = computed(() => {
  if (!searchQuery.value) {
    return lecturers.value; // Return all if search is empty
  }

  const searchTerm = searchQuery.value.toLowerCase().trim();

  return lecturers.value.filter(lecturer => {
    const nameMatch = lecturer.name?.toLowerCase().includes(searchTerm);
    const emailMatch = lecturer.email?.toLowerCase().includes(searchTerm);
    const idMatch = lecturer.lecturer_id?.toString().toLowerCase().includes(searchTerm);

    const role = lecturer.is_admin ? 'admin' : 'lecturer';
    const roleMatch = role.includes(searchTerm);

    return nameMatch || emailMatch || idMatch || roleMatch;
  });
});


const fetchLecturers = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    // This assumes your store has a method that directly returns the data from the API
    lecturers.value = await adminStore.fetchLecturers();
  } catch (err) {
    error.value = 'Failed to load lecturers.';
    toast.error(error.value);
  } finally {
    isLoading.value = false;
  }
};

onMounted(fetchLecturers);

const openAddModal = () => {
  isEditing.value = false;
  selectedLecturer.value = null;
  isModalOpen.value = true;
};

const openEditModal = (lecturer) => {
  isEditing.value = true;
  selectedLecturer.value = { ...lecturer };
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const handleSubmit = async (formData) => {
  isSubmitting.value = true;
  try {
    if (isEditing.value) {
      await adminStore.updateLecturer(selectedLecturer.value.lecturer_id, formData);
      toast.success('Lecturer updated successfully!');
    } else {
      await adminStore.createLecturer(formData);
      toast.success('Lecturer created successfully!');
    }
    await fetchLecturers(); // Refresh the list
    closeModal();
  } catch (err) {
    toast.error(err.message || 'An error occurred.');
  } finally {
    isSubmitting.value = false;
  }
};

const confirmDelete = (lecturer) => {
  lecturerToDelete.value = lecturer;
  isDeleteModalOpen.value = true;
};

const handleDelete = async () => {
  try {
    await adminStore.deleteLecturer(lecturerToDelete.value.lecturer_id);
    toast.success(`Lecturer ${lecturerToDelete.value.name} deleted successfully!`);
    await fetchLecturers();
  } catch (err) {
    toast.error(err.message || 'Failed to delete lecturer.');
  } finally {
    isDeleteModalOpen.value = false; // Close the modal
  }
};
</script>

<style scoped>
/* Main Page Layout */
.page-container {
  padding: 1.5rem;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}
.page-header h1 {
  font-size: 2rem;
  font-weight: 700;
  margin: 0;
}
.btn-add-new {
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
}

/* Content Card for Table */
.content-card {
  background: white;
  border-radius: 8px;
  padding: 2rem;
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
}

/* Table Styling */
.lecturers-table {
  width: 100%;
  border-collapse: collapse;
}
.lecturers-table th, .lecturers-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}
.lecturers-table th {
  font-weight: 600;
  color: #6b7280;
  font-size: 0.75rem;
  text-transform: uppercase;
}
.lecturers-table td {
  color: #111827;
}

/* Role Pills */
.role-pill {
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-weight: 500;
  font-size: 0.875rem;
}
.role-admin { background-color: #fee2e2; color: #b91c1c; }
.role-lecturer { background-color: #dbeafe; color: #1e40af; }

/* Action Buttons */
.btn-icon {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 50%;
  margin-right: 0.5rem;
  color: #6b7280;
}
.btn-icon:hover { background-color: #f3f4f6; }
.btn-delete:hover { color: #ef4444; }

.btn-icon:disabled {
  opacity: 0.5; /* Makes it look greyed out */
  cursor: not-allowed;
}

/* Also a good idea to prevent the hover effect on a disabled button */
.btn-icon:disabled:hover {
  background-color: transparent;
  color: #6b7280;
}

/* States */
.loading-state, .empty-state, .error-state {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.table-container {
  overflow-x: auto; /* This enables horizontal scrolling */
  width: 100%;
}

@media (max-width: 767px) {
  .lecturers-table thead {
  /* Hide the table headers on mobile */
  display: none;
}
.lecturers-table tr {
  /* Each row becomes a card */
  display: block;
  margin-bottom: 1rem;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  padding: 1rem;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.05);
}
.lecturers-table td {
  /* Cells stack vertically */
  display: block;
  text-align: right; /* Align content to the right */
  padding: 0.5rem 0;
  border-bottom: none; /* Remove the default bottom border */
  position: relative;
  padding-left: 50%; /* Create space for the label */
}
.lecturers-table td:last-child {
  /* No bottom border for the last cell in a card */
  border-bottom: none;
}
.lecturers-table td::before {
  /* Add the data-label as a pseudo-element */
  content: attr(data-label);
  position: absolute;
  left: 0;
  width: 45%;
  padding-right: 10px;
  white-space: nowrap;
  text-align: left;
  font-weight: 600;
  color: #6b7280;
}
.lecturers-table td:nth-of-type(4) span {
  /* Align the role pill nicely */
  float: right;
}
}
</style>
