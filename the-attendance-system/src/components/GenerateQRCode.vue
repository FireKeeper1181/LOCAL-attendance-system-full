<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useLecturerStore } from '@/stores/lecturer';

import QrcodeVue from 'vue-qrcode';
import RealTimeAttendance from './RealTimeAttendance.vue';

const lecturerStore = useLecturerStore();

const {
  lecturerCourses,
  isLoading,
  activeQrCode,
  isQrModalMinimized,
  isQrModalActive
} = storeToRefs(lecturerStore);

const { toggleMinimizeQrCode, closeQrCode } = lecturerStore;

// --- LOCAL STATE ---
const selectedCourseCode = ref('');
const selectedExpiresInMinutes = ref(10);
const statusMessage = ref('');
const errorMessage = ref(null);
const isGeneratingQr = ref(false);
const lecturerCoords = ref(null); // To store the lecturer's captured location
const requireGeofencing = ref(true);
const currentSessionId = ref(null);

const regenerationTimer = ref(null); // Store timer reference
const sessionActive = ref(false); // Track if session is active

const expiryOptions = [
  { label: '10 Seconds', value: 10 / 60 },
  { label: '30 Seconds', value: 0.5 },
  { label: '2 Minutes', value: 2 },
  { label: '5 Minutes', value: 5 },
  { label: '10 Minutes', value: 10 }
];

const geofencingOptions = [
  { label: 'Yes - Check student location (Physical class)', value: true },
  { label: 'No - Skip location check (Online class)', value: false }
];

// This computed property now uses our local 'lecturerCoords' ref
const qrCodeValue = computed(() => {
  if (activeQrCode.value) {

    const baseUrl = `${import.meta.env.VITE_API_FRONTEND_BASE_URL}/check-in`

    const qrData = {
      qr_string: activeQrCode.value.qr_string,
      course_code: activeQrCode.value.course_code,
    };

    // Only include location if geofencing was required and coordinates exist
    if (requireGeofencing.value && lecturerCoords.value) {
      qrData.latitude = lecturerCoords.value.latitude;
      qrData.longitude = lecturerCoords.value.longitude;
    }

    // URLSearchParams automatically handles encoding special characters in the values
    const params = new URLSearchParams(qrData);

    return `${baseUrl}?${params.toString()}`;
  }
  return '';
});


onMounted(() => {
  // Listen for modal closure from the store
  window.addEventListener('qr-modal-closed', handleModalClosed);
});


onUnmounted(() => {
  if (regenerationTimer.value) {
    clearTimeout(regenerationTimer.value);
  }
  if (countdownInterval.value) {
    clearInterval(countdownInterval.value);
  }

  window.removeEventListener('qr-modal-closed', handleModalClosed);
})


watch(() => isQrModalActive.value, async (isActive) => {
  if (isActive) {
    try {
      await lecturerStore.updateCourseList();
    } catch (error) {
      console.error('Failed to load courses:', error);
    }
  }
});


const handleGenerateQrCode = async () => {
  if (!selectedCourseCode.value) {
    alert('Please select a course.');
    return;
  }

  lecturerStore.clearRealTimeAttendees();

  isGeneratingQr.value = true;
  errorMessage.value = null; // Clear previous errors
  statusMessage.value = '';
  lecturerCoords.value = null;


  try {
    if (requireGeofencing.value) {
      statusMessage.value = "Getting your location...";
      // Check if geolocation is supported
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this browser.');
      }

      // Use the cached location function - THIS IS THE CORRECT USAGE
      const position = await getCachedLocation();

      // Store the coordinates locally
      lecturerCoords.value = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };


    }

    statusMessage.value = 'Generating QR Code...';

    // Generate the QR code
    await lecturerStore.generateQRCode(
      selectedCourseCode.value,
      selectedExpiresInMinutes.value
    );

    // After the first code is generated, capture the new session ID from the store
    if (lecturerStore.activeQrCode) {
      currentSessionId.value = lecturerStore.activeQrCode.session_id;
    }

    sessionActive.value = true;

  } catch (error) {
    console.error('QR Generation or Geolocation error:', error);
    let message = "Failed to generate QR code. Please try again.";

    if (error.code) {
      switch (error.code) {
        case 1:
          message = "Location permission denied. Please enable location access and try again.";
          break;
        case 2:
          message = "Location position unavailable. Please check your device's location settings.";
          break;
        case 3:
          message = "Location request timed out. Please try again or check your connection.";
          break;
        default:
          message = `Location error: ${error.message}`;
      }
      errorMessage.value = message;
    } else {
      message = error.message || "Failed to get location.";
    }

  } finally {
    isGeneratingQr.value = false;
    statusMessage.value = '';
  }
};



const getCachedLocation = (() => {
  let cachedPosition = null;
  let cacheTime = null;
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  return async () => {
    // Return cached position if it's still valid
    if (cachedPosition && cacheTime && (Date.now() - cacheTime) < CACHE_DURATION) {
      return cachedPosition;
    }

    // Get fresh position
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        resolve,
        (error) => {
          // If high accuracy fails, try again with lower accuracy
          if (error.code === 3) {// TIMEOUT
            console.log('High accuracy timed out, trying with lower accuracy...');
            navigator.geolocation.getCurrentPosition(
              resolve,
              reject,
              {
                enableHighAccuracy: false,
                timeout: 15000,
                maximumAge: 600000 // Accept older cached positions as fallback
              }
            );
          } else {
            reject(error);
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 300000 // Accept positions up to 5 minutes old
        }
      );
    });

    // Cache the result
    cachedPosition = position;
    cacheTime = Date.now();

    return position;
  };
})();


const sortedLecturerCourses = computed(() => {
  if (!lecturerCourses.value || lecturerCourses.value.length === 0) {
    return [];
  }
  return [...lecturerCourses.value].sort((a, b) => a.localeCompare(b));
});





const generateNextQrInSession = async () => {
  if (!sessionActive.value || !selectedCourseCode.value) {
    return;
  }

  try {
    // Generate new QR with same settings
    await lecturerStore.generateQRCode(
      selectedCourseCode.value,
      selectedExpiresInMinutes.value,
      currentSessionId.value
    );
  } catch (error) {
    console.error('Failed to auto-regenerate QR:', error);
    // Stop auto-regeneration on error
    autoRegenerate.value = false;
    sessionActive.value = false;
  }
};

const endSession = () => {
  if (regenerationTimer.value) {
    clearTimeout(regenerationTimer.value);
    regenerationTimer.value = null;
  }
  sessionActive.value = false;
};





const timeRemaining = ref('');
const countdownInterval = ref(null);

// watch(() => activeQrCode.value?.expires_at, (expiresAt) => {
//   if (countdownInterval.value) {
//     clearInterval(countdownInterval.value);
//   }

//   if (expiresAt && autoRegenerate.value) {
//     countdownInterval.value = setInterval(() => {
//       const now = new Date();
//       const expires = new Date(expiresAt);
//       const diff = expires - now;

//       if (diff <= 0) {
//         timeRemaining.value = 'Regenerating...';
//         clearInterval(countdownInterval.value);
//       } else {
//         const seconds = Math.floor(diff / 1000);
//         const minutes = Math.floor(seconds / 60);
//         const remainingSeconds = seconds % 60;
//         timeRemaining.value = `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
//       }
//     }, 1000);
//   }
// });

// watch(() => activeQrCode.value, (newQrCode, oldQrCode) => {
//   // Clear existing timer
//   if (regenerationTimer.value) {
//     clearTimeout(regenerationTimer.value);
//     regenerationTimer.value = null;
//   }

//   if (newQrCode && autoRegenerate.value && !isQrModalMinimized.value) {
//     const expiresAt = new Date(newQrCode.expires_at);
//     const now = new Date();
//     const timeLeft = expiresAt - now;

//     if (timeLeft > 0) {
//       regenerationTimer.value = setTimeout(() => {
//         // Auto-generate new QR for the same session
//         generateNextQrInSession();
//       }, timeLeft);
//     }
//   }
// }, { immediate: true });

watch(activeQrCode, (newQrCode) => {
  // 1. Always clear any and all previous timers
  if (regenerationTimer.value) {
    clearTimeout(regenerationTimer.value);
  }
  if (countdownInterval.value) {
    clearInterval(countdownInterval.value);
  }

  // 2. Reset state for the new code
  regenerationTimer.value = null;
  countdownInterval.value = null;
  timeRemaining.value = '';

  // 3. Only set new timers if a valid session is active
  if (newQrCode && !isQrModalMinimized.value) {
    const expiresAt = new Date(newQrCode.expires_at);

    // This function will be called every second to update the UI
    const updateCountdownDisplay = () => {
      const diff = expiresAt - new Date();

      if (diff <= 0) {
        timeRemaining.value = 'Regenerating...';
        clearInterval(countdownInterval.value);
        // The setTimeout below handles the actual regeneration call.
      } else {
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        timeRemaining.value = `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
      }
    };

    const timeLeft = expiresAt - new Date();

    // 4. Check if the new QR code is already expired
    if (timeLeft <= 0) {
      // If it's already expired, just trigger a new one immediately.
      timeRemaining.value = 'Regenerating...';
      generateNextQrInSession();
    } else {
      // If it's valid, set the regeneration timer and the UI countdown.
      regenerationTimer.value = setTimeout(generateNextQrInSession, timeLeft);
      countdownInterval.value = setInterval(updateCountdownDisplay, 1000);
      updateCountdownDisplay(); // Run once immediately for instant feedback
    }
  }
}, { deep: true }); // Use a deep watcher to react to property changes






const handleModalClosed = () => {
  // Clear timers and reset session state when modal is closed from store
  if (regenerationTimer.value) {
    clearTimeout(regenerationTimer.value);
    regenerationTimer.value = null;
  }
  if (countdownInterval.value) {
    clearInterval(countdownInterval.value);
    countdownInterval.value = null;
  }
  sessionActive.value = false;
  timeRemaining.value = '';
  currentSessionId.value = null;
};

</script>



<template>
  <div v-if="isQrModalActive && isQrModalMinimized" class="minimized-qr-icon" @click="toggleMinimizeQrCode" title="Show QR Code">
    📱
  </div>

  <div v-if="isQrModalActive && !isQrModalMinimized" class="modal-overlay" @click.self="toggleMinimizeQrCode">
    <div class="modal-content">
      <button class="close-button" @click="closeQrCode" title="Close and discard QR code">&times;</button>
      <h2>Generate Attendance QR Code</h2>

      <div v-if="!activeQrCode" class="form-section">
        <div class="form-group">
          <label for="courseSelect">Select Course:</label>
          <select id="courseSelect" v-model="selectedCourseCode" :disabled="isGeneratingQr || isLoading">
            <option value="" disabled>
              {{ isLoading ? 'Loading courses...' : '-- Select Your Course --' }}
            </option>
            <option v-for="courseCode in sortedLecturerCourses" :key="courseCode" :value="courseCode">
              {{ courseCode }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label>QR Code Valid For:</label>
          <div class="radio-group">
            <label v-for="option in expiryOptions" :key="option.value">
              <input
                type="radio"
                :value="option.value"
                v-model="selectedExpiresInMinutes"
                :disabled="isGeneratingQr"
              >
              {{ option.label }}
            </label>
          </div>
        </div>

        <div class="form-group">
          <label>Location Verification:</label>
          <div class="radio-group">
            <label v-for="option in geofencingOptions" :key="option.value">
              <input
                type="radio"
                :value="option.value"
                v-model="requireGeofencing"
                :disabled="isGeneratingQr"
              >
              {{ option.label }}
            </label>
          </div>
        </div>

        <small style="display: block; color: #666; margin-top: 5px;">
          The generated QR Code will automatically be refreshed once valid timer ends.
        </small>




        <button @click="handleGenerateQrCode" :disabled="isGeneratingQr || !selectedCourseCode" class="generate-button">
          {{ isGeneratingQr ? 'Generating...' : 'Generate QR' }}
        </button>
      </div>



      <!-- Display QR Code -->
      <div v-if="activeQrCode" class="qr-display-section">
        <h3>Scan for Attendance</h3>

        <!-- Add session status indicator -->
        <div v-if="sessionActive" class="session-status">
          🔄 Session Active - QR codes will auto-regenerate
        </div>

        <div class="qr-visual">
          <QrcodeVue
            :value="qrCodeValue"
            level="H"
            type="image/png"
            :color="{ dark: '#000000', light: '#ffffff' }"
          />
        </div>

        <p class="qr-info">
          This QR code is for course: <strong>{{ activeQrCode.course_code }}</strong>
          <br>
          <small>
            Expires in: <span id="countdown">{{ timeRemaining }}</span>
          </small>
        </p>

        <!-- Add session controls -->
        <div v-if="sessionActive" class="session-controls">
          <button @click="endSession" class="end-session-btn">
            End Session
          </button>
        </div>

        <small class="minimize-hint">(Click outside this box to minimize)</small>
        <RealTimeAttendance
          v-if="currentSessionId"
          :session-id="currentSessionId"
        />
      </div>

      <p v-if="statusMessage" class="status-message">{{ statusMessage }}</p>
      <p v-if="errorMessage" class="error-message">{{ errorMessage }}</p>
    </div>
  </div>
</template>

<style scoped>
/* --- NEW --- Sticky Minimized Icon Styles */
.minimized-qr-icon {
  position: fixed;
  bottom: 30px;
  right: 30px;
  width: 60px;
  height: 60px;
  background-color: #007bff;
  color: white;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 28px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 1001; /* Should be above other content */
  transition: transform 0.2s ease-out;
}
.minimized-qr-icon:hover {
  transform: scale(1.1);
}

/* Main button to open modal */
.generate-qr-button {
  padding: 12px 25px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1.1em;
  font-weight: bold;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  display: block;
  margin: 20px auto;
}

/* Modal Overlay */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

/* Modal Content */
.modal-content {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
  width: 90%;
  max-width: 520px;
  position: relative;
  animation: fadeInScale 0.3s ease-out;
  max-height: 90vh;
  overflow-y: auto;
}

@keyframes fadeInScale {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}

.close-button {
  position: absolute;
  top: 15px;
  right: 15px;
  background: none;
  border: none;
  font-size: 1.8em;
  cursor: pointer;
  color: #888;
}

h2 {
  text-align: center;
  margin-top: 0;
  margin-bottom: 25px;
  border-bottom: 1px solid #eee;
  padding-bottom: 10px;
}

.form-group {
  margin-bottom: 20px;
}

.radio-group {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.generate-button {
  width: 100%;
  padding: 12px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1.1em;
}

.generate-button:disabled {
  background-color: #cccccc;
  cursor: not-allowed;
}

.error-message {
  color: red;
  margin-top: 10px;
  text-align: center;
}

.qr-display-section {
  text-align: center;
}

.qr-visual {
  margin: 15px 0;
  display: inline-block;
  background: white;
  padding: 10px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.qr-info {
  margin-top: 15px;
  font-size: 0.9em;
  color: #666;
}
.minimize-hint {
  display: block;
  margin-top: 10px;
  font-size: 0.8em;
  color: #999;
}

.qr-visual :deep(img) {
  width: 400px !important;  /* Set your desired size */
  height: 400px !important; /* Set your desired size */
  max-width: none !important;
}


.session-status {
  background-color: #e8f5e8;
  color: #2d5a2d;
  padding: 8px 12px;
  border-radius: 4px;
  margin-bottom: 15px;
  font-size: 0.9em;
  text-align: center;
  border: 1px solid #c3e6c3;
}

.session-controls {
  margin-top: 15px;
  text-align: center;
}

.end-session-btn {
  background-color: #dc3545;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9em;
}

.end-session-btn:hover {
  background-color: #c82333;
}

.form-group label input[type="checkbox"] {
  margin-right: 8px;
}

#countdown {
  font-weight: bold;
  color: #007bff;
}
</style>
