# Campus Guard — API reference

Base URL: `<host>/api`. All write endpoints that identify a user expect a
`Authorization: Bearer <JWT>` header. Anonymous reports and lost & found are
allowed without a token.

## Auth

| Method | Path                         | Auth | Description                          |
|--------|------------------------------|------|--------------------------------------|
| POST   | `/auth/register`             | —    | Create account (returns JWT + user). Body: `name, email, password, role?, hall?, department?` |
| POST   | `/auth/login`                | —    | Returns `{ token, user }`            |
| GET    | `/auth/me`                   | ✔    | Current user                         |
| PATCH  | `/auth/me`                   | ✔    | Update profile (`name, hall, department, rollNumber`) |

Roles: `student`, `faculty`, `club`, `security`, `admin`, `superadmin`.
Only `student/faculty/club` are self-assignable at signup; elevation is done
by an admin.

## Posts (unified)

| Method | Path                    | Auth   | Description |
|--------|-------------------------|--------|-------------|
| GET    | `/posts`                | opt    | List/filter. Query: `type, category, layer, status, q, from, to, building, department, lostType, near=lat,lng, radius, mine, bookmarked, limit` |
| POST   | `/posts`                | opt    | Create (multipart, `image` optional). Fields incl. `type, category, title, description, latitude, longitude, priority, locationName, isAnonymous` |
| GET    | `/posts/:id`            | opt    | Full post (with comments, populated refs) |
| PUT    | `/posts/:id`            | ✔      | Update (owner or staff) |
| DELETE | `/posts/:id`            | ✔      | Delete (owner or staff) |
| PATCH  | `/posts/:id/status`     | staff  | Set workflow status |
| POST   | `/posts/:id/comments`   | ✔      | Add comment `{ text }` |
| POST   | `/posts/:id/bookmark`   | ✔      | Toggle bookmark |
| POST   | `/posts/:id/upvote`     | ✔      | Toggle upvote |
| GET    | `/posts/stats/summary`  | —      | Dashboard counts |
| GET    | `/posts/analytics`      | —      | Chart aggregations |

Statuses: `open, acknowledged, in_progress, resolved, closed, rejected`.

## Type-specific views (thin wrappers over /posts)

| Method | Path            | Auth   | Notes |
|--------|-----------------|--------|-------|
| GET    | `/events`       | opt    | `type=event` |
| POST   | `/events`       | ✔      | Publish an event |
| GET    | `/notices`      | opt    | `type=notice` |
| POST   | `/notices`      | staff  | Publish an official notice |
| GET    | `/lost-found`   | opt    | `type=lost_found` |
| POST   | `/lost-found`   | opt    | Report a lost/found item (anonymous allowed) |

## Campus reference data

| Method | Path                       | Description |
|--------|----------------------------|-------------|
| GET    | `/campus/buildings?kind=&q=`| Buildings/hostels/landmarks |
| GET    | `/campus/departments`      | Departments |
| GET    | `/campus/search?q=`        | Unified search → `{ results: [{ label, lat, lng, kind }] }` |

## TSG Instagram feed

| Method | Path                    | Auth | Description |
|--------|-------------------------|------|-------------|
| GET    | `/instagram/feed`       | —    | Recent TSG Instagram posts, normalised to the CampusPost shape and geocoded to a campus venue. Query: `refresh=1` bypasses the 15-min cache. |

Returns `{ configured, account: { handle, name, url }, count, posts }`. Each
post carries `_source: "instagram"`, `layer: "instagram"`, a resolved
`locationName`/`location` (GeoJSON), `permalink` and `mediaType`. When
`INSTAGRAM_ACCESS_TOKEN` is unset the response is `{ configured: false,
posts: [] }` and the frontend serves its curated sample feed.

## Admin (all require staff)

| Method | Path                          | Description |
|--------|-------------------------------|-------------|
| GET    | `/admin/stats`                | Totals, pending, by type/status |
| GET    | `/admin/posts`                | All posts (incl. unapproved) |
| PATCH  | `/admin/posts/:id/approve`    | Approve a post |
| PATCH  | `/admin/posts/:id/status`     | Set status |
| DELETE | `/admin/posts/:id`            | Delete |
| GET    | `/admin/users`                | List users |
| PATCH  | `/admin/users/:id/role`       | Change role (admin/superadmin) |
| GET    | `/admin/export?format=json\|geojson\|csv` | Export dataset |

## Misc

| Method | Path             | Description |
|--------|------------------|-------------|
| GET    | `/config`        | App name + campus map centre |
| GET    | `/health`        | Liveness (200 always) |
| GET    | `/health/ready`  | Readiness (503 if DB down) |

## Real-time (Socket.IO)

Server emits `post:new` and `post:update` (payloads carry `{ id, ... }`).
Clients reload the map on either event.
