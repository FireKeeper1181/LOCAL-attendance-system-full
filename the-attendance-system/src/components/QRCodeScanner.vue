<script setup>
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useStudentStore } from '@/stores/student';
import { QrcodeStream } from 'vue-qrcode-reader';
import { useRouter } from 'vue-router';
import { useAttendanceProcessor } from '@/composables/useAttendanceProcessor';

const studentStore = useStudentStore();
const router = useRouter();

const { isLoading, enrolledCourses: studentEnrolledCourses } = storeToRefs(studentStore);
const { statusMessage, error, processCheckIn } = useAttendanceProcessor();

const cameraActive = ref(false);


/**
 * Calculates the distance between two GPS coordinates in meters using the Haversine formula.
 */
function getDistanceFromLatLonInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Radius of the Earth in meters
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in meters
  return distance;
}


/**
 * Gets the student's current location using the native browser API.
 */
function getStudentLocation() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true, // High accuracy is needed for a precise check
      timeout: 10000, // 10 second timeout
    });
  });
}


/**
 * REFACTORED: Called when a QR code is detected.
 * Now automatically finds the section ID.
 */
// const onDetect = async (detectedCodes) => {
//   cameraActive.value = false;
//   scanResult.value = `Processing...`;
//   error.value = '';

//   try {
//     const qrData = JSON.parse(detectedCodes[0].rawValue);
//     const targetSection = studentEnrolledCourses.value.find(
//       (course) => course.course_code === qrData.course_code
//     );

//     if (!targetSection) {
//       throw new Error("Scan successful, but you are not enrolled in this course.");
//     }

//     if (qrData.latitude && qrData.longitude) {
//       scanResult.value = 'Verifying your location...';

//       const studentPosition = await getStudentLocation();
//       const studentCoords = studentPosition.coords;

//       console.log("Lecturer Coords (from QR):", { lat: qrData.latitude, lon: qrData.longitude });
//       console.log("Student Coords (from Device):", { lat: studentCoords.latitude, lon: studentCoords.longitude });

//       const distance = getDistanceFromLatLonInMeters(
//         qrData.latitude,
//         qrData.longitude,
//         studentCoords.latitude,
//         studentCoords.longitude
//       );

//       const ALLOWED_RADIUS_METERS = 50;

//       if (distance > ALLOWED_RADIUS_METERS) {
//         throw new Error(`You are ~${Math.round(distance)} meters away. You must be within ${ALLOWED_RADIUS_METERS}m to check in.`);
//       }
//     }

//     scanResult.value = 'Location verified. Marking attendance...';
//     const record = await studentStore.markAttendance(
//       qrData.qr_string,
//       targetSection.section_id
//     );

//     scanResult.value = record.isSynced
//       ? '✅ Attendance Recorded Successfully!'
//       : '📶 Attendance Saved Offline. It will sync later.';

//   } catch (err) { // The catch variable is named 'err'
//     // --- THIS IS THE CORRECTED PART ---
//     let message = err.message || 'An unknown error occurred.'; // Declare 'message'
//     if (err.code === 1) message = "Location permission denied.";
//     if (err.code === 3) message = "Location request timed out.";

//     error.value = message; // Use the declared 'message' variable
//     scanResult.value = null;
//   }
// };

const onDetect = async (detectedCodes) => {
  cameraActive.value = false; // Stop the camera
  const urlString = detectedCodes[0].rawValue;


  try {
    // 1. Create a URL object to easily access its parts.
    const url = new URL(urlString);

    // 2. Check if it's a valid check-in link for your app.
    if (url.pathname === '/check-in') {
      // 3. Convert the URL's query parameters into a simple object.
      const qrData = Object.fromEntries(url.searchParams.entries());

      // 4. Pass this data to our centralized processor.
      // All the "missing" logic is inside here!
      await processCheckIn(qrData);

    } else {
      throw new Error("Scanned QR code is not a valid attendance link.");
    }
  } catch (e) {
    // This will catch invalid URLs or other errors.
    error.value = e.message || "Invalid QR Code format.";
  }
};

const resetScanner = () => {
  cameraActive.value = true;
  statusMessage.value = '';
  error.value = '';
};
</script>

<template>
  <div class="scanner-container section-card">
    <h2>Mark Your Attendance</h2>

    <div v-if="cameraActive" class="scanner-stream">
      <QrcodeStream @detect="onDetect" />
      <p>Position the QR code within the frame.</p>
    </div>

    <button v-if="!cameraActive && !statusMessage && !error" @click="resetScanner">
      Start Camera to Scan
    </button>


    <div v-if="statusMessage" class="feedback-message success">
      {{ statusMessage }}
    </div>

    <div v-if="error" class="feedback-message error">
      Error: {{ error }}
    </div>

    <button v-if="statusMessage || error" @click="resetScanner" class="scan-again-button">
      Scan Again
    </button>
  </div>
</template>

<style scoped>
.section-card {
  background-color: #fff;
  padding: 25px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

h2 {
  margin-top: 0;
  border-bottom: 1px solid #eee;
  padding-bottom: 10px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-weight: bold;
  margin-bottom: 8px;
}

.form-group select {
  width: 100%;
  padding: 10px;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.scanner-stream {
  border: 2px solid #ddd;
  border-radius: 8px;
  overflow: hidden; /* Ensures the stream conforms to the border-radius */
  margin-top: 15px;
  background: #000;
}

.scanner-stream p {
  text-align: center;
  color: #666;
  font-size: 0.9em;
  padding: 5px;
}

button {
  width: 100%;
  padding: 12px;
  font-size: 1.1em;
  cursor: pointer;
  border-radius: 5px;
  border: none;
  background-color: #007bff;
  color: white;
}

.scan-again-button {
  margin-top: 15px;
  background-color: #6c757d;
}

.feedback-message {
  text-align: center;
  font-weight: bold;
  padding: 15px;
  border-radius: 5px;
  margin-top: 20px;
}
.feedback-message.success {
  background-color: #d4edda;
  color: #155724;
}
.feedback-message.error {
  background-color: #f8d7da;
  color: #721c24;
}
.feedback-message.loading {
  background-color: #e2e3e5;
  color: #383d41;
}
</style>
