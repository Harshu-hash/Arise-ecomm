import { api } from '@core/api/axiosInstance';

export const chatApi = {
  get: () => api.get('/support/chat'),
  markRead: () => api.post('/support/chat/read', {}),
  send: (payload) => api.post('/support/chat/messages', payload),
  /** Uploads one photo as a private chat attachment and returns its storage key. */
  uploadPhoto: (file) => {
    const body = new FormData();
    body.append('purpose', 'CHAT_ATTACHMENT');
    body.append('file', file);
    return api.post('/uploads', body).then((res) => res.data.key);
  },
};

export const chatKeys = {
  mine: ['seller', 'support', 'chat'],
};
