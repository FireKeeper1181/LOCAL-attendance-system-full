
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useStudentStore } from '@/stores/student';

// A "Composable" is just a function that encapsulates and returns stateful logic
export function useAttendanceProcessor() {

  // --- State and Store Access ---
  const studentStore = useStudentStore();
  const { enrolledCourses: studentEnrolledCourses } = storeToRefs(studentStore);

  // This reactive state will be shared by any component that uses this composable
  const statusMessage = ref('');
  const error = ref('');


  // --- Helper Functions (copied from your original scanner) ---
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

  function getStudentLocation() {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
      });
    });
  }


  // --- The Main Processing Function ---
  const processCheckIn = async (qrData) => {
    // Reset state for a new run
    statusMessage.value = 'Processing...';
    error.value = '';

    try {
      // FIX for the race condition: Ensure student courses are loaded first.
      if (studentEnrolledCourses.value.length === 0) {
        statusMessage.value = 'Fetching your enrollment data...';
        await studentStore.fetchEnrolledCourses();
      }

      if (!qrData.qr_string || !qrData.course_code) {
        throw new Error("Invalid or incomplete attendance data.");
      }

      const targetSection = studentEnrolledCourses.value.find(
        (course) => course.course_code === qrData.course_code
      );

      if (!targetSection) {
        throw new Error("Scan successful, but you are not enrolled in this course.");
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
      statusMessage.value = ''; // Clear status on error
    }
  };

  // Expose the state and the function to the components
  return {
    statusMessage,
    error,
    processCheckIn,
  };
}
