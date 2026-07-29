// Runtime configuration for the Campus Guard frontend.
//
// This file ships as static content next to index.html. You can edit it
// AFTER deploy to point the frontend at a different backend without
// rebuilding the bundle.
//
// Resolution order for the API base URL (first non-empty wins):
//   1. window.__CAMPUS_GUARD_CONFIG__.apiUrl  (this file, runtime override)
//   2. import.meta.env.VITE_API_URL           (baked at build time)
//   3. ''                                      (same-origin / dev proxy)
//
// Leave apiUrl empty to use the Vite dev proxy locally (http://localhost:5000)
// or a same-origin deployment. Set it to your API URL for split hosting, e.g.
//   window.__CAMPUS_GUARD_CONFIG__ = { apiUrl: 'https://campus-guard-api.onrender.com' };
window.__CAMPUS_GUARD_CONFIG__ = {
  apiUrl: "",
};
