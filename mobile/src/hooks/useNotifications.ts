import { useEffect } from 'react';
import { Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { notificationSocket } from '@/services/notificationSocketService';
import { registerPushToken } from '@/api/notifications';
import { useWebNotifications } from './useWebNotifications';

export const useNotifications = () => {
    const { token, user } = useAuthStore();
    const { addNotification } = useNotificationStore();
    
    // Initialize Web Push Notifications (only runs on web platform)
    useWebNotifications(user?.id);

    useEffect(() => {
        if (token && user) {
            // 1. Connect WebSocket for realtime notifications while app is open
            notificationSocket.connect();
            
            const unsubscribeWs = notificationSocket.onNotification((notif) => {
                addNotification(notif);
            });

            // 2. Setup Firebase Cloud Messaging for Native
            if (Platform.OS !== 'web') {
                setupFCM();
            }

            return () => {
                unsubscribeWs();
                notificationSocket.disconnect();
            };
        }
    }, [token, user]);

    const setupFCM = async () => {
        // Only run on physical devices
        if (!Device.isDevice) {
            console.log('Must use physical device for Push Notifications');
            return;
        }

        const authStatus = await messaging().requestPermission();
        const enabled =
            authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
            authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (enabled) {
            console.log('Authorization status:', authStatus);
            
            try {
                // Get the token
                const fcmToken = await messaging().getToken();
                
                // Register token with backend
                await registerPushToken({
                    token: fcmToken,
                    device_id: Device.osBuildId || Device.modelName || 'unknown',
                    app_version: Constants.expoConfig?.version || '1.0.0',
                    platform: Platform.OS === 'ios' ? 'ios' : 'android'
                });

                // Listen to whether the token changes
                messaging().onTokenRefresh(async (newToken) => {
                    await registerPushToken({
                        token: newToken,
                        device_id: Device.osBuildId || Device.modelName || 'unknown',
                        app_version: Constants.expoConfig?.version || '1.0.0',
                        platform: Platform.OS === 'ios' ? 'ios' : 'android'
                    });
                });

            } catch (error) {
                console.error('Failed to get FCM token or register it', error);
            }
        }

        // Handle notifications received while app is in foreground
        const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
            console.log('A new FCM message arrived!', JSON.stringify(remoteMessage));
            if (remoteMessage.data) {
                const newNotif = {
                    id: remoteMessage.data.id || String(Date.now()),
                    type: remoteMessage.data.type,
                    title: remoteMessage.notification?.title || '',
                    message: remoteMessage.notification?.body || '',
                    entity_type: remoteMessage.data.entity_type,
                    entity_id: remoteMessage.data.entity_id,
                    created_at: new Date().toISOString()
                };
                addNotification(newNotif as any);
            }
        });
    };
};
