import { useState, useEffect } from "react";
import { useAuthStore } from "../store/authStore";
import { fcmService } from "../services/fcm";

export const usePushNotifications = () => {
  const isAuthenticated = useAuthStore((state: any) => state.isAuthenticated);
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>(
    "default"
  );

  useEffect(() => {
    if ("Notification" in window) {
      setPermissionStatus(Notification.permission);
    } else {
      setIsSupported(false);
    }
  }, []);

  // Listen to foreground messages if we have a token
  useEffect(() => {
    if (fcmToken) {
      const unsubscribe = fcmService.onForegroundMessage((payload) => {
        // Here we could update the notificationStore or show a toast
        console.log("Push notification received in foreground", payload);
      });
      return () => unsubscribe();
    }
  }, [fcmToken]);

  // Handle logout
  useEffect(() => {
    if (!isAuthenticated && fcmToken) {
      fcmService.unregisterToken(fcmToken).then(() => {
        setFcmToken(null);
      });
    }
  }, [isAuthenticated, fcmToken]);

  const requestPermissionAndRegister = async () => {
    if (!isAuthenticated) return;
    
    const token = await fcmService.registerToken();
    if (token) {
      setFcmToken(token);
      setPermissionStatus(Notification.permission);
    }
  };

  const disablePushNotifications = async () => {
    if (fcmToken) {
      await fcmService.unregisterToken(fcmToken);
      setFcmToken(null);
    }
  };

  return {
    isSupported,
    permissionStatus,
    isRegistered: !!fcmToken,
    requestPermissionAndRegister,
    disablePushNotifications,
  };
};
