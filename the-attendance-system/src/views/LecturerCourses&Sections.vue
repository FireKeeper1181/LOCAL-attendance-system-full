<template>
  <div class="page-container">
    <header class="page-header">
      <h1>My Courses & Sections</h1>
      <button class="btn-add-new" @click="openAddModal">
        <i class="pi pi-plus"></i>
        Create New Section
      </button>
    </header>

    <SearchInput v-model="searchQuery" placeholder="Search by section or course..." />

    <div class="content-card">
      <div v-if="isLoading" class="loading-state">Loading sections...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>
      <div v-else-if="filteredSections.length > 0">
        <table class="data-table">
          <thead>
            <tr>
              <th>Section</th>
              <th>Course</th>
              <th>Enrolled Students</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="section in filteredSections" :key="section.section_id">
              <td data-label="Section">{{ section.section_name }}</td>
              <td data-label="Course">{{ section.course_name }} ({{ section.course_code }})</td>
              <td data-label="Enrolled Students">{{ section.student_count }}</td> <td data-label="Actions">
                <button class="btn-icon" @click="openStudentModal(section)" title="Manage Students"><i class="pi pi-users"></i></button>
                <button class="btn-icon" @click="openEditModal(section)" title="Edit Section"><i class="pi pi-pencil"></i></button>
                <button class="btn-icon btn-delete" @click="confirmDelete(section)" title="Delete Section"><i class="pi pi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-state">
        <span v-if="searchQuery">No sections match your search.</span>
        <span v-else>You have not created or been assigned any sections.</span>
      </div>
    </div>
  </div>

  <Teleport to="body">
    <SectionFormModal
      v-if="isSectionFormModalOpen"
      :is-editing="isEditing"
      :section-data="selectedSection"
      :all-courses="allCoursesForForm"
      :lecturer-id="authStore.user?.lecturer_id"
      :is-loading="isSubmitting"
      @close="closeSectionFormModal"
      @submit="handleSectionSubmit"
    />
    <ManageSectionStudentsModal
      v-if="isStudentModalOpen"
      :section="selectedSection"
      :all-students="allStudentsList"  @close="isStudentModalOpen = false"
      @saved="lecturerStore.updateCourseList"
    />
    <ConfirmationModal
      v-if="isDeleteModalOpen"
      title="Confirm Deletion"
      :message="`Are you sure you want to delete section '${sectionToDelete?.section_name}'? This cannot be undone.`"
      confirmButtonText="Yes, Delete"
      @close="isDeleteModalOpen = false"
      @confirm="handleDelete"
    />
  </Teleport>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useLecturerStore } from '@/stores/lecturer';
import { useAuthStore } from '@/stores/auth';
import { useCourseStore } from '@/stores/course'; // To get a list of all courses for the form
import { useToast } from 'vue-toastification';

// Reusable Components
import SearchInput from '@/components/common/SearchInput.vue';
import ManageSectionStudentsModal from '@/components/lecturer/LecturerManageSectionStudentsModal.vue'; // Reusing admin component
import ConfirmationModal from '@/components/common/ConfirmationModal.vue';
import SectionFormModal from '@/components/lecturer/SectionFormModal.vue';

const lecturerStore = useLecturerStore();
const authStore = useAuthStore();
const courseStore = useCourseStore(); // For dropdowns
const toast = useToast();

const { sections, isLoading, error } = storeToRefs(lecturerStore);

const isSubmitting = ref(false);
const searchQuery = ref('');
const allCoursesForForm = ref([]);

// Modal States
const isSectionFormModalOpen = ref(false);
const isStudentModalOpen = ref(false);
const isDeleteModalOpen = ref(false);
const isEditing = ref(false);
const selectedSection = ref(null);
const sectionToDelete = ref(null);

const allStudentsList = ref([]);

onMounted(async () => {
  // We can run these in parallel to make it faster
  await Promise.all([
    lecturerStore.updateCourseList(),
    courseStore.fetchAllCourses().then(data => { allCoursesForForm.value = data; }),
    lecturerStore.fetchAllStudents().then(data => { allStudentsList.value = data; }) // <-- ADD THIS LINE
  ]);
  // The empty try-catch block is no longer needed.
});

const filteredSections = computed(() => {
  if (!searchQuery.value) return sections.value;
  const term = searchQuery.value.toLowerCase();
  return sections.value.filter(s =>
    s.section_name.toLowerCase().includes(term) ||
    s.course_name.toLowerCase().includes(term) ||
    s.course_code.toLowerCase().includes(term)
  );
});

// --- Modal Handlers ---

const openAddModal = () => {
  isEditing.value = false;
  selectedSection.value = null;
  isSectionFormModalOpen.value = true;
};

const openEditModal = (section) => {
  isEditing.value = true;
  selectedSection.value = { ...section };
  isSectionFormModalOpen.value = true;
};

const openStudentModal = (section) => {
  selectedSection.value = section;
  isStudentModalOpen.value = true;
};

const confirmDelete = (section) => {
  sectionToDelete.value = section;
  isDeleteModalOpen.value = true;
};

const closeSectionFormModal = () => {
  isSectionFormModalOpen.value = false;
};

const handleSectionSubmit = async (formData) => {
  isSubmitting.value = true;
  try {
    if (isEditing.value) {
      await lecturerStore.updateSection(selectedSection.value.section_id, formData);
      toast.success("Section updated successfully!");
    } else {
      await lecturerStore.assignSection(formData); // `assignSection` is your create action
      toast.success("Section created successfully!");
    }
    closeSectionFormModal();
  } catch (err) {
    toast.error(err.message || 'An error occurred.');
  } finally {
    isSubmitting.value = false;
  }
};

const handleDelete = async () => {
  isSubmitting.value = true;
  try {
    await lecturerStore.deleteSection(sectionToDelete.value.section_id);
    toast.success("Section deleted successfully!");
  } catch (err) {
    toast.error(err.message || 'Failed to delete section.');
  } finally {
    isDeleteModalOpen.value = false;
    isSubmitting.value = false;
  }
};
</script>

<style scoped>
/* Using styles from Admin management pages for consistency */
.page-container { padding: 1.5rem; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
.page-header h1 { font-size: 2rem; font-weight: 700; margin: 0; }
.btn-add-new { background-color: #3b82f6; color: white; padding: 0.75rem 1.5rem; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 0.5rem; }
.content-card { background: white; border-radius: 8px; padding: 2rem; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1); }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th, .data-table td { padding: 1rem; text-align: left; border-bottom: 1px solid #e5e7eb; }
.data-table th { font-weight: 600; color: #6b7280; font-size: 0.75rem; text-transform: uppercase; }
.btn-icon { background: none; border: none; cursor: pointer; padding: 0.5rem; border-radius: 50%; margin-right: 0.5rem; color: #6b7280; }
.btn-icon:hover { background-color: #f3f4f6; }
.btn-delete:hover { color: #ef4444; }
.loading-state, .empty-state, .error-state { text-align: center; padding: 3rem; color: #6b7280; }
/* Mobile styles would go here, similar to admin pages */
</style>
