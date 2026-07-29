# Campus Guard — Architecture

Campus Guard is a single-page React app backed by an Express + MongoDB API,
with an interactive Leaflet map as the centre of the experience. It was
**refactored from the Urban Mobility (AlertCycle/PathGuard) safety platform**,
reusing its authentication, image-upload, real-time and mapping infrastructure.

## High-level

```
┌────────────────────┐        HTTPS / WebSocket        ┌────────────────────┐
│   React + Vite      │  ─────────────────────────────▶ │  Express API        │
│   (client/)         │      /api/*  +  socket.io        │  (server/)          │
│                     │                                  │                     │
│  • Leaflet map      │ ◀───────────────────────────────│  • JWT auth         │
│  • Context stores   │        post:new / post:update    │  • Multer + sharp   │
│  • Custom CSS UI     │                                  │  • Socket.IO        │
└────────────────────┘                                  └─────────┬──────────┘
                                                                   │ Mongoose
                                                          ┌────────▼──────────┐
                                                          │   MongoDB          │
                                                          │  CampusPost        │
                                                          │  User, Building,   │
                                                          │  Department        │
                                                          └────────────────────┘
```

## The unified data model

The core design decision (from the brief) is a **single generalized
`CampusPost` collection** instead of separate models per feature. Every
record carries a `type` discriminator:

| type          | Feature            | Notable fields                                   |
|---------------|--------------------|--------------------------------------------------|
| `incident`    | Report an issue    | `category`, `priority`, `status`, `location`     |
| `maintenance` | Construction/works | same as incident                                 |
| `event`       | Events             | `organizer`, `eventDate`, `venue`, `registrationLink` |
| `notice`      | Notice board       | `priority`, `validUntil` (staff-only create)     |
| `lost_found`  | Lost & Found       | `lostType` (lost/found), `contactInfo`           |

A derived `layer` field (`safety`, `infrastructure`, `construction`,
`events`, `notices`, `lost_found`, `community`) is stamped on every post by
`deriveLayer()` in `server/models/CampusPost.js` and mirrored on the client
in `client/src/config/campus.js`. The layer drives both the map toggles and
the marker colours.

Location is a **GeoJSON Point** (`[lng, lat]`) with a `2dsphere` index, so
"near me" queries and future spatial analytics work out of the box.

## Frontend structure

```
client/src/
  config/campus.js      # taxonomy: layers, colours, categories, helpers
  context/              # AuthContext, PostContext, ThemeContext, UIContext
  services/             # api.js (axios), socket.js
  components/           # Navbar, MapView, Sidebar, PostDetail, forms, cards…
  pages/                # Home, Map, Report, Events, Notices, LostFound,
                        #   Dashboard, Profile, Admin, Analytics
  utils/                # format helpers
```

State is held in React context:

- **PostContext** — the map data store. Loads posts, holds layer toggles and
  filters, derives `visiblePosts`, and subscribes to Socket.IO for live
  updates.
- **AuthContext** — JWT session + current user (with campus role).
- **ThemeContext** — light/dark, persisted to `localStorage`.
- **UIContext** — opens the auth modal and raises toasts app-wide.

## Backend structure

```
server/
  models/       CampusPost, User, Building, Department
  controllers/  postController, adminController, authController
  routes/       posts, events, notices, lostfound, campus, auth, admin, config
  middleware/   auth (JWT + role gate), upload (multer + sharp), errorHandler
  config/db.js  Mongoose connection with retry/backoff
  seed.js       IIT Kharagpur demo data
```

The type-specific routers (`events`, `notices`, `lostfound`) are thin
wrappers that inject a default `type` and delegate to the shared
`postController`, so there is exactly one implementation of list/create.

## Real-time

On every create/update/status change the API emits `post:new` /
`post:update` over Socket.IO. `PostContext` listens and performs a light
reload, so a report submitted on one device appears on every open map within
seconds.

## Reused from Urban Mobility

- JWT auth (`bcryptjs` + `jsonwebtoken`), the `protect`/`optionalAuth`
  middleware, and email-verification scaffolding.
- Image pipeline: `multer` disk storage + `sharp` re-encode (strips EXIF/GPS)
  and thumbnail generation.
- Leaflet map with `leaflet.markercluster` clustering and `leaflet.heat`.
- Socket.IO wiring and CORS origin matching.
- The custom-CSS theming approach (`data-theme` on `<html>`).
