# Urban Mobility → Campus Guard — Transformation Log

This document records the major changes made to transform the existing
**Urban Mobility (AlertCycle / PathGuard)** road-safety platform into
**Campus Guard**, a unified campus information, incident-reporting and
community-engagement platform for IIT Kharagpur.

The guiding principle was **maximum reuse**: the stack, infrastructure and
proven patterns were kept and refactored rather than rewritten.

## Stack decisions

| Aspect      | Decision |
|-------------|----------|
| Backend     | **Kept** Node.js/Express + MongoDB (the brief lists FastAPI/PostgreSQL as ideal, but its stronger, repeated instruction is to *reuse and not rewrite*; the existing auth/upload/socket/geo infra maps directly onto Campus Guard). |
| Frontend    | **Kept** React + Vite + Leaflet + React Router + Axios. |
| Styling     | **Kept** the custom CSS design-system approach (`data-theme` light/dark), rewritten for the new UI with glassmorphism. |
| Maps        | **Kept** OpenStreetMap + Leaflet + markercluster + heat. |
| Auth        | **Kept** JWT + bcrypt. |

## Data model

- **New `CampusPost` model** (`server/models/CampusPost.js`) — one generalized
  collection with a `type` discriminator (`incident`, `event`, `notice`,
  `lost_found`, `maintenance`), replacing the road-safety `Incident` model and
  its large module-specific taxonomy. Reuses the GeoJSON Point + `2dsphere`
  pattern, `lat/lng` virtuals, image fields and moderation fields.
- **New `Building` and `Department` models** — IIT KGP halls, departments,
  landmarks and gates for search and the location picker.
- **`User` model refactored** — mobility-mode fields replaced by campus
  `role` (`student/faculty/club/security/admin/superadmin`), `hall`,
  `department`, `rollNumber`. JWT/bcrypt/verification machinery reused.
- A derived **`layer`** (safety/infrastructure/construction/events/notices/
  lost_found/community) is stamped on every post and drives map colours +
  toggles.

## Backend

- **New** `controllers/postController.js` — unified CRUD, filtering,
  comments, bookmarks, upvotes, status workflow, dashboard summary and
  analytics aggregations.
- **New routes**: `posts`, `events`, `notices`, `lostfound`, `campus`
  (type-specific routers are thin wrappers over the shared controller).
- **`adminController` / `routes/admin`** refactored to operate on
  `CampusPost` + user management + JSON/GeoJSON/CSV export.
- **`middleware/auth.js`** extended with a campus-role admin gate and a
  generic `requireRole()`.
- **`authController`** simplified to log users in immediately (email
  verification behind `REQUIRE_EMAIL_VERIFY`, off by default).
- **`server.js`** rebranded and remounted on the new routes; Socket.IO now
  emits `post:new` / `post:update`.
- **`config/config route`** now returns the campus map centre.
- **New `seed.js`** with realistic IIT Kharagpur data (18 buildings, 6
  departments, 6 demo users across roles, 30+ posts spanning every layer).
- **Removed** road-safety-specific files: `Incident`/`Infrastructure`
  models, their controllers/routes, the Python analytics client, PII/crisis
  services, v3/v4 migration scripts and old schema tests.
- **New test** `test/campuspost.test.js` (layer-derivation unit tests).

## Frontend

- **New** `config/campus.js` — single source of truth for the map centre,
  layers/colours, category taxonomy, status/priority metadata and helpers.
- **Routing** — introduced `react-router` pages: Home, Map, Report, Events,
  Notice Board, Lost & Found, Dashboard, Profile, Admin, Analytics.
- **Contexts** — `PostContext` (replaces `IncidentContext`), `AuthContext`
  (roles), new `ThemeContext` and `UIContext`.
- **`MapView`** refactored: per-layer marker clusters, spec-mandated marker
  colours, richer popups (image/status/reporter), campus click-to-report
  (road-snapping removed).
- **New components**: `Sidebar` (layer toggles + filters), `ReportForm`,
  `EventForm`, `NoticeForm`, `LostFoundForm`, `LocationPickerMap`,
  `ImageUpload`, `PostDetail`, `PostCard`, `StatCard`, `Charts` (dependency-
  free SVG), `AuthModal`, `SearchBar` (campus search), `Badge`, `Avatar`,
  `Modal`, `Toast`, `EmptyState`.
- **`index.css`** rewritten as the Campus Guard design system (glassmorphism,
  light/dark, responsive) using the same theming philosophy as before.
- **Removed** all road-safety module forms, the incident detail/pickers and
  the road-safety utilities.

## Deployment / docs

- `docker-compose.yml`, `render.yaml`, `.env.example` (×3) and the client
  `Dockerfile` rebranded; the Python analytics service was dropped.
- Docs replaced with Campus Guard `ARCHITECTURE.md`, `API.md`,
  `DEPLOYMENT.md` and this transformation log.

## Marker colour legend (per spec)

Safety → red · Infrastructure → blue · Events → green · Construction →
orange · Lost & Found → purple · Notices → yellow · Community → teal.
