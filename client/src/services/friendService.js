import api from './api';

export const getFriends = () => api.get('/friends').then((res) => res.data);

export const sendFriendRequest = (recipientId) =>
  api.post('/friends/request', { recipientId }).then((res) => res.data);

export const respondFriendRequest = (requestId, action) =>
  api.post('/friends/respond', { requestId, action }).then((res) => res.data);

export const removeFriend = (friendId) =>
  api.delete(`/friends/${friendId}`).then((res) => res.data);

export const withdrawFriendRequest = (requestId) =>
  api.delete(`/friends/request/${requestId}`).then((res) => res.data);
