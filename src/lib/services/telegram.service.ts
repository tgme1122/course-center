import { api } from '../api';

export interface TelegramStatus {
  connected: boolean;
  notifications_enabled: boolean;
  bot_username: string;
}

export interface TelegramLinkResponse {
  telegram_link: string;
  expires_at: string;
  expires_in_minutes: number;
  instructions: string;
}

export const telegramService = {
  getStatus: async (): Promise<TelegramStatus> => {
    const { data } = await api.get<TelegramStatus>('/telegram/status');
    return data;
  },

  generateLink: async (): Promise<TelegramLinkResponse> => {
    const { data } = await api.post<TelegramLinkResponse>('/telegram/generate-link');
    return data;
  },

  generateLinkForUser: async (userId: string): Promise<TelegramLinkResponse & { user_name: string }> => {
    const { data } = await api.post<TelegramLinkResponse & { user_name: string }>(`/telegram/generate-link-for-user/${userId}`);
    return data;
  },

  disconnect: async (): Promise<void> => {
    await api.post('/telegram/disconnect');
  },

  toggleNotifications: async (enabled: boolean): Promise<boolean> => {
    const { data } = await api.post<{ notifications_enabled: boolean }>(
      `/telegram/toggle-notifications?enabled=${enabled}`
    );
    return data.notifications_enabled;
  },
};
