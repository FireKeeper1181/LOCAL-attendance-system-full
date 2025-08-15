<template>
  <div class="enrolled-course-card">
    <h3>{{ courseSection.course_name }} ({{ courseSection.course_code }})</h3>
    <p class="section-detail">Section: <strong>{{ courseSection.section_name }}</strong></p>
    <p class="lecturer-detail">Lecturer: {{ courseSection.lecturer_name }}</p>
    </div>
</template>

<script setup>
import { defineProps } from 'vue';

const props = defineProps({
  courseSection: {
    type: Object,
    required: true,
    validator: (value) => {
      // Ensure the expected properties are present
      return (
        value.course_code &&
        value.course_name &&
        value.section_name &&
        value.lecturer_name &&
        value.section_id // section_id is important for unique keys in v-for
      );
    },
  },
});
</script>

<style scoped>
.enrolled-course-card {
  background-color: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
}

.enrolled-course-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
}

h3 {
  color: #34495e; /* Darker blue-grey for headings */
  margin-top: 0;
  margin-bottom: 12px;
  font-size: 1.4em;
  border-bottom: 2px solid #42b983; /* Green underline for headings */
  padding-bottom: 5px;
}

p {
  margin-bottom: 8px;
  color: #555;
  line-height: 1.6;
}

.section-detail strong {
  color: #2c3e50; /* Even darker for emphasis */
}

.lecturer-detail {
  font-style: italic;
  color: #666;
}
</style>
