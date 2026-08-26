import { create } from 'zustand';
import { Notification, notificationApi } from '../services/notificationApi';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isInitialized: boolean;
  
  // Actions
  initialize: () => Promise<void>;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  syncUnread: () => Promise<void>;
  clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isInitialized: false,

  initialize: async () => {
    try {
      const [notifications, unreadCount] = await Promise.all([
        notificationApi.getNotifications(1, 20),
        notificationApi.getUnreadCount(),
      ]);
      set({ notifications, unreadCount, isInitialized: true });
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
    }
  },

  addNotification: (notification: Notification) => {
    set((state) => {
      // Avoid adding duplicates (though deduplication handles this mostly on backend)
      if (state.notifications.some((n) => n.id === notification.id)) {
        return state;
      }
      return {
        notifications: [notification, ...state.notifications],
        unreadCount: state.unreadCount + (notification.is_read ? 0 : 1),
      };
    });
  },

  markAsRead: async (id: string) => {
    // Optimistic update
    set((state) => {
      const isUnread = state.notifications.find((n) => n.id === id && !n.is_read);
      if (!isUnread) return state;

      return {
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      };
    });

    try {
      await notificationApi.markAsRead(id);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      // Could revert the optimistic update here if needed
    }
  },

  markAllAsRead: async () => {
    // Optimistic update
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));

    try {
      await notificationApi.markAllAsRead();
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  },

  syncUnread: async () => {
    try {
      const [notifications, unreadCount] = await Promise.all([
        notificationApi.getNotifications(1, 20),
        notificationApi.getUnreadCount(),
      ]);
      
      set((state) => {
        // Simple merge: replace existing with newly fetched 20,
        // preserving older ones that aren't in the new fetch if needed, 
        // but for simplicity we'll just replace the first page.
        const newIds = new Set(notifications.map(n => n.id));
        const olderNotifications = state.notifications.filter(n => !newIds.has(n.id));
        
        return {
          notifications: [...notifications, ...olderNotifications],
          unreadCount,
        };
      });
    } catch (error) {
      console.error('Failed to sync notifications:', error);
    }
  },
  
  clear: () => {
    set({ notifications: [], unreadCount: 0, isInitialized: false });
  }
}));
