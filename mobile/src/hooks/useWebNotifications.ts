import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { messaging, getToken, onMessage } from "../config/firebaseConfig";

// Replace with your VAPID key from Firebase Console (Web Push certificates)
const VAPID_KEY = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY || "YOUR_VAPID_KEY";

export function useWebNotifications(userId?: string) {
  const [fcmToken, setFcmToken] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== "web" || !messaging) return;

    const requestPermissionAndGetToken = async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
          const token = await getToken(messaging, { vapidKey: VAPID_KEY });
          if (token) {
            console.log("FCM Web Token:", token);
            setFcmToken(token);
            
            if (userId) {
              await registerTokenWithBackend(token, userId);
            }
          }
        } else {
          console.warn("Notification permission denied");
        }
      } catch (error) {
        console.error("Failed to get push token:", error);
      }
    };

    requestPermissionAndGetToken();

    // Listen for foreground messages
    const unsubscribe = onMessage(messaging, (payload: any) => {
      console.log("Foreground message received:", payload);
      // Depending on your UI, you might want to show an in-app toast here
      // For now, if the browser allows it, we can trigger a notification
      const title = payload.notification?.title || payload.data?.title || "New Notification";
      const options = {
        body: payload.notification?.body || payload.data?.message || "",
        data: payload.data
      };
      
      if (Notification.permission === "granted") {
        new Notification(title, options);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [userId]);

  return { fcmToken };
}

async function registerTokenWithBackend(token: string, userId: string) {
  try {
    const response = await fetch("http://localhost:8000/api/v1/notifications/push-tokens", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Pass auth token if required by your API
      },
      body: JSON.stringify({
        token,
        platform: "web",
        device_name: navigator.userAgent,
        app_version: "1.0.0" // Or dynamic version
      })
    });
    
    if (!response.ok) {
      console.error("Failed to register token with backend", await response.text());
    } else {
      console.log("Token successfully registered with backend");
    }
  } catch (error) {
    console.error("Error registering token with backend", error);
  }
}
