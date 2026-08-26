export const env = {
  // Existing API env variable
  API_URL: import.meta.env.VITE_API_URL || '/api/v1',
  
  // EmailJS Configuration
  EMAILJS_PUBLIC_KEY: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '',
  EMAILJS_SERVICE_ID: import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
  EMAILJS_DEFAULT_TEMPLATE_ID: import.meta.env.VITE_EMAILJS_DEFAULT_TEMPLATE_ID || '',
  
  // Firebase Configuration
  FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY || '',
  FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID || '',
  FIREBASE_VAPID_KEY: import.meta.env.VITE_FIREBASE_VAPID_KEY || '',
};

// Ensure that missing config does not crash the app, 
// we intentionally handle missing config gracefully.
export const isEmailConfigured = (): boolean => {
  return Boolean(
    env.EMAILJS_PUBLIC_KEY && 
    env.EMAILJS_SERVICE_ID && 
    env.EMAILJS_DEFAULT_TEMPLATE_ID
  );
};
