// Give the service worker access to Firebase Messaging.
// Note that you can only use Firebase Messaging here. Other Firebase libraries
// are not available in the service worker.
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// To avoid hardcoding credentials in the public directory, 
// usually they are passed in via query params or constructed in a build step.
// For simplicity in development, we'll initialize it with a basic listener that intercepts messages.
// If you want to use the default Firebase background notifications, you need to provide config here:

// firebase.initializeApp({
//   apiKey: '...',
//   authDomain: '...',
//   projectId: '...',
//   storageBucket: '...',
//   messagingSenderId: '...',
//   appId: '...',
// });
// const messaging = firebase.messaging();
//
// messaging.onBackgroundMessage((payload) => {
//   console.log('[firebase-messaging-sw.js] Received background message ', payload);
//   // Customize notification here
//   const notificationTitle = 'Hevika';
//   const notificationOptions = {
//     body: payload.data?.type || 'New Notification',
//     icon: '/fevicon1.png'
//   };
//
//   self.registration.showNotification(notificationTitle, notificationOptions);
// });

// A minimal service worker to satisfy the registration requirement for FCM.
// The actual config must be injected via a CI/CD build script if you want 
// automatic default Firebase push handling in background, or just use this basic setup
// and listen to `push` event manually.

self.addEventListener('push', function(event) {
  if (event.data) {
    const payload = event.data.json();
    console.log('[SW] Push received:', payload);
    
    // FCM sends standard notification payloads in payload.notification
    const title = payload.notification?.title || 'Hevika';
    const body = payload.notification?.body || (payload.data?.type ? `You have a new update: ${payload.data.type}` : 'You have a new notification');
    
    const options = {
      body: body,
      icon: '/fevicon1.png',
      data: payload.data
    };
    
    event.waitUntil(
      self.registration.showNotification(title, options)
    );
  } else {
    console.log('[SW] Push received without data');
  }
});

self.addEventListener('notificationclick', function(event) {
  console.log('[SW] Notification click Received.');
  event.notification.close();

  // Handle navigation on click
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      // Focus if already open, else open a new window
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});
