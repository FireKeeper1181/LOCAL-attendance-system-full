<template>
  <div class="page-container">
    <header class="page-header">
      <h1>Manage Sections</h1>
      <button class="btn-add-new" @click="openFormModal()">
        <i class="pi pi-plus"></i>
        Add New Section
      </button>
    </header>

    <SearchInput
      v-model="searchQuery"
      placeholder="Search by section, course, or lecturer..."
    />

    <div class="content-card">
      <div v-if="isLoading" class="loading-state">Loading...</div>
      <div v-else-if="error" class="error-state">{{ error }}</div>

      <div v-else-if="filteredSections.length > 0">
        <table class="data-table">
          <thead>
            <tr>
              <th>Section</th>
              <th>Course</th>
              <th>Lecturer</th>
              <th>Students</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="section in filteredSections" :key="section.section_id">
              <td data-label="Section">{{ section.section_name }}</td>
              <td data-label="Course">{{ section.course_name }} ({{ section.course_code }})</td>
              <td data-label="Lecturer">{{ section.lecturer_name }}</td>
              <td data-label="Students">
                <button class="btn-link" @click="openStudentModal(section)">View / Manage</button>
              </td>
              <td data-label="Actions">
                <button class="btn-icon" @click="openFormModal(section)" title="Edit"><i class="pi pi-pencil"></i></button>
                <button class="btn-icon btn-delete" @click="confirmDelete(section)" title="Delete"><i class="pi pi-trash"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <span v-if="searchQuery">No sections match your search.</span>
        <span v-else>No sections found.</span>
      </div>
    </div>
  </div>

  <Teleport to="body">
    <SectionFormModal
      v-if="isFormModalOpen"
      :is-editing="isEditing"
      :section-data="selectedSection"
      :all-courses="courses"
      :all-lecturers="lecturers"
      :is-loading="isSubmitting"
      @close="closeFormModal"
      @submit="handleSubmit"
    />
    <ConfirmationModal
      v-if="isDeleteModalOpen"
      title="Confirm Deletion"
      :message="`Are you sure you want to delete ${selectedSection?.section_name}? This will unenroll all students.`"
      confirmButtonText="Yes, Delete"
      @close="isDeleteModalOpen = false"
      @confirm="handleDelete"
    />
    <ManageSectionStudentsModal
      v-if="isStudentModalOpen"
      :section="selectedSection"
      @close="isStudentModalOpen = false"
      @saved="() => fetchSections"
    />
  </Teleport>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue';
import { useToast } from 'vue-toastification';
import { useAdministratorStore } from '@/stores/admin';
import SectionFormModal from '@/components/admin/SectionFormModal.vue';
import ConfirmationModal from '@/components/common/ConfirmationModal.vue';
import ManageSectionStudentsModal from '@/components/admin/AdminManageSectionStudentsModal.vue';
import SearchInput from '@/components/common/SearchInput.vue';

const adminStore = useAdministratorStore();
const toast = useToast();

const sections = ref([]);
const courses = ref([]);
const lecturers = ref([]);

const isLoading = ref(false);
const isSubmitting = ref(false);
const error = ref(null);

const isFormModalOpen = ref(false);
const isDeleteModalOpen = ref(false);
const isStudentModalOpen = ref(false);
const isEditing = ref(false);
const selectedSection = ref(null);

const searchQuery = ref('');

const filteredSections = computed(() => {
  if (!searchQuery.value) {
    return sections.value;
  }
  const searchTerm = searchQuery.value.toLowerCase().trim();
  return sections.value.filter(section => {
    const sectionNameMatch = section.section_name?.toLowerCase().includes(searchTerm);
    const courseNameMatch = section.course_name?.toLowerCase().includes(searchTerm);
    const courseCodeMatch = section.course_code?.toLowerCase().includes(searchTerm);
    const lecturerNameMatch = section.lecturer_name?.toLowerCase().includes(searchTerm);

    return sectionNameMatch || courseNameMatch || courseCodeMatch || lecturerNameMatch;
  });
});

const fetchData = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    const [sectionsData, coursesData, lecturersData] = await Promise.all([
      adminStore.fetchSections(),
      adminStore.fetchCourses(),
      adminStore.fetchLecturers(),
    ]);
    sections.value = sectionsData;
    courses.value = coursesData;
    lecturers.value = lecturersData;
  } catch (err) {
    error.value = 'Failed to load page data.';
    toast.error(error.value);
  } finally {
    isLoading.value = false;
  }
};

onMounted(fetchData);

const openFormModal = (section = null) => {
  if (section) {
    isEditing.value = true;
    selectedSection.value = { ...section };
  } else {
    isEditing.value = false;
    selectedSection.value = null;
  }
  isFormModalOpen.value = true;
};

const closeFormModal = () => isFormModalOpen.value = false;

const handleSubmit = async (formData) => {
  isSubmitting.value = true;
  try {
    if (isEditing.value) {
      await adminStore.updateSection(selectedSection.value.section_id, formData);
      toast.success('Section updated successfully!');
    } else {
      await adminStore.createSection(formData);
      toast.success('Section created successfully!');
    }
    await fetchData();
    closeFormModal();
  } catch (err) {
    toast.error(err.message || 'An error occurred.');
  } finally {
    isSubmitting.value = false;
  }
};

const confirmDelete = (section) => {
  selectedSection.value = section;
  isDeleteModalOpen.value = true;
};

const handleDelete = async () => {
  try {
    await adminStore.deleteSection(selectedSection.value.section_id);
    toast.success('Section deleted successfully!');
    await fetchData();
  } catch (err) {
    toast.error(err.message || 'Failed to delete section.');
  } finally {
    isDeleteModalOpen.value = false;
  }
};

const openStudentModal = (section) => {
  selectedSection.value = section;
  isStudentModalOpen.value = true;
};
</script>

<style scoped>
/* NOTE: Using the same proven styles from the other management pages */
.page-container{padding:1.5rem}.page-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem}.page-header h1{font-size:2rem;font-weight:700;margin:0}.btn-add-new{background-color:#3b82f6;color:white;padding:0.75rem 1.5rem;border:none;border-radius:6px;cursor:pointer;font-weight:600;display:flex;align-items:center;gap:0.5rem}.content-card{background:white;border-radius:8px;padding:2rem;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1),0 2px 4px -2px rgba(0,0,0,0.1)}.data-table{width:100%;border-collapse:collapse}.data-table th,.data-table td{padding:1rem;text-align:left;border-bottom:1px solid #e5e7eb}.data-table th{font-weight:600;color:#6b7280;font-size:0.75rem;text-transform:uppercase}.data-table td{color:#111827}.btn-icon{background:none;border:none;cursor:pointer;padding:0.5rem;border-radius:50%;margin-right:0.5rem;color:#6b7280}.btn-icon:hover{background-color:#f3f4f6}.btn-delete:hover{color:#ef4444}.loading-state,.empty-state,.error-state{text-align:center;padding:3rem;color:#6b7280}
.btn-link { background: none; border: none; color: #3b82f6; text-decoration: underline; cursor: pointer; padding: 0; }
@media (max-width: 767px) {
  .data-table thead { display: none; }
  .data-table tr { display: block; margin-bottom: 1rem; border-radius: 8px; border: 1px solid #e5e7eb; padding: 1rem; box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.05); }
  .data-table td { display: block; text-align: right; padding: 0.5rem 0; border-bottom: none; position: relative; padding-left: 50%; }
  .data-table td:last-child { border-bottom: none; }
  .data-table td::before { content: attr(data-label); position: absolute; left: 0; width: 45%; padding-right: 10px; white-space: nowrap; text-align: left; font-weight: 600; color: #6b7280; }
  .btn-link { padding: 0.5rem 0; }
}
</style>
