import { useEffect, useRef, useState } from 'react';
import { notificationApi } from '../services/notificationApi';
import { useNotificationStore } from '../store/notificationStore';
import { useAuthStore } from '../store/authStore';
import { useAuth } from '../features/auth/hooks/useAuth';

const MAX_RECONNECT_DELAY = 30000;
const INITIAL_RECONNECT_DELAY = 1000;
const MAX_RECONNECT_ATTEMPTS = 3;

export const useNotifications = () => {
  const { user, isAuthenticated } = useAuth();
  const { initialize, addNotification, syncUnread, clear, isInitialized } = useNotificationStore();
  
  const [isConnected, setIsConnected] = useState(false);
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectDelayRef = useRef(INITIAL_RECONNECT_DELAY);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const pingIntervalRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);

  const connect = async () => {
    if (!useAuthStore.getState().isAuthenticated) return;
    
    // Stop retrying after MAX_RECONNECT_ATTEMPTS failures
    if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
      console.warn('WebSocket: Max reconnect attempts reached, giving up.');
      return;
    }
    reconnectAttemptsRef.current += 1;
    
    try {
      // 1. Get short-lived ticket
      const ticket = await notificationApi.getWsTicket();
      
      // 2. Establish WebSocket
      let wsUrl = '';
      if (import.meta.env.VITE_WS_URL) {
        wsUrl = `${import.meta.env.VITE_WS_URL}?ticket=${encodeURIComponent(ticket)}`;
      } else {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host;
        wsUrl = `${protocol}//${host}/api/v1/notifications/ws?ticket=${encodeURIComponent(ticket)}`;
      }
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        // Reset reconnect delay and attempts on successful connection
        reconnectDelayRef.current = INITIAL_RECONNECT_DELAY;
        reconnectAttemptsRef.current = 0;
        
        // Setup ping interval every 30 seconds
        pingIntervalRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send("ping");
          }
        }, 30000);
        
        // If we previously connected and got disconnected, we should sync missed notifications
        if (isInitialized) {
          syncUnread();
        }
      };

      ws.onmessage = (event) => {
        if (event.data === "pong") {
          return; // Ignore pong responses
        }
        try {
          const notification = JSON.parse(event.data);
          addNotification(notification);
        } catch (error) {
          console.error('Failed to parse WebSocket message', error);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        wsRef.current = null;
        
        if (useAuthStore.getState().isAuthenticated && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          // Schedule reconnect with exponential backoff
          const delay = reconnectDelayRef.current;
          reconnectTimeoutRef.current = window.setTimeout(() => {
            connect();
          }, delay);
          
          // Double the delay for next time, up to MAX
          reconnectDelayRef.current = Math.min(delay * 2, MAX_RECONNECT_DELAY);
        }
      };
      
      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        // onclose will be called after onerror, handling the reconnect
      };
      
    } catch (error) {
      console.error('Failed to connect to notifications WebSocket:', error);
      // Retry getting ticket and connecting
      if (useAuthStore.getState().isAuthenticated && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
        const delay = reconnectDelayRef.current;
        reconnectTimeoutRef.current = window.setTimeout(() => {
          connect();
        }, delay);
        reconnectDelayRef.current = Math.min(delay * 2, MAX_RECONNECT_DELAY);
      }
    }
  };

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      window.clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (pingIntervalRef.current) {
      window.clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    setIsConnected(false);
    reconnectDelayRef.current = INITIAL_RECONNECT_DELAY;
    reconnectAttemptsRef.current = 0;
  };

  useEffect(() => {
    if (isAuthenticated) {
      // First load history via REST
      if (!isInitialized) {
        initialize().then(() => {
          // Then connect WebSocket for real-time updates
          connect();
        });
      } else {
        // Already initialized, just connect
        connect();
      }
    } else {
      // User logged out
      disconnect();
      clear();
    }

    return () => {
      disconnect();
    };
  }, [isAuthenticated, user]);

  return { isConnected };
};
