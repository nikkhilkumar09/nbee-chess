import api from './api';

export const getMessages = (friendId) =>
  api.get(`/messages/${friendId}`).then((res) => res.data);
