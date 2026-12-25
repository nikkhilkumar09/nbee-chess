import api from './api';

export const getDashboardStats = (from, to) =>
  api
    .get('/dashboard', { params: { ...(from && { from }), ...(to && { to }) } })
    .then((res) => res.data);
