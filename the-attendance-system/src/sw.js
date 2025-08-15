import { precacheAndRoute } from 'workbox-precaching';

// --- PRECACHING LOGIC ---
// This line is the crucial placeholder.
// During the build process, the Vite PWA plugin will find this line
// and replace `self.__WB_MANIFEST` with a list of all your app's files.
// `precacheAndRoute` then tells the service worker to cache all those files.
precacheAndRoute(self.__WB_MANIFEST);


// This listener waits for a push message to arrive from the server
self.addEventListener('push', event => {
  // The server sends data as a string, so we parse it as JSON
  const data = event.data.json();

  const options = {
    body: data.body,
    icon: data.icon, // The icon you specified on the backend
  };

  // Tell the service worker to show the notification
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});
