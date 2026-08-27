import { create } from 'zustand';

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message: string;
    entity_type?: string;
    entity_id?: string;
    read_at?: string;
    created_at: string;
}

interface NotificationState {
    notifications: NotificationItem[];
    unreadCount: number;
    addNotification: (notification: NotificationItem) => void;
    markAsRead: (id: string) => void;
    markAllAsRead: () => void;
    setNotifications: (notifications: NotificationItem[]) => void;
    clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
    notifications: [],
    unreadCount: 0,
    addNotification: (notification) => set((state) => {
        // Avoid duplicates
        if (state.notifications.some(n => n.id === notification.id)) {
            return state;
        }
        return {
            notifications: [notification, ...state.notifications],
            unreadCount: state.unreadCount + 1
        };
    }),
    markAsRead: (id) => set((state) => {
        const notifs = state.notifications.map(n => 
            n.id === id && !n.read_at ? { ...n, read_at: new Date().toISOString() } : n
        );
        return {
            notifications: notifs,
            unreadCount: Math.max(0, state.unreadCount - 1)
        };
    }),
    markAllAsRead: () => set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, read_at: n.read_at || new Date().toISOString() })),
        unreadCount: 0
    })),
    setNotifications: (notifications) => set({ 
        notifications, 
        unreadCount: notifications.filter(n => !n.read_at).length 
    }),
    clear: () => set({ notifications: [], unreadCount: 0 })
}));
