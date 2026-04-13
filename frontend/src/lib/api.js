import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    
    // ========== AUTO DETECT FORMDATA (BARU) ==========
    // Kalau data adalah FormData, ubah Content-Type
    if (config.data instanceof FormData) {
      config.headers['Content-Type'] = 'multipart/form-data';
    }
    // =================================================
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
  changeRole: (userId, data) => api.put(`/auth/users/${userId}/role`, data), // ⭐ BARU
};

// Tools API
export const toolsAPI = {
  getAll: (params) => api.get('/tools', { params }),
  getOne: (id) => api.get(`/tools/${id}`),
  create: (data) => api.post('/tools', data),
  update: (id, data) => api.put(`/tools/${id}`, data),
  delete: (id) => api.delete(`/tools/${id}`),
};

// Categories API
export const categoriesAPI = {
  getAll: () => api.get('/categories'),
  getOne: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

// ========== RENTALS API (UPDATED) ==========
export const rentalsAPI = {
  getAll: (params) => api.get('/rentals', { params }),
  getOne: (id) => api.get(`/rentals/${id}`),
  
  // ⭐ CREATE - Support FormData untuk upload foto
  create: (data) => api.post('/rentals', data),
  // Catatan: Tidak perlu ubah apapun di sini!
  // Interceptor otomatis detect FormData dan set Content-Type
  
  // ⭐ RETURN - Support FormData untuk upload foto return
  returnRental: (id, data) => api.put(`/rentals/${id}/return`, data),
  // Update: Sekarang bisa terima parameter data (untuk foto return)
  
  getStats: () => api.get('/rentals/stats/all'),
};
// ===========================================

export default api;