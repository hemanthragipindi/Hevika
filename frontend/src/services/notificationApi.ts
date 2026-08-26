import { api } from './api';

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
  metadata_data: Record<string, any> | null;
  deduplication_key: string | null;
}

export interface WSTicketResponse {
  ticket: string;
}

export interface UnreadCountResponse {
  count: number;
}

export const notificationApi = {
  getWsTicket: async (): Promise<string> => {
    const response = await api.post<WSTicketResponse>('/notifications/ws-ticket');
    return response.data.ticket;
  },

  getNotifications: async (page = 1, pageSize = 20): Promise<Notification[]> => {
    const response = await api.get<Notification[]>('/notifications', {
      params: { page, page_size: pageSize },
    });
    return response.data;
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await api.get<{ count: number }>('/notifications/unread-count');
    return response.data.count;
  },

  markAsRead: async (id: string): Promise<Notification> => {
    const response = await api.patch<Notification>(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async (): Promise<void> => {
    await api.post('/notifications/read-all');
  },
};
