import { getToken } from '@/store/authStore';

type NotificationHandler = (notification: any) => void;

class NotificationSocketService {
    private ws: WebSocket | null = null;
    private handlers: NotificationHandler[] = [];
    private reconnectAttempts = 0;
    private maxReconnectAttempts = 5;
    private isIntentionallyClosed = false;

    connect() {
        const token = getToken();
        if (!token) return;

        this.isIntentionallyClosed = false;
        
        // TODO: Replace with environment variable
        const wsUrl = `ws://localhost:8000/api/v1/notifications/ws?token=${token}`;
        
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
            console.log('Notification WebSocket connected');
            this.reconnectAttempts = 0;
        };

        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handlers.forEach(handler => handler(data));
            } catch (error) {
                console.error('Error parsing WebSocket message', error);
            }
        };

        this.ws.onclose = () => {
            console.log('Notification WebSocket closed');
            if (!this.isIntentionallyClosed) {
                this.handleReconnect();
            }
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            // onclose will be called after onerror, so reconnect logic goes there
        };
    }

    private handleReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            const timeout = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000); // Max 30s
            console.log(`Reconnecting WebSocket in ${timeout}ms...`);
            setTimeout(() => this.connect(), timeout);
        } else {
            console.error('Max WebSocket reconnect attempts reached');
        }
    }

    disconnect() {
        this.isIntentionallyClosed = true;
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
    }

    onNotification(handler: NotificationHandler) {
        this.handlers.push(handler);
        return () => {
            this.handlers = this.handlers.filter(h => h !== handler);
        };
    }
}

export const notificationSocket = new NotificationSocketService();
