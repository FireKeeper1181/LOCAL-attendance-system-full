<script setup>
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useStudentStore } from '@/stores/student';
import { useAuthStore } from '@/stores/auth';
import EnrolledCourseCard from '@/components/EnrolledCourseCard.vue'; // Correct path

const studentStore = useStudentStore();
const authStore = useAuthStore();
const { enrolledCourses: studentEnrolledCourses, isLoading, error } = storeToRefs(studentStore);

const fetchEnrolledCourses = async () => {
  if (authStore.user?.student_id) {
    try {
      await studentStore.fetchEnrolledCourses();
    } catch (err) {
      console.error("Failed to fetch enrolled courses in component:", err);
    }
  } else {
    console.warn("Student ID not available. Cannot fetch enrolled courses.");
  }
};

onMounted(() => {
  fetchEnrolledCourses();
});
</script>

<template>
  <div class="student-courses-view">
    <h1>My Enrolled Courses</h1>

    <div v-if="isLoading" class="loading-indicator">Loading enrolled courses...</div>
    <div v-else-if="error" class="error-message">Error: {{ error }}</div>
    <div v-else>
      <div v-if="studentEnrolledCourses && studentEnrolledCourses.length" class="courses-grid">
        <EnrolledCourseCard
          v-for="courseSection in studentEnrolledCourses"
          :key="courseSection.section_id"
          :courseSection="courseSection"
        />
      </div>
      <p v-else class="no-courses-message">You are not currently enrolled in any courses.</p>
    </div>
  </div>
</template>

<style scoped>
.student-courses-view {
  padding: 20px;
  max-width: 1200px; /* Increased max-width for better display of cards */
  margin: 0 auto;
}

h1 {
  color: #2c3e50;
  text-align: center;
  margin-bottom: 30px;
}

.loading-indicator {
  color: #007bff;
  text-align: center;
  padding: 20px;
}
.error-message {
  color: red;
  text-align: center;
  padding: 20px;
}

.courses-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); /* Responsive grid for cards */
  gap: 25px; /* Spacing between cards */
  padding: 10px;
}

.no-courses-message {
  text-align: center;
  color: #666;
  font-size: 1.1em;
  padding: 30px;
  background-color: #f0f0f0;
  border-radius: 8px;
  margin-top: 30px;
}
</style>
