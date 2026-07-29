# Campus Guard — Deployment

## 1. Local development

Prerequisites: Node 18–20, a running MongoDB (local or Atlas).

```bash
# Backend
cd server
cp .env.example .env          # set MONGO_URI + JWT_SECRET
npm install
npm run seed                  # load IIT KGP demo data (optional)
npm run dev                   # http://localhost:5000

# Frontend (second terminal)
cd client
npm install
npm run dev                   # http://localhost:5173 (proxies /api → :5000)
```

Demo accounts created by the seed (password `password123`):

| Email                       | Role        |
|-----------------------------|-------------|
| `admin@campusguard.in`      | Super Admin |
| `security@campusguard.in`   | Security    |
| `aarav@kgpian.iitkgp.ac.in` | Student     |

## 2. Docker Compose (full stack)

```bash
cp .env.example .env          # optional overrides
docker compose up --build     # client on http://localhost:8080
```

This starts MongoDB, the API, and the nginx-served frontend. Seed data:
`docker compose exec server npm run seed`.

## 3. Split hosting (Render + Vercel/Pages)

- **API** → Render (see `render.yaml`). Set `MONGO_URI` (Atlas M0) and
  `CLIENT_URL` (your frontend origin) on import.
- **Frontend** → Vercel (`vercel.json`) or GitHub Pages. Set
  `VITE_API_URL` to the Render API origin, or edit `client/public/config.js`
  after deploy (no rebuild needed).

CORS: `CLIENT_URL` on the API accepts a literal origin, a `*.host`
wildcard, or `*` (dev only). It must be set or all cross-origin calls fail.

## 4. Environment variables

See `.env.example`, `server/.env.example`, and `client/.env.example`.
Key server vars: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `ADMIN_EMAILS`,
`REQUIRE_EMAIL_VERIFY`, `CAMPUS_LAT/LNG/ZOOM`. Key client build vars:
`VITE_API_URL`, `VITE_CAMPUS_LAT/LNG/ZOOM`.

## 5. Notes

- Uploaded images live under `server/uploads`. On ephemeral hosts (Render
  Free) this is wiped on redeploy — move to Cloudinary/S3 for durability.
- Email verification is off by default; set `REQUIRE_EMAIL_VERIFY=true` and
  configure SMTP in `server/services/email.js` to enable it.
