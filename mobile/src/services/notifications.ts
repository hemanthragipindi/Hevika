import messaging from '@react-native-firebase/messaging';
import { api } from '@/api/client';
import { useAuthStore } from '@/store/authStore';

export class NotificationService {
  private ws: WebSocket | null = null;
  private wsUrl: string;

  constructor() {
    // Replace with your actual WS URL, e.g., wss://api.hevika.com/v1/ws
    const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000/api/v1';
    this.wsUrl = baseUrl.replace('http', 'ws') + '/ws';
  }

  /**
   * Request FCM permissions and register token with backend
   */
  async setupFCM() {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
      try {
        const token = await messaging().getToken();
        await this.registerFCMToken(token);
        
        // Listen for token refreshes
        messaging().onTokenRefresh(async (newToken) => {
          await this.registerFCMToken(newToken);
        });
      } catch (error) {
        console.error('Failed to setup FCM token:', error);
      }
    }
  }

  private async registerFCMToken(token: string) {
    try {
      await api.post('/notifications/push-tokens', {
        token,
        device_type: 'MOBILE',
        provider: 'FCM'
      });
    } catch (error) {
      console.error('Failed to register FCM token with backend:', error);
    }
  }

  /**
   * Setup real-time WebSocket connection
   */
  connectWebSocket() {
    const token = useAuthStore.getState().accessToken;
    if (!token) return;

    if (this.ws) {
      this.ws.close();
    }

    this.ws = new WebSocket(`${this.wsUrl}?token=${token}`);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('Received WebSocket message:', data);
        // Dispatch event or update stores based on notification type
        // e.g., if (data.type === 'LOAN_APPROVED') queryClient.invalidateQueries(...)
      } catch (error) {
        console.error('Failed to parse WS message:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected. Reconnecting in 5s...');
      setTimeout(() => this.connectWebSocket(), 5000);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  disconnectWebSocket() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const notificationService = new NotificationService();
