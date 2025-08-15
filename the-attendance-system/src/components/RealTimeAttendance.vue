<script setup>
import { ref, onMounted, onUnmounted, toRefs, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useLecturerStore } from '@/stores/lecturer';
import { useAuthStore } from '@/stores/auth';
import SectionAttendanceList from './SectionAttendanceList.vue'; // Import the new component

const props = defineProps({
  sessionId: {
    type: String,
    required: true,
  },
});

const { sessionId } = toRefs(props);
const lecturerStore = useLecturerStore();
const authStore = useAuthStore();
const { realTimeAttendees } = storeToRefs(lecturerStore);
const socket = lecturerStore.socket;

const attendees = ref([]); // Local state for the attendee list
const isLoading = ref(true);


const handleAttendanceUpdate = (newAttendee) => {
  // Add new attendee to the local list if they're not already there
  if (!attendees.value.some(a => a.student_id === newAttendee.student_id)) {
    // Add to the top of the list for immediate visibility
    attendees.value.unshift(newAttendee);
  }
};

onMounted(async () => {
  try {
    const response = await authStore.authAxios.get(`/attendance/session/${sessionId.value}`);
    attendees.value = response.data;


    // socket.emit('join_session_room', sessionId.value);
    socket.on('attendance_update', handleAttendanceUpdate);

  } catch (error) {
    console.error("Failed to load or listen for attendance:", error);
  } finally {
    isLoading.value = false;
  }
});

onUnmounted(() => {
  if (socket) {
    socket.off('attendance_update', handleAttendanceUpdate);
  }
  // socket.emit('leave_session_room', sessionId.value);
});


// This computed property automatically groups attendees by section name
const groupedAttendees = computed(() => {
  return attendees.value.reduce((groups, attendee) => {
    const sectionName = attendee.section_name || 'Unknown Section';
    if (!groups[sectionName]) {
      groups[sectionName] = [];
    }
    groups[sectionName].push(attendee); // Use .push() to maintain original order
    return groups;
  }, {});
});
</script>

<template>
  <div class="real-time-container">

    <div v-if="isLoading" class="empty-state">
      <h4>Live Attendance</h4>
      <p>Loading...</p>
    </div>

    <div v-if="attendees.length === 0" class="empty-state">
      <h4>Live Attendance</h4>
      <p>Waiting for students to check in...</p>
    </div>

    <div v-else class="attendance-columns">
      <SectionAttendanceList
        v-for="(group, sectionName) in groupedAttendees"
        :key="sectionName"
        :section-name="sectionName"
        :attendees="group"
      />
    </div>
  </div>
</template>

<style scoped>
.real-time-container {
  margin-top: 20px;
  border-top: 1px solid #eee;
  padding-top: 15px;
  max-height: 300px; /* Increased height a bit */
  overflow-y: auto;
}
.empty-state {
  text-align: center;
  color: #888;
  padding: 20px;
}
.empty-state h4 {
  margin: 0 0 10px 0;
  color: #333;
}
.attendance-columns {
  display: flex; /* This creates the side-by-side column layout */
  flex-direction: row;
  gap: 10px; /* Adds a small gap between columns */
}
</style>
