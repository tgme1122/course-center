import { Notification } from '../../types';

const STORAGE_KEY = 'course_center_notifications_v1';

function readAll(): Notification[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Notification[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(items: Notification[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export const notificationsService = {
  getAll: async (): Promise<Notification[]> => {
    // Backend doesn't expose notifications yet; keep UI working with local storage.
    return readAll();
  },

  markAsRead: async (id: string): Promise<void> => {
    const items = readAll();
    writeAll(items.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  },

  markAllAsRead: async (): Promise<void> => {
    const items = readAll();
    writeAll(items.map((n) => ({ ...n, is_read: true })));
  },

  delete: async (id: string): Promise<void> => {
    const items = readAll();
    writeAll(items.filter((n) => n.id !== id));
  },
};
