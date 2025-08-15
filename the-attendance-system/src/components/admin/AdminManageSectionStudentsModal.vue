<template>
  <div class="modal-overlay" @click.self="close">
    <div class="modal-container large">
      <div class="modal-header">
        <h2>Manage Students in {{ section?.section_name }}</h2>
        <button class="close-btn" @click="close">&times;</button>
      </div>
      <div class="modal-body">
        <div v-if="isLoading" class="loading-state">Loading students...</div>

        <div v-else class="transfer-list-container">
          <div class="student-list-box">
            <h3>Available Students ({{ availableStudents.length }})</h3>
            <input type="text" v-model="filterAvailable" placeholder="Search..." class="search-input" />
            <div class="student-list">
              <div
                v-for="student in filteredAvailable"
                :key="student.student_id"
                @click="toggleSelection(student, 'available')"
                :class="{
                  'selected': selectedAvailable.has(student.student_id),
                  'locked': isStudentLocked(student)
                }"
                class="student-item"
               >
                {{ student.name || student.student_name }} ({{ student.student_id }})
                <em v-if="isStudentLocked(student)" class="lock-reason">
                  (Enrolled in {{ studentsInCourseMap.get(student.student_id).section_name }})
                </em>
              </div>
            </div>
          </div>

          <div class="actions">
            <button @click="enrollSelected" :disabled="selectedAvailable.size === 0">&gt;</button>
            <button @click="unenrollSelected" :disabled="selectedEnrolled.size === 0">&lt;</button>
          </div>

          <div class="student-list-box">
            <h3>Enrolled Students ({{ enrolledStudents.length }})</h3>
            <input type="text" v-model="filterEnrolled" placeholder="Search..." class="search-input" />
            <div class="student-list">
              <div
                v-for="student in filteredEnrolled"
                :key="student.student_id"
                @click="toggleSelection(student, 'enrolled')"
                :class="{ 'selected': selectedEnrolled.has(student.student_id) }"
                class="student-item"
              >
                {{ student.name || student.student_name }} ({{ student.student_id }})
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" @click="close">Cancel</button>
        <button type="button" class="btn-primary" @click="saveChanges" :disabled="!hasChanges || isSaving">
          {{ isSaving ? 'Saving...' : 'Save Changes' }}
        </button>
      </div>
      <ConfirmationModal
        v-if="isConfirmCloseModalOpen"
        title="Discard Changes?"
        message="You have unsaved changes. Are you sure you want to close?"
        confirmButtonText="Yes, Discard"
        @close="isConfirmCloseModalOpen = false"
        @confirm="handleConfirmClose"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAdministratorStore } from '@/stores/admin';
import { useToast } from 'vue-toastification';
import ConfirmationModal from '@/components/common/ConfirmationModal.vue';

const props = defineProps({
  section: { type: Object, required: true },
});
const emit = defineEmits(['close', 'saved']);

const adminStore = useAdministratorStore();
const toast = useToast();

const isLoading = ref(true);
const isSaving = ref(false);

const allStudents = ref([]);
const initialEnrolledIds = ref(new Set());
const enrolledStudents = ref([]);
const studentsInCourse = ref([]);

const selectedAvailable = ref(new Set());
const selectedEnrolled = ref(new Set());

const filterAvailable = ref('');
const filterEnrolled = ref('');

const isConfirmCloseModalOpen = ref(false);

const studentsInCourseMap = computed(() => {
  const map = new Map();
  for (const student of studentsInCourse.value) {
    // Map any student who is not in the section we are currently managing.
    if (student.enrolled_section_id !== props.section.section_id) {
       map.set(student.student_id, {
         section_name: student.enrolled_section_name
       });
    }
  }
  return map;
});

onMounted(async () => {
  console.log("1. Modal has mounted for section:", props.section);
  try {
    console.log("2. Starting to fetch all students and enrolled students...");

    const [all, enrolled, inCourse] = await Promise.all([
      adminStore.fetchStudents(),
      adminStore.fetchStudentsInSection(props.section.section_id),
      adminStore.fetchEnrolledStudentsForCourse(props.section.course_code)
    ]);

    console.log("3. Data fetched successfully!");
    console.log("   - All Students:", all);
    console.log("   - Enrolled Students:", enrolled);

    allStudents.value = all;
    enrolledStudents.value = enrolled;
    studentsInCourse.value = inCourse;
    initialEnrolledIds.value = new Set(enrolled.map(s => s.student_id));

    console.log("4. Component state has been updated.");
  } catch (e) {
    console.error("ERROR: An error occurred in the onMounted hook:", e);
    toast.error('Failed to load student data.');
  } finally {
    console.log("5. Finally block reached. Setting isLoading to false.");
    isLoading.value = false;
  }
});

const availableStudents = computed(() => {
  const enrolledIds = new Set(enrolledStudents.value.map(s => s.student_id));
  return allStudents.value.filter(s => !enrolledIds.has(s.student_id) && !studentsInCourseMap.value.has(s.student_id));
});

const lockedStudents = computed(() => {
    return allStudents.value.filter(s => studentsInCourseMap.value.has(s.student_id));
});

const filteredAvailable = computed(() => {
  const combinedList = [...availableStudents.value, ...lockedStudents.value];
  combinedList.sort((a, b) => (a.name || a.student_name).localeCompare(b.name || b.student_name));

  if (!filterAvailable.value) {
    return combinedList;
  }

  return combinedList.filter(s =>
    (s.name || s.student_name)?.toLowerCase().includes(filterAvailable.value.toLowerCase())
  );
});

const filteredEnrolled = computed(() => enrolledStudents.value.filter(s => (s.name || s.student_name)?.toLowerCase().includes(filterEnrolled.value.toLowerCase())));

const hasChanges = computed(() => {
  const currentIds = new Set(enrolledStudents.value.map(s => s.student_id));
  if (currentIds.size !== initialEnrolledIds.value.size) return true;
  for (const id of currentIds) {
    if (!initialEnrolledIds.value.has(id)) return true;
  }
  return false;
});

const isStudentLocked = (student) => {
    return studentsInCourseMap.value.has(student.student_id);
};

const toggleSelection = (student, listType) => {

  if (isStudentLocked(student)) return;

  const selectionSet = listType === 'available' ? selectedAvailable.value : selectedEnrolled.value;
  if (selectionSet.has(student.student_id)) {
    selectionSet.delete(student.student_id);
  } else {
    selectionSet.add(student.student_id);
  }
};

const enrollSelected = () => {
  const toMove = availableStudents.value.filter(s => selectedAvailable.value.has(s.student_id));
  enrolledStudents.value.push(...toMove);
  selectedAvailable.value.clear();
};

const unenrollSelected = () => {
  enrolledStudents.value = enrolledStudents.value.filter(s => !selectedEnrolled.value.has(s.student_id));
  selectedEnrolled.value.clear();
};

const saveChanges = async () => {
  isSaving.value = true;
  try {
    const currentIds = new Set(enrolledStudents.value.map(s => s.student_id));
    const toAdd = [...currentIds].filter(id => !initialEnrolledIds.value.has(id));
    const toRemove = [...initialEnrolledIds.value].filter(id => !currentIds.has(id));

    const promises = [];
    if (toAdd.length) {
      promises.push(adminStore.batchAddStudentsToSection(props.section.section_id, toAdd));
    }
    if (toRemove.length) {
      promises.push(adminStore.batchRemoveStudentsFromSection(props.section.section_id, toRemove));
    }

    await Promise.all(promises);
    toast.success('Enrollments updated successfully!');
    emit('saved');
    emit('close'); // Emit close directly - no confirmation needed on save
  } catch (e) {
    toast.error(e.message || 'Failed to save changes.');
  } finally {
    isSaving.value = false;
  }
};

const close = () => {
  if (hasChanges.value) {
    isConfirmCloseModalOpen.value = true; // Open our custom modal
  } else {
    emit('close'); // Close directly if no changes
  }
};

const handleConfirmClose = () => {
  isConfirmCloseModalOpen.value = false; // Close the confirmation modal
  emit('close'); // Close the main modal, discarding changes
};
</script>

<style scoped>
.modal-container {
  background: white;
  border-radius: 8px;
  width: 90%;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  max-height: 90vh;
}
.modal-container.large { max-width: 800px; }
.modal-body { padding: 1.5rem; overflow-y: auto;}
.transfer-list-container { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.student-list-box { width: 45%; border: 1px solid #e5e7eb; border-radius: 8px; padding: 1rem; }
.student-list-box h3 { margin: 0 0 1rem 0; font-size: 1rem; }
.search-input { width: 100%; padding: 0.5rem; margin-bottom: 1rem; border: 1px solid #d1d5db; border-radius: 6px; }
.student-list { height: 300px; overflow-y: auto; border-top: 1px solid #e5e7eb; }
.student-item { padding: 0.5rem; cursor: pointer; border-bottom: 1px solid #f3f4f6; }
.student-item:hover { background-color: #f9fafb; }
.student-item.selected { background-color: #dbeafe; font-weight: 600; }
.student-item.locked {
  background-color: #f3f4f6; /* Light grey background */
  color: #9ca3af; /* Muted text color */
  cursor: not-allowed;
  font-style: italic;
}

.student-item.locked:hover {
  background-color: #f3f4f6; /* Prevent hover effect */
}

/* Ensure a locked item cannot also have the selected style */
.student-item.locked.selected {
    background-color: #f3f4f6;
    font-weight: normal; /* Override the bold from 'selected' */
}

.lock-reason {
  display: block;
  font-size: 0.8rem;
  color: #6b7280; /* A slightly darker grey for readability */
  margin-left: 10px;
}
.actions { display: flex; flex-direction: column; gap: 0.5rem; }
.actions button { padding: 0.5rem; }
/* Using modal styles from other components */
.modal-overlay{position:fixed;top:0;left:0;width:100%;height:100%;background-color:rgba(0,0,0,0.6);display:flex;justify-content:center;align-items:center;z-index:1000}.modal-header{padding:1.5rem;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:center}.modal-header h2{margin:0;font-size:1.25rem}.close-btn{background:none;border:none;font-size:2rem;cursor:pointer;color:#9ca3af}.modal-footer{padding:1.5rem;border-top:1px solid #e5e7eb;display:flex;justify-content:flex-end;gap:1rem}.btn-primary{background-color:#3b82f6;color:white}.btn-primary:disabled{background-color:#9ca3af;cursor:not-allowed}.btn-secondary{background-color:#e5e7eb;color:#1f2937}button{border:none;border-radius:6px;cursor:pointer;font-weight:600}
</style>
