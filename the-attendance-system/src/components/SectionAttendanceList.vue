<script setup>
defineProps({
  sectionName: {
    type: String,
    required: true
  },
  attendees: {
    type: Array,
    required: true
  }
});
</script>

<template>
  <div class="section-column">
    <h4>{{ sectionName }}</h4>
    <ul>
      <li v-for="attendee in attendees" :key="attendee.student_id" :title="`${attendee.student_name} (${attendee.student_id})`">
        <span class="student-info">{{ attendee.student_name }} ({{ attendee.student_id }})</span>
        <span class="timestamp">{{ new Date(attendee.attended_at).toLocaleTimeString() }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.section-column {
  flex: 1; /* Allows columns to share space equally */
  min-width: 0; /* Important for flexbox to allow shrinking */
  padding: 0 10px;
  border-left: 1px solid #eee;
}
.section-column:first-child {
  border-left: none;
  padding-left: 0;
}
.section-column:last-child {
  padding-right: 0;
}
h4 {
  margin: 0 0 10px 0;
  color: #333;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
ul {
  list-style-type: none;
  padding: 0;
  margin: 0;
}
li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  border-radius: 4px;
  background-color: #f0f8ff;
  margin-bottom: 5px;
  animation: fadeIn 0.5s ease;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}
.student-info {
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis; /* This truncates long names */
}
.timestamp {
  font-size: 0.9em;
  color: #555;
  padding-left: 10px; /* Add space between name and time */
}
</style>
