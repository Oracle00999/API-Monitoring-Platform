# API Monitoring Backend

# Pingbase Backend

Backend API for an API monitoring platform. It supports users, workspaces, monitors, scheduled checks, incidents, webhook alerts, and dashboard metrics.

## Setup

```bash
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
```

Update `.env` with your local PostgreSQL connection string. Automatic checks also require Redis.

## Scripts

```bash
npm run dev
npm run dev:worker
npm start
npm run worker
npm run prisma:generate
npm run prisma:migrate
npm run prisma:deploy
npm run render:build
npm run render:start
npm run render:worker
```

Run the API and worker in separate terminals during development:

```bash
npm run dev
npm run dev:worker
```

To run the API and background worker in one process, set:

```txt
START_WORKER=true
```

Then start the API normally:

```bash
npm start
```

## Render Deployment

Automatic monitoring checks can run in either a separate worker service or inside the web service.

For a single Render Web Service, set:

```txt
START_WORKER=true
```

Then use:

```txt
Build Command: npm run render:build
Start Command: npm run render:start
```

For larger deployments, keep the API and worker separate:

```txt
Web Service Start Command: npm run render:start
Background Worker Start Command: npm run render:worker
```

Both modes need `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, OAuth, and scheduler settings. `REDIS_URL` must point to a reachable Redis instance from Render; without Redis, automatic checks cannot queue or run.

## Environment

Important variables:

```txt
PORT
DATABASE_URL
JWT_SECRET
JWT_EXPIRES_IN
APP_BASE_URL
FRONTEND_URL
OAUTH_SUCCESS_REDIRECT_URL
OAUTH_FAILURE_REDIRECT_URL
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI
GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET
GITHUB_REDIRECT_URI
REDIS_URL
START_WORKER
CHECK_SCHEDULER_INTERVAL_MS
CHECK_SCHEDULER_BATCH_SIZE
CORS_ORIGINS
RATE_LIMIT_WINDOW_MS
RATE_LIMIT_MAX
AUTH_RATE_LIMIT_MAX
MANUAL_CHECK_RATE_LIMIT_MAX
```

## Auth Header

Protected routes require:

```txt
Authorization: Bearer <token>
```

## Pagination

List endpoints support:

```txt
page=1
limit=20
```

Paginated responses include:

```json
{
  "data": {
    "itemsName": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 0,
      "totalPages": 0
    }
  }
}
```

## Health

```bash
GET /health
GET /health/db
```

## Auth

Register:

```bash
POST /auth/register
```

```json
{
  "email": "user@example.com",
  "password": "strongpass123",
  "name": "Example User"
}
```

Login:

```bash
POST /auth/login
```

```json
{
  "email": "user@example.com",
  "password": "strongpass123"
}
```

Current user:

```bash
GET /auth/me
```

OAuth sign in:

```bash
GET /auth/google
GET /auth/google/callback
GET /auth/github
GET /auth/github/callback
```

Local OAuth callback URLs:

```txt
http://localhost:4000/auth/google/callback
http://localhost:4000/auth/github/callback
```

OAuth success redirects to `OAUTH_SUCCESS_REDIRECT_URL` with `token` and `provider` query parameters. If it is not set, it falls back to:

```txt
FRONTEND_URL/oauth/callback
```

OAuth failure redirects to `OAUTH_FAILURE_REDIRECT_URL`, or `FRONTEND_URL/login`, with an `oauth_error` query parameter.

## Workspaces

```bash
GET /workspaces
POST /workspaces
GET /workspaces/:workspaceId
PATCH /workspaces/:workspaceId
GET /workspaces/:workspaceId/members
```

Create workspace:

```json
{
  "name": "Production"
}
```

Update workspace:

```json
{
  "name": "Production APIs"
}
```

## Monitors

```bash
GET /workspaces/:workspaceId/monitors
POST /workspaces/:workspaceId/monitors
GET /workspaces/:workspaceId/monitors/:monitorId
GET /workspaces/:workspaceId/monitors/:monitorId/metrics
GET /workspaces/:workspaceId/monitors/:monitorId/checks
GET /workspaces/:workspaceId/monitors/:monitorId/incidents
POST /workspaces/:workspaceId/monitors/:monitorId/check
PATCH /workspaces/:workspaceId/monitors/:monitorId
PATCH /workspaces/:workspaceId/monitors/:monitorId/pause
PATCH /workspaces/:workspaceId/monitors/:monitorId/resume
DELETE /workspaces/:workspaceId/monitors/:monitorId
```

Create monitor:

```json
{
  "name": "API Health",
  "url": "https://example.com/health",
  "method": "GET",
  "expectedStatusCode": 200,
  "timeoutMs": 5000,
  "intervalSeconds": 60,
  "failureThreshold": 3,
  "recoveryThreshold": 1
}
```

Only `name` and `url` are required. Defaults:

```txt
method=GET
expectedStatusCode=200
timeoutMs=10000
intervalSeconds=300
failureThreshold=3
recoveryThreshold=1
```

Allowed methods:

```txt
GET POST PUT PATCH DELETE HEAD OPTIONS
```

Status behavior:

```txt
UNKNOWN
UP
DEGRADED
DOWN
PAUSED
```

Failures below `failureThreshold` mark a monitor `DEGRADED`; failures at or above the threshold mark it `DOWN`.

## Checks

Manual check:

```bash
POST /workspaces/:workspaceId/monitors/:monitorId/check
```

No body is required.

Recent check history:

```bash
GET /workspaces/:workspaceId/monitors/:monitorId/checks?page=1&limit=20
```

Automatic checks require the worker and Redis:

```bash
npm run dev:worker
```

## Incidents

Incidents open automatically when a monitor becomes `DOWN` and resolve automatically when it recovers to `UP`.

```bash
GET /workspaces/:workspaceId/incidents
GET /workspaces/:workspaceId/incidents/:incidentId
GET /workspaces/:workspaceId/monitors/:monitorId/incidents
```

Filters:

```txt
status=OPEN|RESOLVED
page=1
limit=20
```

## Alerts

Webhook alert channels send JSON `POST` requests when incidents open or resolve.

```bash
GET /workspaces/:workspaceId/alert-channels
POST /workspaces/:workspaceId/alert-channels
PATCH /workspaces/:workspaceId/alert-channels/:channelId
DELETE /workspaces/:workspaceId/alert-channels/:channelId
GET /workspaces/:workspaceId/alert-events
```

Create webhook channel:

```json
{
  "name": "Ops Webhook",
  "type": "WEBHOOK",
  "url": "https://example.com/monitoring-alerts",
  "isActive": true
}
```

Alert event filters:

```txt
eventType=INCIDENT_OPENED|INCIDENT_RESOLVED
deliveryStatus=PENDING|SENT|FAILED
page=1
limit=20
```

Webhook payload shape:

```json
{
  "eventType": "INCIDENT_OPENED",
  "workspaceId": "...",
  "monitor": {
    "id": "...",
    "name": "API Health",
    "url": "https://example.com/health",
    "status": "DOWN"
  },
  "incident": {
    "id": "...",
    "status": "OPEN",
    "failureReason": "Expected status 200, received 500",
    "startedAt": "...",
    "resolvedAt": null,
    "durationMs": null
  }
}
```

## Metrics

```bash
GET /workspaces/:workspaceId/metrics/summary
GET /workspaces/:workspaceId/monitors/:monitorId/metrics
```

Query:

```txt
days=7
```

Monitor metrics include uptime percentage, total checks, success/failure counts, response-time stats, latest check, and open incident count.

Workspace summary includes monitor counts by status, open incident count, total checks, success/failure counts, uptime percentage, and average response time.
