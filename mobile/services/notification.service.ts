import api from './api';

export const notificationService = {
  async getNotifications(cursor?: string) {
    const params = cursor ? `?cursor=${cursor}` : '';
    const response = await api.get(`/notifications${params}`);
    return response.data.data;
  },
  
  async getUnreadCount(): Promise<number> {
    const response = await api.get('/notifications/unread-count');
    return response.data.data.count;
  },
  
  async markAllAsRead(): Promise<void> {
    await api.put('/notifications/read-all');
  },
};

// Dummy push notification functions for later phases
export const configureNotifications = () => {};
export const registerForPushNotifications = async () => {};
export const addNotificationListeners = (router: any, queryClient: any) => {
  return { remove: () => {} };
};
