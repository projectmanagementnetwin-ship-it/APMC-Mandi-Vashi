# APMC Digital Mandi Initiative — Complete Project Knowledge & Memory Pattern

> This file is the durable working memory for future implementation turns. It records the approved business understanding, architecture, decisions, current implementation state, and rules that must be preserved.

## 1. Project Identity

**Project:** APMC Digital Mandi Initiative

**Client/business context:** Agricultural Produce Market Committee (APMC), Vashi, Maharashtra. The market facilitates wholesale trading of Dry Fruits and Spices through licensed traders and shops.

**Prototype type:** High-fidelity, clickable React + Vite prototype for requirement validation, stakeholder demonstration, UI/UX review, and workflow demonstration.

**Current implementation:** React client-only application using React Router, mock authentication, mock data, reusable layouts/components, and simulated business workflows.

**Important scope boundary:** This is not a production application. Do not add a backend, APIs, database, live payment gateway, real authentication, production security, or external integrations.

## 2. Source-of-Truth Priority

When requirements conflict, use this order:

1. APMC Scope of Work (SOW)
2. As-Is and To-Be Process document
3. Prototype Architecture Document
4. CONTEXT.md
5. ARCHITECTURE.md
6. IMPLEMENTATION_PLAN.md
7. Approved user instructions for the current phase

The source files currently present are:

- `APMC_DIGITAL_MANDI_sow (2).docx` — primary SOW.
- `As is and to be process of APMC digital mandi.docx` — current and proposed workflows.
- `Prototype Architecture Document.docx` — prototype structure and behaviour.
- `CONTEXT.md`, `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md` — approved project analysis documents.

## 3. Business Objective

Digitize the market-operation lifecycle from vehicle entry through transaction closure, statutory fee verification, payment, receipt, inspection, and reporting.

The primary business objective is revenue assurance: connect operational evidence to trader declarations so APMC can reconcile market activity, detect variance, investigate exceptions, and improve fee collection transparency.

Current statutory charges:

- Market Fee: **0.75%**
- Supervision Fee: **0.50%**

The SOW records an estimated annual market-fee potential of ₹80 crore, current collection of ₹36 crore, and estimated leakage of approximately ₹44 crore.

## 4. Existing As-Is Problems

- Vehicle entry is recorded manually or in a standalone terminal.
- Gate-out is recorded separately in a handwritten register.
- Paper gate passes, purchase bills, commodity records, declarations, payments, receipts, and inspections are disconnected.
- There is no common transaction identifier linking entry to exit and monthly declarations.
- Traders self-declare monthly sales and local purchases; reconciliation to actual arrivals is weak.
- Fee calculation and payment are manual.
- Inspections are reactive, exceptional, physical, and poorly documented digitally.
- Management has limited real-time visibility.
- Discrepancies and potential revenue leakage are identified late.

## 5. Proposed To-Be Model

The core entity is the **Digital Market Transaction (DMT)**.

Every entering vehicle creates one unique DMT. A DMT may contain one or more commodity line items. The DMT connects:

`Vehicle Entry → Commodity Arrival → Trader/Shop → Gate Pass → Goods Receipt → Vehicle Exit → Declaration → Revenue Assurance → Investigation (if flagged) → Fee → Payment → Receipt → Closure → Audit History`

The DMT is the shared business key across Entry Gate, Exit Gate, Trader, Inspector, Accounts, Management, reports, and audit views.

## 6. DMT Status Lifecycle

The approved status sequence is:

`Created → Commodity Registered → Goods Received → Vehicle Exited → Declaration Pending → Declaration Submitted → Under Revenue Assurance → Under Investigation (if flagged) → Payment Pending → Paid → Closed`

Normal path: declaration verification proceeds to fee, payment, receipt, and closure.

Flagged path: variance produces an investigation case; Inspector review/investigation must be represented before financial completion.

## 7. Business Roles

| Role | Responsibility |
|---|---|
| Entry Gate Operator | Records incoming vehicle/driver/trader/commodity arrival, creates the DMT, and generates the digital gate pass. |
| Exit Gate Operator | Searches an active DMT, verifies the vehicle and gate pass, confirms mandatory exit checks, and closes gate movement. |
| Trader / Shopkeeper | Confirms received goods, manages own profile, submits monthly sales/local-purchase declarations, pays fees, and accesses receipts. |
| Inspector | Maintains daily reference rate bands, reviews variance cases, investigates suspicious transactions, and records evidence/findings. |
| Accounts Officer / Accounts Clerk | Verifies declarations, reconciles DMTs, calculates statutory fees, verifies payments, and issues receipts. |
| APMC Management | Monitors operations, revenue, risk, variances, investigations, compliance, and business analytics. |
| Super Administrator | Manages users, roles, masters, configuration, thresholds, audits, and administration. |

Terminology note: the SOW uses **Accounts Officer**; the prototype architecture and implementation sequence use **Accounts Clerk**. They represent the same role. Current login role label is Accounts Officer.

## 8. Revenue Assurance Logic

1. Entry Gate captures commodity quantity and reference details.
2. Inspector maintains daily minimum/maximum commodity reference-rate bands.
3. The system derives an Expected/Reference Transaction Value Range from quantity, declaration period, and rate bands.
4. Trader submits Sales Declaration and Local Purchase Declaration.
5. Revenue Assurance compares arrivals, declarations, local purchases, rates, and transaction history.
6. Configured tolerance rules identify abnormal variance.
7. Flagged transactions become investigation cases for Inspector review.
8. Accounts verifies declarations and completes fee calculation only after verification.
9. Market Fee and Supervision Fee are calculated using approved parameters.
10. Receipt generation is allowed only after successful payment confirmation.

Business rules to preserve:

- Vehicle exit is permitted only against an active DMT.
- One DMT can contain multiple commodity lines.
- Every DMT and gate pass has a unique generated number.
- Uploaded documents remain linked to the DMT.
- Every critical modification requires audit information.
- Failed or incomplete payment must not produce a statutory receipt.
- System configuration values and tolerance thresholds are configurable by Super Administrator.

## 9. Current Application Architecture

The application is a client-only React + Vite prototype.

Fixed routing contract:

`RequireAuth → AppShell → RequireRole → role/module child route`

Future modules must register child routes and navigation metadata under their role branch. They must not redesign or replace authentication, AppShell, route guards, global navigation, or the top-level routing architecture.

Shared application capabilities already present:

- Mock login and role selection.
- Protected role routes.
- Logout.
- Shared Header, Sidebar, Breadcrumb, Content Area, Footer, and Profile area.
- Global search shell.
- Notification indicator.
- English/Hindi/Marathi language selector UI.
- Light/dark theme toggle.
- Responsive enterprise layout.
- Reusable KPI, table, filter, status, form, timeline, modal, pass, receipt, and detail patterns.

## 10. Current Roles and Route Map

All role branches begin at their protected dashboard.

### Entry Gate Operator

- `/entry-gate/dashboard`
- `/entry-gate/new-entry`
- `/entry-gate/logs`
- `/entry-gate/logs/:dmtId`

Sidebar: Dashboard, New Entry, Entry Logs.

The approved Entry Gate is operationally optimized for one truck every 20–30 seconds. New Entry is a single-screen workflow with live calculations, autocomplete, auto-assigned system fields, document controls, and immediate Digital Gate Pass modal.

### Exit Gate Operator

- `/exit-gate/dashboard`
- `/exit-gate/vehicle-exit`
- `/exit-gate/logs`
- `/exit-gate/logs/:dmtId`

Sidebar: Dashboard, Vehicle Exit, Exit Logs.

The approved Exit Gate is an operational close-out workflow. It searches active transactions, displays read-only entry data, requires mandatory verification checklist completion, auto-populates exit information, completes exit, closes the transaction, and presents an exit receipt/success modal.

### Other role branches currently contain foundation dashboards only

- `/trader/dashboard`
- `/inspector/dashboard`
- `/accounts/dashboard`
- `/management/dashboard`
- `/super-admin/dashboard`

Do not implement another role until the user explicitly approves the current phase.

## 11. Approved Entry Gate Memory

Entry Gate owns the beginning of the DMT lifecycle.

Operational goals:

- Minimum clicks and navigation.
- Continuous gate usage.
- Keyboard-first data entry.
- No separate workflow pages for commodity registration or gate pass.

Single New Entry screen includes:

- Vehicle and driver information.
- Uppercase vehicle-number conversion and format validation.
- From Place and optional Transport Memo Number.
- Searchable trader autocomplete by code/name.
- Auto-populated shop, shop code, license, category, market, and status.
- Auto-assigned gate, operator, arrival date/time, DMT, and gate pass values.
- Searchable commodity autocomplete by code/name.
- Multiple commodity rows.
- Bags, weight per bag, total weight, estimated value, and expected commission calculations.
- Supporting document upload, camera capture, preview, replace, and delete.
- Remarks.
- Compact Entry Summary.
- Save Draft, Generate Digital Gate Pass, Cancel.

The Digital Gate Pass opens immediately in a modal with QR presentation, Print, Download, and Close.

Entry Logs are read-only and provide search, filters, export UI, pagination, DMT details, and pass actions.

## 12. Approved Exit Gate Memory

Exit Gate does not edit the entry transaction. It only verifies the truck and records exit.

Operational workflow:

`Truck arrives → Driver presents pass → Search/QR scan → Active DMT loaded → Read-only verification → Mandatory checklist → Exit information → Complete Exit → Closed transaction → Exit receipt`

Vehicle Exit screen must remain fast and compact. Search supports vehicle number, gate-pass number, DMT number, and QR prototype scan.

Read-only verification groups:

- Vehicle: number, type, driver, mobile.
- Trader: trader, shop, license, category.
- Commodity: commodity, bags, weight, estimated value.
- Gate/pass: entry gate, date/time, gate-pass number, QR status.
- Supporting documents: purchase bill and uploaded documents.

Mandatory checks:

- Vehicle matches.
- Trader matches.
- Commodity matches.
- Bags verified.
- Weight verified.
- Gate pass verified.
- Supporting documents verified.
- Vehicle allowed to exit.

Complete Exit must remain disabled until all checks are selected. On completion, show vehicle success, DMT, vehicle, pass, entry/exit gates and times, trader, closed status, duration, Print Exit Receipt, Download Receipt, Return to Dashboard, and Process Next Vehicle.

Exit Dashboard uses operational metrics only, supports multi-gate Date/Gate/Shift/Status filtering, shows recent transactions, alerts, gate status, and a fast Process Vehicle Exit action.

Exit Logs are read-only with date range, vehicle, DMT, pass, trader, gate, and status filtering plus View/Print/Download actions.

## 13. Mock Data Pattern

All mock data must be centralized conceptually and remain consistent across role views.

Core mock entities:

- User and role.
- Gate and operator.
- Vehicle, driver, and transporter.
- Trader, shop, license, market, category, and status.
- Commodity, category, code, unit, reference rate, bags, weight, and estimated value.
- DMT, gate pass, entry, exit, status, timeline, and audit events.
- Declaration, variance, investigation, fee, payment, receipt, document, notification, and report records.

The same DMT fixture should be traceable across Entry, Exit, Trader, Inspector, Accounts, and Management screens. Prototype actions may update in-memory state or show a deterministic success state, but no persistence/server behaviour may be implied.

## 14. UI and UX Rules

- Preserve the approved government-enterprise visual language.
- Do not redesign the shell, theme, palette, typography, or routing.
- Use compact operational density for Gate roles.
- Prefer one-screen workflows where a role continuously processes physical operations.
- Keep primary action visually obvious.
- Use read-only presentation wherever the role cannot edit data.
- Avoid duplicate sidebar items for workflow steps.
- Avoid placeholder pages; every visible menu/action must work.
- Use accessible labels, status text, focus order, keyboard handling, and responsive behaviour.
- Never introduce a module not defined by the SOW or approved phase instruction.

## 15. Implementation Sequence

Approved sequence:

1. Authentication.
2. Role selection.
3. Role-based navigation.
4. Shared application layout.
5. Entry Gate Operator.
6. Exit Gate Operator.
7. Trader / Shopkeeper.
8. Inspector.
9. Accounts Clerk / Officer.
10. APMC Management.
11. Super Administrator.

Entry Gate and Exit Gate are currently implemented. The next role requires explicit user approval.

## 16. Verification Pattern for Every Future Phase

Before coding:

1. Read the relevant SOW sections and To-Be workflow.
2. Inspect the current source, routes, shell, auth, shared components, and existing role modules.
3. Identify what is approved and immutable.
4. Map the role responsibilities to screens, routes, mock entities, and workflow transitions.
5. Ask the user if a business rule is genuinely ambiguous.

During coding:

1. Add only the requested role/module.
2. Preserve the fixed nested routing contract.
3. Reuse existing layout, styles, status, table, form, modal, and data patterns.
4. Keep role permissions isolated.
5. Use realistic mock data and linked DMT identifiers.
6. Keep all workflow actions clickable and demonstrable.

Before handoff:

1. Run `npm run build`.
2. Start `npm run dev` and verify the new role routes return successfully.
3. Check login and role isolation.
4. Check every sidebar item.
5. Check every primary workflow action.
6. Check success, error, empty, and read-only states.
7. Confirm no approved role or shared foundation was changed.
8. Summarize screens, routes, mock workflow, and verification results.
9. Stop and wait for approval before the next role.

## 17. Durable Memory Prompt

At the start of a future turn, recall this sequence:

`Source priority → approved scope → immutable foundation → role responsibility → sidebar modules → workflow → mock entities → routes → reusable UI → validation → build/dev verification → approval gate`

For every new role, answer these questions before implementation:

- What does the SOW say this role owns?
- What must this role be unable to edit or access?
- Which existing DMT records does it consume or update?
- Is the work a module, a workflow step, or a read-only detail view?
- What is the minimum-click operational path?
- Which existing components and styles can be reused?
- Which routes belong under the existing role branch?
- What must be explicitly tested before asking for approval?

## 18. Explicit Non-Goals

Do not add the following unless a future approved scope explicitly changes the project:

- Native mobile application.
- Farmer portal or farmer registration.
- Online commodity trading/e-marketplace.
- Auction management.
- Trader-premise inventory management.
- GPS tracking, RFID, ANPR, CCTV, IoT, or weighbridge integrations.
- SMS/WhatsApp services.
- AI fraud prediction or predictive analytics.
- ERP/accounting integration.
- GST/e-invoicing integration.
- Multi-APMC platform.
- Offline desktop application.
- Real payment gateway, database, API, or production authentication.
