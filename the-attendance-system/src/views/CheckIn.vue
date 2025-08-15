<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router'; // Import useRoute
import { storeToRefs } from 'pinia';
import { useStudentStore } from '@/stores/student';

// --- Re-use all the logic from your scanner ---
const studentStore = useStudentStore();
const { enrolledCourses: studentEnrolledCourses } = storeToRefs(studentStore);
const route = useRoute(); // Get access to the current route

const statusMessage = ref('Processing your check-in...');
const error = ref('');

// The Haversine formula function (copy it here)
function getDistanceFromLatLonInMeters(lat1, lon1, lat2, lon2) { /* ... same as before ... */ }

// The getStudentLocation function (copy it here)
function getStudentLocation() { /* ... same as before ... */ }


// This runs automatically when the page loads
onMounted(async () => {
  try {
    // Get the data from the URL's query parameters
    const qrData = route.query;

    if (!qrData.qr_string || !qrData.course_code) {
      throw new Error("Invalid or incomplete check-in link.");
    }

    // --- The rest of this is the EXACT same logic from your old onDetect function ---

    const targetSection = studentEnrolledCourses.value.find(
      (course) => course.course_code === qrData.course_code
    );

    if (!targetSection) {
      throw new Error("Check-in successful, but you are not enrolled in this course.");
    }

    if (qrData.latitude && qrData.longitude) {
      statusMessage.value = 'Verifying your location...';
      const studentPosition = await getStudentLocation();
      const studentCoords = studentPosition.coords;

      const distance = getDistanceFromLatLonInMeters(
        qrData.latitude,
        qrData.longitude,
        studentCoords.latitude,
        studentCoords.longitude
      );

      const ALLOWED_RADIUS_METERS = 50;
      if (distance > ALLOWED_RADIUS_METERS) {
        throw new Error(`You are ~${Math.round(distance)}m away. You must be within ${ALLOWED_RADIUS_METERS}m.`);
      }
    }

    statusMessage.value = 'Location verified. Marking attendance...';
    await studentStore.markAttendance(
      qrData.qr_string,
      targetSection.section_id
    );

    statusMessage.value = '✅ Attendance Recorded Successfully!';

  } catch (err) {
    let message = err.message || 'An unknown error occurred.';
    if (err.code === 1) message = "Location permission denied.";
    if (err.code === 3) message = "Location request timed out.";
    error.value = message;
  }
});
</script>

<template>
  <div class="check-in-container">
    <div v-if="error" class="feedback-message error">
      <h2>Error</h2>
      <p>{{ error }}</p>
      <router-link to="/dashboard">Go to Dashboard</router-link>
    </div>
    <div v-else class="feedback-message success">
      <h2>{{ statusMessage }}</h2>
      <p v-if="statusMessage.includes('✅')">You can now close this page.</p>
    </div>
  </div>
</template>

<style scoped>
/* Add some styles for this page */
.check-in-container { padding: 40px; text-align: center; }
</style>
