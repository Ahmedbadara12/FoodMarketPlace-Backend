# El7a2ha Frontend Build Spec

## Objective

Build the full El7a2ha (الحقها) frontend across web and mobile using:

- Angular for web and admin dashboards
- Ionic Angular for mobile apps and APK output
- Tailwind CSS for styling
- Flowbite / Flowbite Angular patterns for shared UI components

The frontend should consume the existing backend APIs and generated contract in `frontend-client/api-types.ts`.

## Required frontend architecture

Use this stack and structure:

- `Angular` for:
  - admin dashboard
  - internal operations tools
  - desktop-first merchant/admin interfaces
- `Ionic Angular` for:
  - consumer mobile app
  - merchant mobile app
  - Android APK packaging
- `Tailwind CSS` for:
  - layout
  - spacing
  - responsive utilities
  - design token application
- `Flowbite` or `Flowbite Angular` for:
  - shared tables
  - drawers
  - modals
  - dropdowns
  - tabs
  - badges
  - forms
  - date pickers where appropriate

## Shared design system rules

Keep one shared visual system across Angular and Ionic:

- bilingual Arabic/English
- RTL/LTR support everywhere
- shared status colors
- shared spacing scale
- shared typography roles
- shared form controls
- shared empty/loading/error states

Use design tokens for:

- primary brand colors
- success/warning/error/info states
- border radius
- shadows
- typography sizes
- z-index layers

## App split

### 1. Web Angular app

Use Angular for:

- admin monitoring
- admin support workspace
- admin communications dashboard
- admin incidents and alert rules
- admin audit and user management
- admin impact analytics
- admin finance and payouts

### 2. Ionic Angular app

Use Ionic Angular for:

- consumer app
- merchant app
- APK generation for Android

Consumer mobile areas:

- auth
- discovery
- bag details
- cart / checkout
- order history
- order tracking
- support tickets
- loyalty
- impact profile
- notifications

Merchant mobile areas:

- merchant onboarding tracking
- merchant dashboard
- store management
- live queue
- logistics updates
- payout summary
- support
- notifications

## Shared frontend code structure

Recommended structure:

```text
frontend/
  shared/
    api/
    dto/
    mappers/
    auth/
    i18n/
    layout/
    ui/
    utils/
  web-angular/
    app/
      features/
      routes/
      pages/
      guards/
  mobile-ionic/
    src/
      app/
        features/
        routes/
        pages/
        guards/
```

## API integration rules

Use `frontend-client/api-types.ts` as the API contract source.

Build:

- one shared typed API client
- request/response mappers
- feature services per module
- auth token interceptor logic
- error normalization

Do not scatter raw fetch calls across components.

## Shared component guidance

Use Flowbite-style shared components for:

- app sidebar
- topbar
- stats cards
- data tables
- filters toolbar
- tabs
- drawers
- modal dialogs
- badge pills
- empty states
- search input groups
- timeline components
- incident severity chips
- queue status indicators

For Ionic, adapt the same tokens and states into:

- cards
- lists
- segmented controls
- action sheets
- bottom drawers
- tabs
- mobile-safe forms

## Core modules to build in frontend

### Admin / Web Angular

Build these first:

1. System Monitoring & Technical Health
2. Support Operations
3. Communications Dashboard
4. Merchant Payouts & Financials
5. Community Impact Analytics
6. Admin User Management
7. Job Queue Management

### Consumer / Ionic

Build these:

1. Auth
2. Discovery feed
3. Checkout and QR receipt
4. Order tracking
5. Support inbox and ticket detail
6. Loyalty and rewards
7. Notification center
8. Impact profile

### Merchant / Ionic

Build these:

1. Merchant dashboard
2. Store profile and staff tools
3. Live order queue
4. Order logistics updates
5. Payout overview and ledger
6. Support tickets
7. Notification inbox

## Per-module frontend requirements

### Monitoring

Angular web screens:

- overview dashboard
- jobs monitor
- payment health
- notification delivery monitor
- infrastructure health
- incidents timeline
- alert rules

Use:

- dense responsive cards
- filter bars
- status chips
- tables with retry / drilldown actions

### Support

Angular admin:

- inbox
- ticket detail
- notes / assignment panel

Ionic:

- ticket list
- ticket detail
- reply flow

### Communications

Angular admin:

- dashboard
- template management
- campaign composer
- suppression list

Ionic:

- notification inbox
- preferences

### Loyalty

Ionic:

- rewards home
- rewards history
- referrals
- redemption flow

Angular admin:

- loyalty dashboard
- ledger

### Payouts

Ionic merchant:

- balance overview
- payout history
- ledger

Angular admin:

- payout queue
- financial detail

### Logistics

Ionic:

- consumer tracking timeline
- merchant live queue
- merchant update status flow

## Routing expectations

### Web Angular routes

```text
/admin/monitoring
/admin/monitoring/jobs
/admin/monitoring/incidents
/admin/support
/admin/support/:ticketId
/admin/communications
/admin/communications/templates
/admin/payouts
/admin/payouts/:storeId
/admin/impact
/admin/users
```

### Ionic routes

Consumer:

```text
/tabs/home
/tabs/orders
/tabs/orders/:orderId
/tabs/support
/tabs/support/:ticketId
/tabs/loyalty
/tabs/notifications
/tabs/impact
```

Merchant:

```text
/merchant/dashboard
/merchant/live-queue
/merchant/orders/:orderId/tracking
/merchant/payouts
/merchant/support
/merchant/notifications
```

## State management guidance

Use a shared pragmatic approach:

- Angular Signals or RxJS-based facade services
- avoid overcomplicated state libraries at the start
- keep server state in feature services
- isolate UI state in page-level stores/facades

Recommended:

- auth store
- language/direction store
- notification unread count store
- support active ticket store
- merchant live queue polling store

## Data handling rules

Frontend should support:

- pagination
- table filtering
- optimistic updates where safe
- stale/loading/error states
- polling for monitoring and queue views
- websocket support for order/logistics and notification live updates

## Internationalization rules

Must support:

- Arabic and English content
- dynamic `dir=ltr/rtl`
- mirrored layouts
- translated labels
- consistent numeric and date formatting
- EGP formatting

## Mobile APK rules

Use Ionic Angular with Capacitor for Android APK generation.

Include:

- push-ready notification architecture
- Android-safe navigation
- offline-friendly shell for cached lists where possible
- loading skeletons
- network failure messaging

## Technical implementation message for frontend builders

Use this instruction exactly:

> Build the El7a2ha frontend as a shared Angular ecosystem. Use Angular for web/admin, Ionic Angular for mobile and APK, Tailwind CSS for layout/styling, and Flowbite-style shared components for reusable UI primitives. Reuse a shared typed API client based on `frontend-client/api-types.ts`, maintain one bilingual RTL/LTR design system, and keep component behavior consistent across web and mobile.

## Delivery priority

Implement in this order:

1. shared API client + auth + i18n + design tokens
2. Angular admin shell
3. Ionic mobile shell
4. monitoring frontend
5. support frontend
6. communications frontend
7. logistics frontend
8. payouts frontend
9. loyalty frontend
10. impact frontend

## Final instruction to the frontend team

Do not design separate disconnected products.

Build one coherent frontend platform with:

- Angular web/admin
- Ionic Angular mobile APK
- Tailwind CSS
- Flowbite shared components
- shared DTOs and services
- backend contract driven development

