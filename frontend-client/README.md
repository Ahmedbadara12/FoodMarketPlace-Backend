# Frontend Client Scaffold

This folder now contains a frontend-facing scaffold for both Angular web/admin and Ionic mobile.

## Files

- `api-types.ts`
  Generated OpenAPI contract from the backend.

- `user-stories.md`
  Initial user stories and acceptance criteria for frontend implementation.

- `shared/frontend-dtos.ts`
  Shared UI-facing DTO and view-model definitions.

- `shared/api-client.ts`
  Small transport abstraction and fetch-based API client.

- `shared/frontend-services.ts`
  Shared feature services that map backend responses into frontend DTOs.

- `angular/angular-services.ts`
  Angular-facing wrappers for admin/web usage.

- `ionic/ionic-services.ts`
  Ionic-facing wrappers for consumer/merchant mobile usage.

## Intended usage

1. Copy or move these files into the real Angular/Ionic workspace when that frontend exists.
2. Replace the simple `HttpApiClient` transport if your app uses interceptors or a different auth flow.
3. Add presentation-layer mappers per screen as the UI becomes more specific.

## First modules covered

- Monitoring
- Support
- Loyalty
- Payouts
- Communications
- Logistics

## Not included yet

- Angular components/pages
- Ionic pages
- NgRx/Signals state management
- i18n translation files
- form validators and route guards

