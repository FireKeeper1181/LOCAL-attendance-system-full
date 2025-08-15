<script setup>
import { ref, computed } from 'vue';
import { useAuthStore } from '@/stores/auth';


const authStore = useAuthStore();
const isSubscribed = ref(false);
const buttonText = computed(() => isSubscribed.value ? 'Notifications Enabled' : 'Enable Notifications');


async function subscribeUserToPush() {
  // The public key from your .env file
  const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY; // It's safe to expose this key

  if (!VAPID_PUBLIC_KEY) {
    console.error('VITE_VAPID_PUBLIC_KEY is not defined in your .env file.');
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true, // Required
      applicationServerKey: VAPID_PUBLIC_KEY,
    });

    // Send the subscription object to your backend to save it
    await authStore.authAxios.post('/subscribe', subscription);

    alert('Successfully subscribed to notifications!');
  } catch (error) {
    console.error('Failed to subscribe the user: ', error);
    alert('Failed to subscribe. Please enable notifications for this site.');
  }
}
</script>

<template>
  <div class="notification-manager">
    <button @click="subscribeUserToPush" :disabled="isSubscribed">
      {{ buttonText }}
    </button>
  </div>
</template>


<style scoped>
.notification-manager button {
  background-color: #4CAF50; /* Green */
  color: white;
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  margin-top: 1rem;
}

.notification-manager button:disabled {
  background-color: #aaa;
  cursor: not-allowed;
}
</style>
