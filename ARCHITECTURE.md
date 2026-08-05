# Prototype Architecture

## Application Architecture

The React + Vite prototype will be a modular, client-only, role-based application. It will model the following layers:

1. **Authentication layer** — mock login and role selection.
2. **Application shell** — shared header, sidebar, breadcrumb, page header, content container, profile menu, and footer.
3. **Role navigation layer** — a route/menu manifest that exposes only the signed-in role’s allowed modules.
4. **Functional modules** — independently organised screens for each role.
5. **Shared UI layer** — reusable components and business presentation components.
6. **Mock-data layer** — central, cross-module data and deterministic simulation helpers.

The DMT identifier is the linking key across all functional modules. A single canonical mock DMT dataset must drive gate, trader, inspector, accounts, and management views so that a demonstrated workflow remains coherent from start to finish.

## Authentication Flow

`Launch → Login → enter mock username/password → select role → validate simulated session → role dashboard`

- One common login screen serves all roles.
- Authentication is simulated only; no credentials are sent or persisted to a server.
- Role selection determines the dashboard, route access, sidebar, mock user profile, and role context.
- Forgot Password is UI-only.
- Logout clears the in-memory/local mock session and returns to Login in its default state.
- A protected-route guard redirects unauthenticated users to Login and redirects a role attempting an unauthorised route to its dashboard (or an access-denied state where demonstration requires it).

## Routing Strategy

- Use **React Router with nested layouts**. The permanent route hierarchy is `RequireAuth → AppShell → RequireRole → role/module route`; individual screens render through nested `Outlet` boundaries rather than owning a separate layout.
- Treat the route manifest/module registry as the extension point. A future business module adds its own child route(s), navigation metadata, and page components under its role domain; it must not modify authentication routing, AppShell, shared navigation, or the top-level route hierarchy.
- Use client-side routes grouped by authenticated role and feature, with stable, readable paths.
- Use a route manifest as the single source for route path, label, icon, navigation group, allowed roles, and breadcrumb.
- Keep list, create, detail, edit, and workflow-step views as distinct routes so direct navigation and browser back/forward remain demonstrable.
- Use workflow links to carry a mock DMT/declaration/case identifier through related screens; use route parameters for details, e.g. `/entry-gate/transactions/:dmtId`.
- Keep all pages lazy-loadable by role/module where appropriate, but do not allow code splitting to create unfinished loading experiences.

Suggested route domains:

```text
/login
/entry-gate/*
/exit-gate/*
/trader/*
/inspector/*
/accounts/*
/management/*
/super-admin/*
```

## Role-Based Navigation

Navigation is generated from the route manifest, not duplicated per component. Each role starts at its own dashboard and sees only assigned modules. Cross-role data is visible only through each role’s authorised lens:

- Entry/Exit Gate: operational creation, verification, and limited reports.
- Trader: own profile, own DMTs, receipts, declarations, and payments.
- Inspector: reference rates, revenue-assurance review, cases, evidence, and inspection reports.
- Accounts Clerk: declarations, reconciliation, fees, payments, receipts, and financial reports.
- Management: read-only monitoring and analytics.
- Super Admin: masters, users, roles/permissions, configuration, audit/activity, and administration reports.

## Folder Structure

```text
src/
  app/
    authentication/       # mock session and role context
    layouts/              # login and authenticated shell
    navigation/           # navigation/route manifest and breadcrumbs
    routing/              # route definitions and guards
    providers/            # app-wide UI/session providers
  modules/
    entry-gate/
    exit-gate/
    trader/
    inspector/
    accounts/
    management/
    super-admin/
  shared/
    components/           # generic reusable UI
    business-components/  # gate pass, receipt, DMT timeline, QR, report viewer
    layouts/
    mock-data/            # canonical entities, fixtures, selectors, simulators
    utilities/
    services/             # client-side mock service façade only
  assets/
  styles/
  types/
```

## Shared Components

Shared layout: LoginLayout, AppShell, Header, RoleSidebar, Breadcrumbs, PageHeader, ContentContainer, Footer, UserProfileMenu.

Shared UI: KPI/SummaryCard, chart wrappers, quick-action cards, activity timeline, status badges/tags, data table, search, filters, pagination, sorting, empty/loading states, forms and inputs, file-upload presentation, dialogs, toasts, and confirmation feedback.

Shared business components: DMT status timeline, DMT summary panel, commodity line table, declaration summary, reconciliation/variance panel, digital gate pass, QR payment presentation, receipt preview, audit history, print preview, and report viewer.

## Layout Strategy

- Public screens use a branded LoginLayout.
- Authenticated screens use one AppShell with a fixed visual hierarchy: header, responsive role sidebar, breadcrumb, page title/actions, and scrollable content region.
- Each screen composes its content from shared primitives; role modules provide information architecture and business-specific content only.
- Desktop is the primary demonstration viewport; layouts must also work cleanly on laptop and tablet widths as required by the SOW.
- Use a restrained government-enterprise visual system: high readability, consistent spacing, clear data density, accessible status colour plus text, and predictable form/table patterns.

## Mock Data Strategy

- Define typed canonical entities for user, role, trader, shop, commodity, rate band, vehicle, gate, DMT, commodity line, declaration, revenue-assurance case, investigation, fee assessment, payment, receipt, notification, and audit entry.
- Seed connected records across every DMT stage: normal, declaration-pending, flagged/investigation, payment-pending, paid, and closed. Use the same records in all role views.
- Centralise selectors and mock actions behind a client-side service façade. Forms can update an in-memory demonstration store during a session; reload resets the seed state.
- Simulate fee and variance calculations deterministically from fixture inputs and configurable mock settings. Clearly label simulated payment, export, printing, document upload, and gateway interactions where shown.
- No API clients, database layer, server code, or external integrations will be added.

## Reusable UI Strategy

- Establish design tokens for typography, colour, spacing, radii, elevation, responsive breakpoints, and semantic statuses before role screens are built.
- Use configurable components and schema-driven tables/forms where the pattern repeats; avoid copying role-specific markup for common behaviour.
- Keep business language and statuses consistent with the SOW: DMT, Goods Received, Under Revenue Assurance, Under Investigation, Payment Pending, Paid, Closed.
- Build reusable form sections and table-column definitions around canonical entity fields so data remains consistent across roles.
- All screens must have meaningful populated mock states and working actions; generic placeholders are prohibited.
