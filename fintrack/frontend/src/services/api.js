import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request: attach access token ──────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response: auto-refresh on 401 ─────────────────────────
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      if (error.response?.data?.code === 'TOKEN_EXPIRED') {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          }).then((token) => {
            original.headers.Authorization = `Bearer ${token}`;
            return api(original);
          });
        }

        original._retry = true;
        isRefreshing = true;

        try {
          const refreshToken = localStorage.getItem('refreshToken');
          if (!refreshToken) throw new Error('No refresh token');

          const { data } = await axios.post(
            `${import.meta.env.VITE_API_URL || '/api'}/auth/refresh`,
            { refreshToken }
          );

          const { accessToken, refreshToken: newRefresh } = data.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefresh);

          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          processQueue(null, accessToken);
          original.headers.Authorization = `Bearer ${accessToken}`;
          return api(original);
        } catch (refreshError) {
          processQueue(refreshError, null);
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Typed API helpers ─────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  logout:   (data) => api.post('/auth/logout', data),
  refresh:  (data) => api.post('/auth/refresh', data),
  me:       ()     => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword:  (data)  => api.post('/auth/reset-password', data),
  verifyEmail:    (token) => api.get(`/auth/verify-email/${token}`),
};

export const transactionsAPI = {
  getAll:     (params) => api.get('/transactions', { params }),
  getOne:     (id)     => api.get(`/transactions/${id}`),
  create:     (data)   => api.post('/transactions', data),
  update:     (id, data) => api.put(`/transactions/${id}`, data),
  delete:     (id)     => api.delete(`/transactions/${id}`),
  bulkDelete: (ids)    => api.post('/transactions/bulk-delete', { ids }),
  export:     (params) => api.get('/transactions/export', { params }),
  categories: ()       => api.get('/transactions/categories'),
};

export const budgetsAPI = {
  getAll:  (params) => api.get('/budgets', { params }),
  create:  (data)   => api.post('/budgets', data),
  update:  (id, data) => api.put(`/budgets/${id}`, data),
  delete:  (id)     => api.delete(`/budgets/${id}`),
};

export const debtsAPI = {
  getAll:  ()       => api.get('/debts'),
  create:  (data)   => api.post('/debts', data),
  update:  (id, data) => api.put(`/debts/${id}`, data),
  payEMI:  (id)     => api.post(`/debts/${id}/pay-emi`),
  delete:  (id)     => api.delete(`/debts/${id}`),
};

export const investmentsAPI = {
  getAll:  ()       => api.get('/investments'),
  create:  (data)   => api.post('/investments', data),
  update:  (id, data) => api.put(`/investments/${id}`, data),
  delete:  (id)     => api.delete(`/investments/${id}`),
};

export const goalsAPI = {
  getAll:  ()       => api.get('/goals'),
  create:  (data)   => api.post('/goals', data),
  update:  (id, data) => api.put(`/goals/${id}`, data),
  delete:  (id)     => api.delete(`/goals/${id}`),
};

export const analyticsAPI = {
  dashboard:    (params) => api.get('/analytics/dashboard', { params }),
  monthly:      (params) => api.get('/analytics/monthly', { params }),
  netWorth:     ()       => api.get('/analytics/net-worth'),
  cashflow:     (params) => api.get('/analytics/cashflow', { params }),
};

export const usersAPI = {
  getProfile:     ()       => api.get('/users/profile'),
  updateProfile:  (data)   => api.put('/users/profile', data),
  changePassword: (data)   => api.put('/users/change-password', data),
  deleteAccount:  (data)   => api.delete('/users/account', { data }),
};
