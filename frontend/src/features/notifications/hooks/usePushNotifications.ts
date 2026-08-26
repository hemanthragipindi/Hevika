import { useState, useCallback, useEffect } from 'react';
import { requestFirebaseNotificationPermission } from '../../services/fcmService';
import { api } from '../../../services/api';
import { useAuthStore } from '../../../store/authStore';

export const usePushNotifications = () => {
  const [isRequesting, setIsRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');
  const [isRegistered, setIsRegistered] = useState(false);
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!('Notification' in window)) {
      setIsSupported(false);
    } else {
      setPermissionStatus(Notification.permission);
      // In a real app, we might also query the backend to see if a token is registered
      // For now, we assume false unless we just registered it in this session
    }
  }, []);

  const requestPermissionAndRegister = useCallback(async () => {
    if (!isAuthenticated) {
      setError('You must be logged in to enable push notifications.');
      return false;
    }

    if (!isSupported) {
      setError('Push notifications are not supported in this browser.');
      return false;
    }

    setIsRequesting(true);
    setError(null);

    try {
      const token = await requestFirebaseNotificationPermission();
      
      if (!token) {
        setPermissionStatus(Notification.permission);
        setError('Failed to get push notification token. Permission may have been denied.');
        return false;
      }

      setPermissionStatus('granted');

      // Send the token to our backend
      await api.post('/notifications/push-tokens', {
        token: token,
        platform: 'WEB',
        device_name: navigator.userAgent
      });

      setIsRegistered(true);
      setCurrentToken(token);
      return true;
    } catch (err: any) {
      console.error('Error enabling push notifications:', err);
      setError(err.message || 'An unexpected error occurred.');
      return false;
    } finally {
      setIsRequesting(false);
    }
  }, [isAuthenticated, isSupported]);

  const disablePushNotifications = useCallback(async () => {
    if (!isAuthenticated || !currentToken) return false;
    
    try {
      await api.delete(`/notifications/push-tokens/${currentToken}`);
      setIsRegistered(false);
      setCurrentToken(null);
      return true;
    } catch (err: any) {
      console.error('Error disabling push notifications:', err);
      return false;
    }
  }, [isAuthenticated, currentToken]);

  return {
    requestPermissionAndRegister,
    disablePushNotifications,
    isRequesting,
    error,
    isSupported,
    permissionStatus,
    isRegistered
  };
};
