import { getToken, onMessage, deleteToken } from "firebase/messaging";
import { messagingInstance } from "./firebase";
import { env } from "../config/env";
import axios from "axios";

const API_URL = env.API_URL;

class FCMService {
  /**
   * Request notification permissions and register token with backend.
   */
  async registerToken(): Promise<string | null> {
    if (!messagingInstance) {
      console.warn("FCM is not initialized or supported.");
      return null;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        console.warn("Notification permission denied by user.");
        return null;
      }

      // Generate the token
      const token = await getToken(messagingInstance, {
        vapidKey: env.FIREBASE_VAPID_KEY,
      });

      if (token) {
        // Send it to backend API (needs auth header, which is handled by axios interceptors elsewhere)
        await this.syncTokenWithBackend(token);
        return token;
      } else {
        console.warn("No registration token available. Request permission to generate one.");
        return null;
      }
    } catch (error) {
      console.error("An error occurred while retrieving token: ", error);
      return null;
    }
  }

  /**
   * Unregister token on backend and delete locally (e.g. on logout or disabling notifications).
   */
  async unregisterToken(token: string): Promise<void> {
    if (!messagingInstance) return;

    try {
      // 1. Unregister from backend
      await axios.delete(`${API_URL}/notifications/push-tokens/${token}`, {
        withCredentials: true,
      });

      // 2. Delete locally
      await deleteToken(messagingInstance);
      console.log("FCM token deleted successfully.");
    } catch (error) {
      console.error("Error deleting FCM token:", error);
    }
  }

  private async syncTokenWithBackend(token: string) {
    try {
      await axios.post(
        `${API_URL}/notifications/push-tokens`,
        {
          token: token,
          platform: "WEB",
          device_name: navigator.userAgent,
        },
        { withCredentials: true }
      );
      console.log("FCM token successfully registered with backend.");
    } catch (error) {
      console.error("Failed to sync FCM token with backend:", error);
    }
  }

  /**
   * Listen to incoming messages in the foreground.
   */
  onForegroundMessage(callback: (payload: any) => void) {
    if (!messagingInstance) return () => {};

    return onMessage(messagingInstance, (payload) => {
      console.log("Received foreground message: ", payload);
      callback(payload);
    });
  }
}

export const fcmService = new FCMService();
