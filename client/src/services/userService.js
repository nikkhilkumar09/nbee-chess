import api from './api';

export const getUser = (id) =>
  api.get(`/users/${id}`).then((res) => res.data);

export const updateUser = (id, updates) =>
  api.put(`/users/${id}`, updates).then((res) => res.data);

export const deleteUser = (id) =>
  api.delete(`/users/${id}`).then((res) => res.data);

export const searchUsers = (q) =>
  api.get('/users/search', { params: { q } }).then((res) => res.data);

export const getSuggestedUsers = (page = 1) =>
  api.get('/users/suggestions', { params: { page } }).then((res) => res.data);

export const listUsers = (page = 1, limit = 10) =>
  api.get('/users', { params: { page, limit } }).then((res) => res.data);