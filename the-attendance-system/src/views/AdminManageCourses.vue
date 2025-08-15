<template>
  <div class="page-container">
    <header class="page-header">
      <h1>Manage Courses</h1>
      <button class="btn-add-new" @click="openAddModal">
        <i class="pi pi-plus"></i>
        Add New Course
      </button>
    </header>

    <SearchInput
      v-model="searchQuery"
      placeholder="Search by course code or name..."
    />

    <div class="content-card">
      <div v-if="isLoading" class="loading-state">Loading...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>

      <div v-else-if="filteredCourses.length > 0">
        <table class="data-table">
          <thead>
            <tr>
              <th>Course Code</th>
              <th>Course Name</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="course in filteredCourses" :key="course.course_code">
              <td data-label="Code">{{ course.course_code }}</td>
              <td data-label="Name">{{ course.course_name }}</td>
              <td data-label="Actions">
                <button class="btn-icon" @click="openEditModal(course)" title="Edit"><i class="pi pi-pencil"></i></button>
                <button class="btn-icon btn-delete" @click="confirmDelete(course)" title="Delete"><i class="pi pi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <span v-if="searchQuery">No courses match your search.</span>
        <span v-else>No courses found.</span>
      </div>
    </div>
  </div>

  <Teleport to="body">
    <CourseFormModal
      v-if="isFormModalOpen"
      :is-editing="isEditing"
      :course-data="selectedCourse"
      :all-courses="courses"
      :is-loading="isSubmitting"
      @close="closeFormModal"
      @submit="handleSubmit"
    />
    <ConfirmationModal
      v-if="isDeleteModalOpen"
      title="Confirm Deletion"
      :message="`Are you sure you want to permanently delete ${selectedCourse?.course_code}? Deleting a course will also delete all its sections.`"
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
import CourseFormModal from '@/components/admin/CourseFormModal.vue';
import ConfirmationModal from '@/components/common/ConfirmationModal.vue';
import SearchInput from '@/components/common/SearchInput.vue';

const adminStore = useAdministratorStore();
const toast = useToast();

const courses = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);
const error = ref(null);

// Modal states
const isFormModalOpen = ref(false);
const isDeleteModalOpen = ref(false);
const isEditing = ref(false);
const selectedCourse = ref(null);


const searchQuery = ref('');

const filteredCourses = computed(() => {
  if (!searchQuery.value) {
    return courses.value; // Return all if search is empty
  }
  const searchTerm = searchQuery.value.toLowerCase().trim();
  return courses.value.filter(course => {
    const nameMatch = course.course_name?.toLowerCase().includes(searchTerm);
    const codeMatch = course.course_code?.toLowerCase().includes(searchTerm);
    return nameMatch || codeMatch;
  });
});

const fetchCourses = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    courses.value = await adminStore.fetchCourses();
  } catch (err) {
    error.value = 'Failed to load courses.';
    toast.error(error.value);
  } finally {
    isLoading.value = false;
  }
};

onMounted(fetchCourses);

const openAddModal = () => {
  isEditing.value = false;
  selectedCourse.value = null;
  isFormModalOpen.value = true;
};

const openEditModal = (course) => {
  isEditing.value = true;
  selectedCourse.value = { ...course };
  isFormModalOpen.value = true;
};

const closeFormModal = () => {
  isFormModalOpen.value = false;
};

const handleSubmit = async (formData) => {
  isSubmitting.value = true;
  try {
    if (isEditing.value) {
      await adminStore.updateCourse(selectedCourse.value.course_code, formData);
      toast.success('Course updated successfully!');
    } else {
      await adminStore.createCourse(formData);
      toast.success('Course created successfully!');
    }
    await fetchCourses();
    closeFormModal();
  } catch (err) {
    toast.error(err.message || 'An error occurred.');
  } finally {
    isSubmitting.value = false;
  }
};

const confirmDelete = (course) => {
  selectedCourse.value = course;
  isDeleteModalOpen.value = true;
};

const handleDelete = async () => {
  try {
    await adminStore.deleteCourse(selectedCourse.value.course_code);
    toast.success('Course deleted successfully!');
    await fetchCourses();
  } catch (err) {
    toast.error(err.message || 'Failed to delete course.');
  } finally {
    isDeleteModalOpen.value = false;
  }
};
</script>

<style scoped>
/* NOTE: These styles are identical to the other management pages */
.page-container{padding:1.5rem}.page-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem}.page-header h1{font-size:2rem;font-weight:700;margin:0}.btn-add-new{background-color:#3b82f6;color:white;padding:0.75rem 1.5rem;border:none;border-radius:6px;cursor:pointer;font-weight:600;display:flex;align-items:center;gap:0.5rem}.content-card{background:white;border-radius:8px;padding:2rem;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1),0 2px 4px -2px rgba(0,0,0,0.1)}.data-table{width:100%;border-collapse:collapse}.data-table th,.data-table td{padding:1rem;text-align:left;border-bottom:1px solid #e5e7eb}.data-table th{font-weight:600;color:#6b7280;font-size:0.75rem;text-transform:uppercase}.data-table td{color:#111827}.btn-icon{background:none;border:none;cursor:pointer;padding:0.5rem;border-radius:50%;margin-right:0.5rem;color:#6b7280}.btn-icon:hover{background-color:#f3f4f6}.btn-delete:hover{color:#ef4444}.loading-state,.empty-state,.error-state{text-align:center;padding:3rem;color:#6b7280}
@media (max-width: 767px) {
  .data-table thead { display: none; }
  .data-table tr { display: block; margin-bottom: 1rem; border-radius: 8px; border: 1px solid #e5e7eb; padding: 1rem; box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.05); }
  .data-table td { display: block; text-align: right; padding: 0.5rem 0; border-bottom: none; position: relative; padding-left: 50%; }
  .data-table td:last-child { border-bottom: none; }
  .data-table td::before { content: attr(data-label); position: absolute; left: 0; width: 45%; padding-right: 10px; white-space: nowrap; text-align: left; font-weight: 600; color: #6b7280; }
}
</style>
