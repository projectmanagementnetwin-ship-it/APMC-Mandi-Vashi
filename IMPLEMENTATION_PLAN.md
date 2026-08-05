# Implementation Plan

## Development Order

No implementation begins until this documentation is approved. Once approved, development should proceed in the following order:

1. Establish design tokens, shared application shell, canonical types, mock-data foundation, and route/navigation manifest.
2. Implement simulated Authentication.
3. Implement Role Selection and protected role-based navigation.
4. Complete the shared authenticated Application Layout.
5. Implement Entry Gate Operator workflow.
6. Implement Exit Gate Operator workflow.
7. Implement Trader workflow.
8. Implement Inspector workflow.
9. Implement Accounts Clerk workflow.
10. Implement APMC Management views.
11. Implement Super Administrator views.
12. Validate the complete DMT journey, all menus/routes, cross-role data consistency, responsive layouts, and presentation readiness.

This sequence follows the requested role order and the natural DMT lifecycle. Super Admin is implemented last because it configures/observes concepts that must first be represented consistently in the shared model and operational modules.

## Role Implementation Sequence

| Sequence | Role | Demonstrable outcome |
| --- | --- | --- |
| 1 | Entry Gate Operator | Create a DMT, add commodity lines, associate trader/shop and documents, generate/reprint a digital gate pass, and view entry history. |
| 2 | Exit Gate Operator | Search active DMTs market-wide, verify vehicle/gate pass, complete exit from an authorised exit gate, and view exit history. |
| 3 | Trader / Shopkeeper | Confirm goods receipt, view own DMTs, submit/modify monthly sales and local-purchase declarations, see payable fees, simulate QR payment, and access receipts. |
| 4 | Inspector | Maintain daily commodity rate bands, view flagged cases, review evidence, record field visit/finding, and close/recommend action. |
| 5 | Accounts Clerk | Verify/return/approve declarations, review reconciliation and variance, calculate statutory fees, verify payments, generate/reprint receipts, and view financial reports. |
| 6 | APMC Management | Review executive operations, collection performance, revenue assurance, investigation ageing/workload, variances, and analytics reports. |
| 7 | Super Administrator | Manage mock users/roles/permissions, operational masters, fee/threshold/system settings, audit logs, and administration reports. |

## Shared Component Strategy

Build shared elements before feature screens and extend them only when a documented business workflow needs it:

- **Shell/navigation:** AppShell, Header, RoleSidebar, Breadcrumbs, PageHeader, route guard, navigation manifest.
- **Data display:** KPI cards, data table, filter/search controls, status badge, charts, report viewer, empty/loading states.
- **Forms/feedback:** standard form sections, validation treatment, upload presentation, confirmation dialog, toast feedback.
- **Business UI:** DMT lifecycle timeline, gate pass, receipt, QR payment panel, reconciliation panel, investigation evidence/finding panel, audit history.

All common components are configurable. Modules own their screens and workflow composition; they do not recreate the common patterns.

## Dashboard Strategy

Each role begins on a dashboard with the architecture-mandated structure: welcome context, KPI cards, charts/analytics, recent activity, quick actions, alerts, and notifications. Content is strictly role-relevant:

- Entry: today’s entries/arrivals, gate count, pending entry activity, recent DMTs.
- Exit: today’s exits, pending exits, open DMTs, recent exit activity.
- Trader: arrivals, outstanding acknowledgements/declarations/payments, own transaction and investigation notices.
- Inspector: flagged transactions, pending investigations, rate updates, inspection workload.
- Accounts: collections, verification/reconciliation/payment queues, flagged cases.
- Management: market operations, revenue, risk/variance, declarations, investigations, and trends.
- Super Admin: system activity, users, transaction/revenue summary, pending investigations, and governance alerts.

Dashboard cards, charts, and alerts must drill into working screens that show the relevant canonical mock record set.

## Navigation Strategy

- Use React Router nested layouts: `RequireAuth → AppShell → RequireRole → feature page`. This layout contract is fixed for the prototype; future module work plugs child routes into the relevant role branch without modifying the application routing architecture.
- Use a central role-to-module route manifest to produce both sidebar menus and route protection.
- Give every page a breadcrumb and an explicit page title/action area.
- Provide workflow-next actions, not only menus: Entry → Commodity Registration → Gate Pass → DMT Detail; DMT → Receipt Confirmation → Exit; Declaration → Reconciliation → Investigation or Fee → Payment → Receipt.
- Keep direct list/detail/edit access available via tables, dashboard alerts, and reports.
- Ensure every visible sidebar item, quick action, row action, report drill-down, print/export button, and status link invokes a working prototype interaction.

## Dependency Mapping

```text
Design system + canonical mock model + route manifest
        ├── Authentication / role context / AppShell
        │       └── Role dashboards and role navigation
        └── DMT fixtures and mock actions
                ├── Entry Gate: creates/updates DMT + gate pass
                ├── Trader: receipt confirmation + declaration
                ├── Exit Gate: validates/updates active DMT
                ├── Inspector: rate bands + investigation outcome
                ├── Accounts: reconciliation + fees + payment/receipt
                ├── Management: cross-module monitoring and analytics
                └── Super Admin: masters, thresholds, users, audit views
```

Key domain dependencies:

- Vehicle entry requires registered gate, vehicle type, trader, shop, commodity, and unit master data.
- Commodity registration and digital gate pass require a created DMT.
- Vehicle exit requires an active DMT and its gate pass.
- Trader receipt confirmation precedes the normal declaration-ready state.
- Revenue assurance requires declaration-period DMTs plus Inspector rate bands and configured tolerance.
- Investigation requires a flagged revenue-assurance case.
- Fee calculation requires declaration verification; receipt requires successful simulated payment confirmation.
- Management and Super Admin dashboards aggregate the same canonical data generated by the operational roles.

## Completion Checks

Before handoff, verify that each assigned role can log in, every role menu is isolated correctly, every listed route opens a finished screen, and the seeded DMTs demonstrate normal and flagged paths through payment/receipt or investigation. Confirm that no screen is a placeholder and no production backend/API/database behaviour has been introduced.
