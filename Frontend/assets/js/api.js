/* ============================================================
   StudyShare — API Layer (Axios-based)
   All HTTP calls go through this module.
   Base URL: http://localhost:5000/api
   Auth: JWT Bearer token from localStorage (via Auth.getToken())
   ─────────────────────────────────────────────────────────────
   LOAD ORDER: auth.js → api.js
   Auth must be available before this module initializes so
   the request interceptor can call Auth.getToken().
   ============================================================ */

const API = (() => {
  const BASE_URL = 'http://localhost:5000/api';

  /* ── Axios instance ── */
  const http = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
  });

  /* ── Token refresh state (prevents concurrent refresh calls) ── */
  let isRefreshing = false;
  let refreshQueue = [];

  function processQueue(error, token = null) {
    refreshQueue.forEach(({ resolve, reject }) => {
      if (error) reject(error);
      else resolve(token);
    });
    refreshQueue = [];
  }

  /* ── Request interceptor: attach JWT ── */
  http.interceptors.request.use((config) => {
    const token = Auth.getToken();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  }, (error) => Promise.reject(error));

  /* ── Response interceptor: unwrap data, handle errors ── */
  http.interceptors.response.use(
    (response) => response.data,
    async (error) => {
      const originalRequest = error.config;

      if (error.response) {
        const status  = error.response.status;
        const message = error.response.data?.message
          || (typeof error.response.data === 'string' ? error.response.data : null)
          || `Server error (${status})`;

        /* ── 401: attempt token refresh before logging out ── */
        if (status === 401 && !originalRequest._retry) {
          if (isRefreshing) {
            // Queue this request until the refresh completes
            return new Promise((resolve, reject) => {
              refreshQueue.push({ resolve, reject });
            }).then((newToken) => {
              originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
              return http(originalRequest);
            });
          }

          originalRequest._retry = true;
          isRefreshing = true;

          try {
            const currentToken = Auth.getToken();
            if (!currentToken) throw new Error('No token');

            const refreshResp = await axios.post(`${BASE_URL}/auth/refresh`, { token: currentToken });
            const newToken = refreshResp.data?.token;

            if (!newToken) throw new Error('No token in refresh response');

            Auth.setToken(newToken);
            if (refreshResp.data?.user) Auth.setUser(refreshResp.data.user);

            processQueue(null, newToken);

            originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
            return http(originalRequest);
          } catch (refreshErr) {
            processQueue(refreshErr);
            Auth.clear();
            window.location.href = 'login.html?session=expired';
            return Promise.reject(new Error('Session expired. Please log in again.'));
          } finally {
            isRefreshing = false;
          }
        }

        /* ── Other 401 (retry already failed) ── */
        if (status === 401) {
          Auth.clear();
          window.location.href = 'login.html?session=expired';
          return Promise.reject(new Error('Session expired. Please log in again.'));
        }

        if (status === 403) {
          return Promise.reject(new Error('You do not have permission to perform this action.'));
        }

        if (status === 404) {
          return Promise.reject(new Error('Resource not found.'));
        }

        return Promise.reject(new Error(message));
      }

      if (error.code === 'ECONNABORTED') {
        return Promise.reject(new Error('Request timed out. Is the backend running?'));
      }

      if (!error.response) {
        return Promise.reject(new Error('Cannot connect to server. Make sure the Flask backend is running on port 5000.'));
      }

      return Promise.reject(error);
    }
  );

  /* ── Auth Endpoints ── */
  const auth = {
    register: (data)     => http.post('/auth/register', data),
    login:    (data)     => http.post('/auth/login', data),
    me:       ()         => http.get('/auth/me'),
    refresh:  (token)    => http.post('/auth/refresh', { token }),
    logout:   ()         => http.post('/auth/logout'),
  };

  /* ── User Endpoints ── */
  const users = {
    getById:      (id)       => http.get(`/users/${id}`),
    update:       (id, data) => http.put(`/users/${id}`, data),
    uploadAvatar: (id, fd)   => http.post(`/users/${id}/avatar`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
    changePassword: (id, data) => http.put(`/users/${id}/password`, data),
    stats:          (id)       => http.get(`/users/${id}/stats`),
    deleteAccount:  (id)       => http.delete(`/users/${id}`),
  };

  /* ── Resource Endpoints ── */
  const resources = {
    /**
     * List resources with optional filters.
     * @param {Object} params - { q, subject, type, year, college, sort, page, size, uploaderId }
     */
    list: (params = {}) => {
      const cleaned = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== '' && v != null)
      );
      return http.get('/resources', { params: cleaned });
    },

    upload:   (fd)       => http.post('/resources', fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
    getById:  (id)       => http.get(`/resources/${id}`),
    update:   (id, data) => http.put(`/resources/${id}`, data),
    remove:   (id)       => http.delete(`/resources/${id}`),

    /** Returns the direct download URL (opens in new tab) */
    downloadUrl: (id)    => `${BASE_URL}/resources/${id}/download`,

    trending: (limit = 5) => http.get('/resources/trending', { params: { limit } }),
  };

  /* ── Like Endpoints ── */
  const likes = {
    like:        (resourceId) => http.post(`/resources/${resourceId}/likes`),
    unlike:      (resourceId) => http.delete(`/resources/${resourceId}/likes`),
    count:       (resourceId) => http.get(`/resources/${resourceId}/likes/count`),
    hasLiked:    (resourceId) => http.get(`/resources/${resourceId}/likes/me`),
  };

  /* ── Bookmark Endpoints ── */
  const bookmarks = {
    add:         (resourceId) => http.post('/bookmarks', { resourceId }),
    remove:      (resourceId) => http.delete(`/bookmarks/${resourceId}`),
    list:        ()           => http.get('/bookmarks'),
    hasBookmarked:(resourceId) => http.get(`/bookmarks/${resourceId}/exists`),
  };

  /* ── Comment Endpoints ── */
  const comments = {
    list:   (resourceId)             => http.get(`/resources/${resourceId}/comments`),
    add:    (resourceId, text)       => http.post(`/resources/${resourceId}/comments`, { text }),
    remove: (resourceId, commentId) => http.delete(`/resources/${resourceId}/comments/${commentId}`),
  };

  /* ── Dashboard Endpoints ── */
  const dashboard = {
    stats:     () => http.get('/dashboard/stats'),
    activity:  () => http.get('/dashboard/activity'),
    chartData: (period = 'week') => http.get('/dashboard/chart-data', { params: { period } }),
    trending:  () => http.get('/dashboard/trending'),
  };

  return { auth, users, resources, likes, bookmarks, comments, dashboard };
})();

window.API = API;
