# Food Rescue Marketplace - API

NestJS backend for a surplus-food marketplace: merchants list discounted "surprise bags" of food that would otherwise be thrown away, and customers browse nearby bags, order, pay and track the environmental impact of what they rescued. Built for the Egyptian market with Arabic and English support.

## What it does

The API covers the whole flow behind a food-rescue app: merchant onboarding, store and menu management, bag publishing with expiration, discovery, ordering, payment, fulfilment logistics, payouts, reviews, loyalty, notifications and impact reporting.

- **Auth**: register, login, refresh, logout, logout-all, change password, forgot and reset password, and `me`. Access tokens are JWTs; the refresh token is set as an `httpOnly`, `sameSite=lax` cookie scoped to `/api/v1/auth` with a 7-day lifetime. Passwords are hashed with bcrypt.
- **Roles and permissions**: `superadmin`, `admin`, `merchant` and `consumer`, mapped to a permission enum (`users:manage`, `stores:manage`, `orders:manage`, `payments:manage`, `payouts:manage`, `reviews:create`, `audit:read` and others). Guards enforce roles and individual permissions per route.
- **Surprise bags**: created per store, tied to a category and food item, with price, quantity and expiration, and a status of `active`, `sold_out` or `expired`. Indexed on store, category, item and status plus expiration.
- **Discovery**: bag listing and a nearby-bags endpoint for the customer app.
- **Orders**: an explicit state machine for order transitions, plus a scheduled expiration service that closes orders that are not completed in time.
- **Carts, categories, food items, merchant stores, merchant applications**: the catalogue and onboarding side.
- **Payments**: Paymob (Egypt) integration behind `PAYMOB_ENABLED`, with accept API base URL, integration and iframe ids and an HMAC secret. Disabled by default.
- **Payouts, loyalty, reviews, support, notifications**: merchant payouts, a loyalty account per customer, store reviews, support threads, and notifications pushed over a Socket.IO gateway.
- **Impact**: community and personal impact summaries: meals saved and kilograms of food waste avoided, using 1.6 meals and 1.2 kg per rescued bag as the assumptions, plus map points for a community impact view.
- **AI assistant**: a rule-based store assistant and a merchant analytics endpoint. It answers from the store's own order and revenue figures; no external AI provider is called.
- **Admin surface**: users, RBAC, audit logs, jobs and monitoring under `/admin`.
- **Platform plumbing**: request-id and request-logging middleware, a global response envelope interceptor and exception filter, `ValidationPipe` with whitelisting and non-whitelisted rejection, request throttling at 120 requests per minute, Helmet, CORS from an env list, URI versioning under `/api/v1`, and a health module with a readiness probe.

## Stack

| Layer | Version |
| --- | --- |
| NestJS | 11.1 |
| Node.js | 22 (Alpine images in the Dockerfile) |
| TypeScript | 5.7 |
| Database | PostgreSQL 16 via TypeORM 0.3 (25 migrations) |
| Cache / queue backing | Redis 7 via ioredis |
| Realtime | Socket.IO 4.8 (`@nestjs/platform-socket.io`) |
| Auth | `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, bcrypt 6 |
| Validation | class-validator 0.14, class-transformer 0.5 |
| Docs | `@nestjs/swagger` 11, served at `/api/docs`, exported to `openapi/openapi.json` |
| Scheduling | `@nestjs/schedule` 6 |
| Tests | Jest 29 with ts-jest and supertest, 49 spec files under `test/` |
| Container | Multi-stage Dockerfile, `docker compose` with Postgres, Redis and the API |
| CI | GitHub Actions: build, unit and e2e tests, `npm audit`, and an OpenAPI client drift check |

## Run locally

Prerequisites: Node.js 22, npm 11, and Docker (for Postgres and Redis).

```sh
cp .env.example .env          # then edit secrets
npm ci
npm run db:up                 # docker compose up -d postgres redis
npm run migration:run         # create the schema
npm run seed:egypt            # optional: Egyptian demo data
npm run start:dev             # http://localhost:3000, Swagger at /api/docs
```

Or run everything in containers:

```sh
cp .env.docker.example .env.docker   # then edit secrets
docker compose up --build            # migrations run automatically on start
```

### Environment

| Variable | Purpose |
| --- | --- |
| `NODE_ENV`, `PORT` | Runtime mode and listen port (default 3000) |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `DATABASE_SSL` | Postgres connection |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Access-token signing and lifetime (15m by default) |
| `REDIS_URL` | Redis connection for the cache layer |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `PAYMOB_ENABLED`, `PAYMOB_ACCEPT_BASE_URL`, `PAYMOB_API_KEY`, `PAYMOB_INTEGRATION_ID`, `PAYMOB_IFRAME_ID`, `PAYMOB_HMAC_SECRET` | Paymob payment gateway |

Environment values are validated at boot by `src/config/env.validation.ts`; the app fails fast on a bad config.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run start:dev` | Watch-mode development server |
| `npm run build` / `npm run start:prod` | Compile to `dist`, then run it |
| `npm test` | Unit tests (Jest, in band) |
| `npm run test:e2e` | End-to-end tests with the e2e Jest config |
| `npm run migration:generate` / `migration:run` / `migration:revert` | TypeORM migrations against `src/database/data-source.ts` |
| `npm run seed:egypt` | Load the Egyptian demo dataset |
| `npm run openapi:export` | Write `openapi/openapi.json` |
| `npm run client:generate` | Export OpenAPI, then regenerate `frontend-client/api-types.ts` |
| `npm run ci:verify` | Build, tests, e2e, audit, and fail if the generated client is out of date |
| `npm run db:up` / `db:down` / `db:logs` | Postgres and Redis containers |
| `npm run docker:up` / `docker:down` | Full stack in containers |

## API

Base URL: `/api/v1`. Interactive docs: `/api/docs`.

Route groups, by controller prefix:

```
auth                     register, login, refresh, logout, logout-all,
                         change-password, forgot-password, reset-password, me
merchant-stores          stores
merchant-stores/:storeId/items
merchant-stores/:storeId/categories
merchant-stores/:storeId/surprise-bags
discovery                bags, nearby-bags
cart, orders, payments, uploads
health                   liveness and readiness
admin                    users, rbac, audit-logs, jobs, monitoring
```

Impact, loyalty, logistics, merchant applications, notifications, payouts, reviews and support are exposed through their own module controllers, and `frontend-bff` aggregates responses for the front-end clients. The generated `openapi/openapi.json` is the authoritative endpoint list.

## Structure

```
src/
  main.ts                  bootstrap: cookie parser, app config, port
  app.module.ts            config, TypeORM, throttler, scheduler, all feature modules
  config/                  database, env validation, security, CORS, versioning, Swagger
  common/                  cache, i18n, http interceptors and filters, pagination,
                           decorators, rate limits, swagger examples
  database/                data source, 25 migrations, Egyptian seed data
  modules/                 admin, ai, audit, auth, carts, categories, discovery,
                           food-items, frontend-bff, health, impact, jobs, logistics,
                           loyalty, merchant-applications, merchant-stores, monitoring,
                           notifications, orders, payments, payouts, rbac, reviews,
                           support, surprise-bags, uploads, users
test/                      49 Jest spec files, unit and e2e
frontend-client/           generated API types, shared DTOs and client scaffold
openapi/openapi.json       exported OpenAPI document
docker-compose.yml         Postgres, Redis and the API
```

## Front-end client scaffold

`frontend-client/` holds the contract for the Angular and Ionic apps: `api-types.ts` generated from the OpenAPI document, shared DTOs and a fetch-based API client, plus Angular and Ionic service wrappers and user stories. It is a scaffold meant to be moved into the real front-end workspace. **This repository contains no runnable front-end app**; the web and mobile clients live elsewhere.

## Notes and limitations

- Payments are off unless `PAYMOB_ENABLED` is set and valid Paymob credentials are supplied. Without them, payment endpoints cannot complete a real charge.
- The AI assistant is rule-based (`provider: 'free_rules'`), not an LLM integration.
- Uploads use local disk storage through Multer, so a multi-instance deployment needs a shared volume or an object store instead.
- The package is marked `UNLICENSED` and `private`; there is no license file.
- No live deployment URL or screenshots are recorded in this repository.
