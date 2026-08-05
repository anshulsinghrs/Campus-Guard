# 🛡️ Campus Guard

**A unified Campus Information, Incident Reporting & Community Engagement
platform — a real-time digital layer over IIT Kharagpur.**

Campus Guard brings campus reports, events, official notices and lost & found
onto **one interactive, layered map**. Students, faculty, clubs, security and
administration all work from the same live view of what's happening on campus.

> Built for the **IIT Kharagpur Platinum Jubilee Innovation Challenge**,
> transformed from the [Urban Mobility](docs/TRANSFORMATION.md) safety
> platform — reusing its React/Leaflet frontend and Express/MongoDB backend.

### 🔴 Live demo → **https://anshulsinghrs.github.io/Campus-Guard/**

The live site is the frontend hosted on GitHub Pages. With no backend attached
it runs on a bundled **sample IIT KGP dataset** (map, feeds, analytics and even
sign-in all work), so it's fully explorable out of the box. Point it at a real
backend by setting `VITE_API_URL` and the sample data steps aside automatically.

<p align="center">
  <img src="screenshots/home-light.png" alt="Campus Guard — light theme" width="49%" />
  <img src="screenshots/home-dark.png" alt="Campus Guard — dark theme" width="49%" />
</p>
<p align="center">
  <img src="screenshots/analytics.png" alt="Campus Guard — analytics dashboard" width="80%" />
</p>

---

## ✨ Features

- **🗺️ Interactive Campus Map** — the heart of the app. Independently
  toggleable layers, marker clustering, colour-coded pins, rich popups,
  campus search and **click-anywhere-to-report**.
- **🚨 Report an issue** — safety, infrastructure, campus and community
  categories, with photo upload and optional anonymous reporting.
- **🎉 Events** — clubs & departments publish fests, talks, workshops and
  matches; everything shows on the map.
- **📢 Notice Board** — administration & security publish official notices
  (power shutdowns, road closures, emergencies…).
- **🎒 Lost & Found** — report lost or found items and reunite them.
- **📸 TSG on Instagram** — live activity from the
  [Technology Students' Gymkhana](https://www.instagram.com/tsg.iitkharagpur)
  Instagram account, pulled in via the Instagram Graph API and **placed on
  the campus map at its proper venue** — each caption is geocoded to a real
  IIT KGP location (Netaji Auditorium, Tata Sports Complex, the halls…).
- **📊 Dashboard & Analytics** — live KPIs, recent activity, and charts
  (by category, status, monthly trend, hotspots, top reporters).
- **🛡️ Admin console** — moderation, status workflow, user role management
  and data export (JSON / GeoJSON / CSV).
- **🌗 Modern UI** — glassmorphism, light/dark themes, fully responsive,
  real-time updates via Socket.IO.

### Map layers & colours

| Layer | Colour | | Layer | Colour |
|-------|--------|-|-------|--------|
| Incidents (Safety) | 🔴 Red | | Construction | 🟠 Orange |
| Infrastructure | 🔵 Blue | | Lost & Found | 🟣 Purple |
| Events | 🟢 Green | | Notices | 🟡 Yellow |
| Community | 🟢 Teal | | TSG on Instagram | 🌸 Pink |

---

## 🧱 Tech stack

**Frontend:** React · Vite · React Router · React Leaflet (Leaflet) · Axios ·
Socket.IO client · custom CSS design system (light/dark, glassmorphism)

**Backend:** FastAPI-class REST over **Node.js + Express** · MongoDB
(Mongoose, GeoJSON `2dsphere`) · JWT auth · Multer + Sharp (EXIF-stripping
image pipeline) · Socket.IO

**Maps:** OpenStreetMap tiles · Leaflet · markercluster · heat

> **Why Node/Express + MongoDB?** The brief lists FastAPI/PostgreSQL as the
> ideal stack but repeatedly stresses *reuse over rewrite*. The existing
> Urban Mobility backend already provided auth, uploads, real-time and
> geospatial querying — refactoring it was the higher-value path. See
> [`docs/TRANSFORMATION.md`](docs/TRANSFORMATION.md).

---

## 🚀 Quick start

```bash
# 1) Backend
cd server
cp .env.example .env          # set MONGO_URI + JWT_SECRET
npm install
npm run seed                  # load IIT KGP demo data
npm run dev                   # → http://localhost:5000

# 2) Frontend (new terminal)
cd client
npm install
npm run dev                   # → http://localhost:5173
```

Or run the whole stack with Docker:

```bash
docker compose up --build     # → http://localhost:8080
```

**Demo accounts** (password `password123`):

| Email | Role |
|-------|------|
| `admin@campusguard.in` | Super Admin |
| `security@campusguard.in` | Security |
| `aarav@kgpian.iitkgp.ac.in` | Student |

### 📸 Connecting the live TSG Instagram feed

The **TSG Feed** page and the map's *TSG on Instagram* layer show a curated
sample of TSG activity out of the box. To stream **live** posts, give the
backend an Instagram Graph API token (in `server/.env`):

```bash
INSTAGRAM_ACCESS_TOKEN=<long-lived Graph API token>
INSTAGRAM_USER_ID=me            # or a specific IG user id
INSTAGRAM_HANDLE=tsg.iitkharagpur
```

The server fetches recent media (`GET /api/instagram/feed`, cached 15 min),
geocodes each caption to a campus venue, and the frontend drops a 📸 pin at
that location. Instagram only exposes a token owner's *own* media, so use the
TSG account's token. With no token set, the endpoint reports
`configured: false` and the app falls back to the sample feed.

---

## 📁 Project structure

```
campus-guard/
├── client/                     # React + Vite frontend
│   └── src/
│       ├── config/campus.js    # taxonomy: layers, colours, categories
│       ├── context/            # Auth, Post, Theme, UI providers
│       ├── services/           # api.js (axios), socket.js, instagram.js (TSG feed)
│       ├── components/         # Navbar, MapView, Sidebar, forms, cards…
│       ├── pages/              # Home, Map, Report, Events, Notices, LostFound,
│       │                       #   TSG Feed, Dashboard, Profile, Admin, Analytics
│       └── utils/
└── server/                     # Express + MongoDB API
    ├── models/                 # CampusPost, User, Building, Department
    ├── controllers/            # postController, adminController, authController
    ├── services/               # email, instagram (Graph API + venue geocoder)
    ├── routes/                 # posts, events, notices, lostfound, campus,
    │                           #   instagram, auth, admin
    ├── middleware/             # auth (JWT + roles), upload (multer+sharp)
    ├── config/db.js            # Mongoose connection
    └── seed.js                 # IIT Kharagpur demo data
```

---

## 🧩 The unified data model

Instead of a model per feature, Campus Guard uses **one generalized
`CampusPost`** collection with a `type` discriminator
(`incident · event · notice · lost_found · maintenance`) and a derived map
`layer`. This keeps the map, dashboard and analytics reading from a single,
consistent shape. Details in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 👥 Roles

`Guest · Student · Faculty · Club · Security · Administration · Super Admin`

- **Students** report issues, publish events, post lost & found, comment,
  bookmark and view everything on the map.
- **Administration / Security** additionally publish notices, moderate and
  resolve reports, manage users, export data and view analytics.

---

## 📚 Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Transformation log (Urban Mobility → Campus Guard)](docs/TRANSFORMATION.md)

---

## 🙏 Credits

Campus Guard reuses and refactors the open-source **Urban Mobility /
AlertCycle** platform. Maps © OpenStreetMap contributors. Built for the
IIT Kharagpur Platinum Jubilee Innovation Challenge.

## 📄 License

MIT
