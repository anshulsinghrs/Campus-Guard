import axios from 'axios';
import { demoStore, DEMO_BUILDINGS } from './demo.js';
import { buildInstagramDemoFeed } from './instagram.js';

// Campus Guard API client.
//
// Resolution order for the API base URL: runtime override (public/config.js)
// wins over the build-time VITE_API_URL so a deployed site can be re-pointed
// at a different backend by editing one static file — no rebuild required.
const runtimeApiUrl =
  typeof window !== 'undefined' &&
  window.__CAMPUS_GUARD_CONFIG__ &&
  window.__CAMPUS_GUARD_CONFIG__.apiUrl;
const configuredApiUrl = runtimeApiUrl || import.meta.env.VITE_API_URL || '';
export const baseURL = configuredApiUrl;

const api = axios.create({ baseURL: `${baseURL}/api` });

// Attach JWT on every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cg-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---------------------------------------------------------------------------
// Demo fallback: when no backend is reachable (e.g. the GitHub Pages
// frontend-only deploy), read/write calls fall back to an in-memory demo
// store so the app is fully populated. A configured backend always wins.
// ---------------------------------------------------------------------------
const DEMO_TOKEN = 'cg-demo-token';
const DEMO_USER = {
  id: 'demo-user',
  name: 'Demo User',
  email: 'demo@campusguard.in',
  role: 'admin',
  hall: 'Nehru Hall',
  department: 'CSE',
  avatarColor: '#4f46e5',
  isAdmin: true,
  emailVerified: true,
};

// Demo mode activates when:
//   - the URL carries ?demo=1 (explicit override, handy for local testing), OR
//   - there's no configured backend and we're on a known static host
//     (github.io / pages.dev / netlify) — go straight to demo, no failed
//     request first.
// Otherwise it also activates lazily the first time a live request fails or
// returns HTML instead of JSON (see guard()).
const _forceDemo =
  typeof window !== 'undefined' && /(?:[?&])demo=1(?:&|$)/.test(window.location.search);
let demoMode =
  _forceDemo ||
  (!configuredApiUrl &&
    typeof window !== 'undefined' &&
    /\.github\.io$|\.pages\.dev$|\.netlify\.app$/.test(window.location.hostname));

export const isDemoMode = () => demoMode;

function shouldFallback(err) {
  if (!err.response) return true; // network / DNS / CORS — backend unreachable
  return [404, 405, 501, 502, 503].includes(err.response.status);
}

async function guard(realFn, demoFn) {
  if (demoMode) return demoFn();
  try {
    const data = await realFn();
    // A static host with an SPA fallback returns 200 + HTML for /api/* — if
    // we got a string back instead of JSON, there's no real backend.
    if (typeof data === 'string') {
      demoMode = true;
      return demoFn();
    }
    return data;
  } catch (err) {
    if (shouldFallback(err)) {
      demoMode = true;
      return demoFn();
    }
    throw err;
  }
}

// Convert a FormData (or plain object) create payload to a plain object.
function toObj(body) {
  if (body instanceof FormData) {
    const o = {};
    for (const [k, v] of body.entries()) if (!(v instanceof File)) o[k] = v;
    return o;
  }
  return body || {};
}

// ---------- Deployment config ----------
export const fetchConfig = () =>
  guard(
    () => api.get('/config').then((r) => r.data),
    () => ({ app: 'Campus Guard', campus: 'IIT Kharagpur', center: { lat: 22.319, lng: 87.3091, zoom: 15 } })
  );

// ---------- Posts (unified) ----------
export const fetchPosts = (params = {}) =>
  guard(() => api.get('/posts', { params }).then((r) => r.data), () => demoStore.list(params));
export const fetchPost = (id) =>
  guard(() => api.get(`/posts/${id}`).then((r) => r.data), () => demoStore.get(id));
export const createPost = (formData) =>
  guard(
    () => api.post('/posts', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
    () => demoStore.create(toObj(formData))
  );
export const updatePost = (id, formData) =>
  guard(
    () => api.put(`/posts/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
    () => demoStore.get(id)
  );
export const deletePost = (id) =>
  guard(() => api.delete(`/posts/${id}`).then((r) => r.data), () => ({ ok: true }));
export const setPostStatus = (id, status) =>
  guard(() => api.patch(`/posts/${id}/status`, { status }).then((r) => r.data), () => ({ ...demoStore.get(id), status }));
export const addComment = (id, text) =>
  guard(
    () => api.post(`/posts/${id}/comments`, { text }).then((r) => r.data),
    () => ({ authorName: DEMO_USER.name, text, createdAt: new Date().toISOString() })
  );
export const toggleBookmark = (id) =>
  guard(() => api.post(`/posts/${id}/bookmark`).then((r) => r.data), () => ({ bookmarked: true, bookmarkCount: 1 }));
export const toggleUpvote = (id) =>
  guard(() => api.post(`/posts/${id}/upvote`).then((r) => r.data), () => ({ upvoted: true, upvoteCount: 1 }));

// ---------- Type-specific views ----------
export const fetchEvents = (params = {}) =>
  guard(() => api.get('/events', { params }).then((r) => r.data), () => demoStore.list({ ...params, type: 'event' }));
export const createEvent = (formData) =>
  guard(
    () => api.post('/events', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
    () => demoStore.create({ ...toObj(formData), type: 'event' })
  );
export const fetchNotices = (params = {}) =>
  guard(() => api.get('/notices', { params }).then((r) => r.data), () => demoStore.list({ ...params, type: 'notice' }));
export const createNotice = (formData) =>
  guard(
    () => api.post('/notices', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
    () => demoStore.create({ ...toObj(formData), type: 'notice' })
  );
export const fetchLostFound = (params = {}) =>
  guard(() => api.get('/lost-found', { params }).then((r) => r.data), () => demoStore.list({ ...params, type: 'lost_found' }));
export const createLostFound = (formData) =>
  guard(
    () => api.post('/lost-found', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
    () => demoStore.create({ ...toObj(formData), type: 'lost_found' })
  );

// ---------- TSG Instagram activity feed ----------
// Live posts come from the backend (Instagram Graph API); the demo fallback
// serves a curated TSG feed so the map + feed page are populated offline.
export const fetchInstagram = () =>
  guard(() => api.get('/instagram/feed').then((r) => r.data), () => buildInstagramDemoFeed());

// ---------- Dashboard / analytics ----------
export const fetchSummary = () =>
  guard(() => api.get('/posts/stats/summary').then((r) => r.data), () => demoStore.summary());
export const fetchAnalytics = () =>
  guard(() => api.get('/posts/analytics').then((r) => r.data), () => demoStore.analytics());

// ---------- Campus reference data ----------
export const fetchBuildings = (params = {}) =>
  guard(() => api.get('/campus/buildings', { params }).then((r) => r.data), () => ({ buildings: DEMO_BUILDINGS }));
export const fetchDepartments = () =>
  guard(() => api.get('/campus/departments').then((r) => r.data), () => ({ departments: DEMO_BUILDINGS.filter((b) => b.kind === 'department') }));
export const campusSearch = (q) =>
  guard(() => api.get('/campus/search', { params: { q } }).then((r) => r.data), () => demoStore.searchBuildings(q));

// ---------- Auth ----------
export const register = (data) =>
  guard(
    () => api.post('/auth/register', data).then((r) => r.data),
    () => ({ token: DEMO_TOKEN, user: { ...DEMO_USER, name: data.name || DEMO_USER.name, role: data.role || 'student', isAdmin: true } })
  );
export const login = (data) =>
  guard(
    () => api.post('/auth/login', data).then((r) => r.data),
    () => ({ token: DEMO_TOKEN, user: { ...DEMO_USER, email: data.email || DEMO_USER.email } })
  );
export const me = () =>
  guard(() => api.get('/auth/me').then((r) => r.data), () => DEMO_USER);
export const updateProfile = (data) =>
  guard(() => api.patch('/auth/me', data).then((r) => r.data), () => ({ ...DEMO_USER, ...data }));

// ---------- Admin ----------
export const adminStats = () =>
  guard(() => api.get('/admin/stats').then((r) => r.data), () => {
    const a = demoStore.analytics();
    const total = demoStore.list().count;
    return { total, users: 6, pending: 0, byType: [], byStatus: a.byStatus };
  });
export const adminListPosts = (params = {}) =>
  guard(() => api.get('/admin/posts', { params }).then((r) => r.data), () => demoStore.list(params));
export const adminApprove = (id) =>
  guard(() => api.patch(`/admin/posts/${id}/approve`).then((r) => r.data), () => demoStore.get(id));
export const adminSetStatus = (id, status) =>
  guard(() => api.patch(`/admin/posts/${id}/status`, { status }).then((r) => r.data), () => ({ ...demoStore.get(id), status }));
export const adminDeletePost = (id) =>
  guard(() => api.delete(`/admin/posts/${id}`).then((r) => r.data), () => ({ ok: true }));
export const adminListUsers = () =>
  guard(() => api.get('/admin/users').then((r) => r.data), () => ({
    users: [
      { _id: 'u1', name: 'Campus Administrator', email: 'admin@campusguard.in', role: 'superadmin', department: 'Administration' },
      { _id: 'u2', name: 'Security Control Room', email: 'security@campusguard.in', role: 'security', hall: 'Security Section' },
      { _id: 'u3', name: 'Aarav Sharma', email: 'aarav@kgpian.iitkgp.ac.in', role: 'student', hall: 'Nehru Hall' },
      { _id: 'u4', name: 'Priya Verma', email: 'priya@kgpian.iitkgp.ac.in', role: 'student', hall: 'SNVH' },
      { _id: 'u5', name: 'Dr. Ramesh Iyer', email: 'ramesh@iitkgp.ac.in', role: 'faculty', department: 'Mechanical' },
      { _id: 'u6', name: 'Technology Robotix Society', email: 'robotix@kgpian.iitkgp.ac.in', role: 'club' },
    ],
  }));
export const adminSetRole = (id, role) =>
  guard(() => api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data), () => ({ _id: id, role }));

// Authenticated export — blob download; in demo mode exports the demo data.
export const adminDownloadExport = async (format = 'json') => {
  let blob;
  if (demoMode) {
    blob = new Blob([JSON.stringify(demoStore.list().posts, null, 2)], { type: 'application/json' });
  } else {
    try {
      const res = await api.get('/admin/export', { params: { format }, responseType: 'blob' });
      blob = res.data;
    } catch {
      blob = new Blob([JSON.stringify(demoStore.list().posts, null, 2)], { type: 'application/json' });
    }
  }
  const url = URL.createObjectURL(blob);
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
