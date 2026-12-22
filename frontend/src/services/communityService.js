import api from './api';

let communitySyncChannel;

const getCommunitySyncChannel = () => {
    if (typeof BroadcastChannel === 'undefined') return null;
    if (!communitySyncChannel) {
        communitySyncChannel = new BroadcastChannel('gourmetai-community-sync');
    }
    return communitySyncChannel;
};

export const communityApi = {
    getFeed: (params) => api.get('/community/feed', { params }),
    createPost: (data) => api.post('/community/posts', data),
    getPost: (id) => api.get(`/community/posts/${id}`),
    updatePost: (id, data) => api.put(`/community/posts/${id}`, data),
    deletePost: (id) => api.delete(`/community/posts/${id}`),
    toggleLike: (id) => api.post(`/community/posts/${id}/like`, {}),
    toggleSave: (id) => api.post(`/community/posts/${id}/save`, {}),
    importPost: (id) => api.post(`/community/posts/${id}/import`, {}),
    getComments: (id, params) => api.get(`/community/posts/${id}/comments`, { params }),
    addComment: (id, data) => api.post(`/community/posts/${id}/comments`, data),
    updateComment: (id, data) => api.put(`/community/comments/${id}`, data),
    deleteComment: (id) => api.delete(`/community/comments/${id}`),
    getCooks: (params) => api.get('/community/cooks', { params }),
    getCook: (id) => api.get(`/community/cooks/${id}`),
    connect: (id, data = {}) => api.post(`/community/cooks/${id}/connect`, data),
    respondConnection: (id, action) => api.patch(`/community/connections/${id}/respond`, { action }),
    removeConnection: (id) => api.delete(`/community/connections/${id}`),
    getConnections: (params) => api.get('/community/connections', { params }),
    getNotifications: (params) => api.get('/notifications', { params }),
    getUnreadCount: () => api.get('/notifications/unread-count'),
    markNotificationRead: (id) => api.post(`/notifications/${id}/read`, {}),
    markAllNotificationsRead: () => api.post('/notifications/read-all', {}),
    getConversations: () => api.get('/messages/conversations'),
    getMessages: (conversationId, params) => api.get(`/messages/${conversationId}`, { params }),
    sendMessage: (userId, body) => api.post(`/messages/${userId}`, { body }),
    markMessagesRead: (conversationId) => api.post(`/messages/${conversationId}/read`, {}),
    blockCook: (id) => api.post(`/community/cooks/${id}/block`, {}),
    unblockCook: (id) => api.delete(`/community/cooks/${id}/block`)
};

export const notifyBellRefresh = () => {
    window.dispatchEvent(new Event('notifications:refresh'));
    getCommunitySyncChannel()?.postMessage({ type: 'notifications:refresh' });
};

export const notifyMessagesRefresh = () => {
    window.dispatchEvent(new Event('messages:refresh'));
    getCommunitySyncChannel()?.postMessage({ type: 'messages:refresh' });
};

export const subscribeCommunitySync = (listener) => {
    const channel = getCommunitySyncChannel();
    if (!channel) return () => {};
    const handleMessage = (event) => listener(event.data?.type);
    channel.addEventListener('message', handleMessage);
    return () => channel.removeEventListener('message', handleMessage);
};

export default communityApi;
