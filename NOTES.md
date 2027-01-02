# Learning Log & Design Decisions

A running record of what I learned and why I built things the way I did.

### 2026-12-20: Milestone 1, Express API Bootstrap
**What I built:** Express 5 ESM server (`apps/api`) split into `app.js` (routes/middleware) and `index.js` (port binding + fail-fast env checks), with `/health`, request logger, JSON 404, and centralized error handler.

**Concepts learned:** Middleware execution order (logger first so malformed JSON is logged; 404 after routes; 4-arg error handler last), Express 5 async error forwarding, `err.expose` for separating client vs. server errors.

**Design decisions & tradeoffs:** Started the API in plain JS (ESM) to build fluency before migrating to TS later; separated `app.js` from `index.js` so tests can import `app` without binding a port.

---

### 2026-12-21: Milestone 1, PostgreSQL (Docker) & Prisma Schema
**What I built:** `docker-compose.yml` running Postgres 16 with a named volume, plus Prisma schema and initial migration for `User`, `Workspace`, `Membership` (`OWNER`/`EDITOR`/`VIEWER`), and `Document`.

**Concepts learned:** Named volumes persist data across `docker compose down/up` (`down -v` wipes them); composite unique keys (`@@unique([userId, workspaceId])`) follow the leftmost-prefix index rule, so `@@index([workspaceId])` is still needed for workspace-only lookups; `onDelete: Cascade` prevents orphan rows.

**Bugs / gotchas:** Local Postgres already occupied port `5432`, so Docker Postgres was mapped to host port `5433`.

---

### 2026-12-24 – 2026-12-27: Milestone 1, Authentication & JWT Middleware
**What I built:** `POST /auth/signup`, `POST /auth/login`, `requireAuth` middleware, and `GET /auth/me`.

**Concepts learned:** Password hashing with bcrypt (72-byte UTF-8 input limit), Zod input validation, JWTs are signed (not encrypted) and stateless (cannot be revoked before expiry, so `/me` still checks the DB), pinning `algorithms: ["HS256"]` prevents `alg: none` attacks.

**Design decisions & tradeoffs:** Used a dummy bcrypt hash on unknown emails for timing-safe login and a generic `401` message to prevent email enumeration; wrapped `user.create` to catch Prisma `P2002` so concurrent signups return `409` instead of `500`.

---

### 2026-12-31: Milestone 1, Workspaces & Role-Based Access Control
**What I built:** `requireMembership(minRole)` middleware factory and full workspace CRUD (`POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id`).

**Concepts learned:** Interactive transactions (`prisma.$transaction`) ensure workspace + `OWNER` membership are atomic; closures power middleware factories; returning `404` for non-members hides workspace existence, while `403` is for members with insufficient role.

**Bugs / gotchas:** Using `prisma` instead of `tx` inside `$transaction` bypasses rollback; nested route paths are relative to the mount prefix (`/:id`, not `/workspaces/:id`).

---

### 2027-01-03: Milestone 1, Documents CRUD & IDOR Protection
**What I built:** Nested router at `/workspaces/:workspaceId/documents` with `POST`, `GET` (metadata list), `GET /:docId`, partial `PATCH /:docId`, and `DELETE /:docId`.

**Concepts learned:** `Router({ mergeParams: true })` exposes parent `:workspaceId`; scoping every document query by **both** `id` and `workspaceId` prevents IDOR attacks across workspaces; list endpoints omit `content` to keep payloads small.

**Bugs / gotchas:** `prisma.update`/`delete` throw `P2025` (not `null`) when no row matches, and `catch` blocks must always rethrow unknown errors so requests don't hang.
