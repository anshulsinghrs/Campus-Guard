import axios from 'axios';

// Campus Guard API client.
//
// Resolution order for the API base URL: runtime override (public/config.js)
// wins over the build-time VITE_API_URL so a deployed site can be re-pointed
// at a different backend by editing one static file — no rebuild required.
const runtimeApiUrl =
  typeof window !== 'undefined' &&
  window.__CAMPUS_GUARD_CONFIG__ &&
  window.__CAMPUS_GUARD_CONFIG__.apiUrl;
export const baseURL = runtimeApiUrl || import.meta.env.VITE_API_URL || '';

const api = axios.create({ baseURL: `${baseURL}/api` });

// Attach JWT on every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cg-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---------- Deployment config ----------
export const fetchConfig = () => api.get('/config').then((r) => r.data);

// ---------- Posts (unified) ----------
export const fetchPosts = (params = {}) =>
  api.get('/posts', { params }).then((r) => r.data);
export const fetchPost = (id) => api.get(`/posts/${id}`).then((r) => r.data);
export const createPost = (formData) =>
  api
    .post('/posts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);
export const updatePost = (id, formData) =>
  api
    .put(`/posts/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);
export const deletePost = (id) => api.delete(`/posts/${id}`).then((r) => r.data);
export const setPostStatus = (id, status) =>
  api.patch(`/posts/${id}/status`, { status }).then((r) => r.data);
export const addComment = (id, text) =>
  api.post(`/posts/${id}/comments`, { text }).then((r) => r.data);
export const toggleBookmark = (id) =>
  api.post(`/posts/${id}/bookmark`).then((r) => r.data);
export const toggleUpvote = (id) =>
  api.post(`/posts/${id}/upvote`).then((r) => r.data);

// ---------- Type-specific views ----------
export const fetchEvents = (params = {}) =>
  api.get('/events', { params }).then((r) => r.data);
export const createEvent = (formData) =>
  api
    .post('/events', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
export const fetchNotices = (params = {}) =>
  api.get('/notices', { params }).then((r) => r.data);
export const createNotice = (formData) =>
  api
    .post('/notices', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
export const fetchLostFound = (params = {}) =>
  api.get('/lost-found', { params }).then((r) => r.data);
export const createLostFound = (formData) =>
  api
    .post('/lost-found', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);

// ---------- Dashboard / analytics ----------
export const fetchSummary = () =>
  api.get('/posts/stats/summary').then((r) => r.data);
export const fetchAnalytics = () => api.get('/posts/analytics').then((r) => r.data);

// ---------- Campus reference data ----------
export const fetchBuildings = (params = {}) =>
  api.get('/campus/buildings', { params }).then((r) => r.data);
export const fetchDepartments = () =>
  api.get('/campus/departments').then((r) => r.data);
export const campusSearch = (q) =>
  api.get('/campus/search', { params: { q } }).then((r) => r.data);

// ---------- Auth ----------
export const register = (data) => api.post('/auth/register', data).then((r) => r.data);
export const login = (data) => api.post('/auth/login', data).then((r) => r.data);
export const me = () => api.get('/auth/me').then((r) => r.data);
export const updateProfile = (data) =>
  api.patch('/auth/me', data).then((r) => r.data);

// ---------- Admin ----------
export const adminStats = () => api.get('/admin/stats').then((r) => r.data);
export const adminListPosts = (params = {}) =>
  api.get('/admin/posts', { params }).then((r) => r.data);
export const adminApprove = (id) =>
  api.patch(`/admin/posts/${id}/approve`).then((r) => r.data);
export const adminSetStatus = (id, status) =>
  api.patch(`/admin/posts/${id}/status`, { status }).then((r) => r.data);
export const adminDeletePost = (id) =>
  api.delete(`/admin/posts/${id}`).then((r) => r.data);
export const adminListUsers = () => api.get('/admin/users').then((r) => r.data);
export const adminSetRole = (id, role) =>
  api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data);

// Authenticated export — fetches as a blob (so the JWT header is sent) and
// triggers a browser download.
export const adminDownloadExport = async (format = 'json') => {
  const res = await api.get('/admin/export', {
    params: { format },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = `campus-guard.${format === 'geojson' ? 'geojson' : format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// ---------- Helpers ----------
export const resolveImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `${baseURL}${url}`;
};

export default api;
