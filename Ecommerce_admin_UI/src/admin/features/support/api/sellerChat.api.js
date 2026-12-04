import { api } from '@core/api/axiosInstance';

export const sellerChatApi = {
  list: (status) => api.get('/seller-chats', { status }),
  get: (id) => api.get(`/seller-chats/${id}`),
  reply: (id, payload) => api.post(`/seller-chats/${id}/messages`, payload),
  markRead: (id) => api.post(`/seller-chats/${id}/read`, {}),
  agents: () => api.get('/seller-chats/agents'),
  transfer: (id, agentId) => api.post(`/seller-chats/${id}/transfer`, { agentId }),
  close: (id) => api.post(`/seller-chats/${id}/close`, {}),
  /** Uploads one photo as a private chat attachment and returns its storage key. */
  uploadPhoto: (file) => {
    const body = new FormData();
    body.append('purpose', 'CHAT_ATTACHMENT');
    body.append('file', file);
    return api.post('/uploads', body).then((res) => res.data.key);
  },
};

export const sellerChatKeys = {
  all: ['support', 'seller-chats'],
  list: (status) => ['support', 'seller-chats', 'list', status],
  detail: (id) => ['support', 'seller-chats', 'detail', id],
  agents: ['support', 'seller-chats', 'agents'],
};
