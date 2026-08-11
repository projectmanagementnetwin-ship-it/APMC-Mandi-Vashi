# APMC Digital Mandi Initiative — Project Handoff Document

**Last updated:** 2026-08-10
**Prepared by:** Claude (Anthropic), consolidated from session memory across multiple work sessions
**Repository:** `c:\Users\Anshu.Dubey\Documents\APMC digital mandi initiative` (git, branch `master`, working tree clean at time of writing)

This document exists so that any future session — human or AI — can pick this project up cold, understand what it is, how it has been built, and exactly where to continue. It is a **synthesis of the project's accumulated memory**, cross-checked against the current repository state. Where memory and repo state could conflict, this document defers to the repo.

---

## 1. What This Project Is

**APMC Digital Mandi Initiative** is a high-fidelity, **client-only clickable prototype** (React + Vite, no backend/database/API/real authentication) built for the Agricultural Produce Market Committee (APMC), Vashi, Maharashtra — a wholesale market for Dry Fruits and Spices traded through licensed traders/shops.

### Business objective
**Revenue assurance.** The prototype digitizes the full market-operation lifecycle — vehicle entry → exit → declaration → fee calculation → payment → closure — so that trader declarations can be reconciled against operational evidence (what actually entered/exited the market) and fee leakage can be reduced.

- SOW-estimated annual market-fee potential: **₹80 crore**
- Current actual collection: **₹36 crore**
- Implied leakage: **~₹44 crore/year**
- Statutory charges being modeled: **Market Fee 0.75% + Supervision/Government Fee 0.50%** of net (fee-applicable) sales

### Explicit scope boundary — this is a demo, not production software
Do **not** add, unless the client explicitly changes scope: real backend, real database, real APIs, live payment gateway, production authentication, or external integrations (GPS/RFID/ANPR/CCTV/IoT/weighbridge, SMS/WhatsApp, ERP/GST/e-invoicing, farmer portal, e-marketplace/auction management, native mobile app, multi-APMC platform, AI/predictive analytics).

Every download/export in the app produces a plain-text `Blob` — there is no PDF/Excel generation library, and none should be added without an explicit ask.

### Source-of-truth priority (when requirements conflict)
1. `APMC_DIGITAL_MANDI_sow (2).docx`
2. `As is and to be process of APMC digital mandi.docx`
3. `Prototype Architecture Document.docx`
4. `CONTEXT.md`
5. `ARCHITECTURE.md`
6. `IMPLEMENTATION_PLAN.md`
7. Current-session user instructions (i.e. the latest explicit client ask wins over older written specs)

`PROJECT_KNOWLEDGE.md` at the repo root is meant to be the durable, authoritative spec — treat it as ground truth and re-read it if anything in this handoff seems to conflict with it. **Caveat:** several of the above docs describe an earlier design (e.g. `PROJECT_KNOWLEDGE.md` section 12 describes an Exit Gate workflow that was later completely redesigned and then redesigned again — see §5). Where a docx/md source document conflicts with what's actually in `src/`, the running code plus this handoff (and the session memory it's built from) reflects what the client actually approved most recently.

---

## 2. Tech Stack & Repo Layout

- **React + Vite**, plain JS/JSX (no TypeScript), React Router (`createBrowserRouter`)
- **No component library, no CSS framework, no chart library** — everything is hand-rolled: buttons, tables, modals, and even data-viz (line/bar/pie charts in Management are inline SVG / CSS, not a dependency)
- **No state-management library** — global session/theme/language state lives in `src/state.jsx` (a small React Context `AppProvider`); everything else uses a repeated hand-written pattern (see §4)
- All styling is one file: `src/styles.css` (plain CSS, no preprocessor, no CSS-in-JS)
- `package.json` scripts: `npm run dev` and `npm run preview` both pass `--host`, so they bind to the LAN automatically — no need to remember `--host` by hand
- Font: Montserrat (single family, portal-wide)

```
src/
  main.jsx, router.jsx, state.jsx, roles.jsx, styles.css   — app shell, routing, auth/theme/language context, role list
  entryGate.jsx                                             — DEAD CODE, not imported anywhere, an early draft of Entry Gate. Leave it alone.
  entryGateOperations.jsx      — Entry Gate Operator (live routes)
  exitGateOperations.jsx       — Exit Gate Operator
  traderOperations.jsx         — Trader / Shopkeeper
  inspectorOperations.jsx      — Inspector
  accountsOperations.jsx       — Accounts Officer / Clerk
  managementOperations.jsx     — APMC Management
  superAdminOperations.jsx     — Super Administrator

  # Shared cross-role modules (all plain useSyncExternalStore-based stores unless noted)
  commodityRates.js            — Inspector's daily rate bands, read live by Trader Billing for validation
  masterCommodities.js         — Super Admin's Commodity Master, read live by Exit Gate/Inspector/Trader dropdowns
  traderApprovals.js           — Trader records + onboarding-approval workflow, shared by Super Admin + Management
  entryFees.js                 — ₹150 Goods Entry Fee records (Entry Gate writes, Management/Trader read)
  goodsMovement.js             — derived (useMemo) cross-reference of Entry Gate vs Exit Gate rows, per trader AND per commodity
  followUps.js                 — Management→Inspector fee-collection follow-up requests
  localPurchases.js            — Trader's Local Purchase entries (validated against registered traders)
  reconciliationChain.js       — the 5-point Entry→Sale→Fees→Sale→Payment reconciliation (per trader and per commodity)
  filters.jsx                  — shared Date Range / Market filter primitives + <DateRangeField> component (JSX, not .js)
  i18n.js                      — Hindi/Marathi/English translation dictionary + translateLabel()
  traderInvoices.js            — Trader's invoice/billing records (edit/cancel support)
```

Root-level reference docs (read-only specs, not app code): `PROJECT_KNOWLEDGE.md`, `ARCHITECTURE.md`, `CONTEXT.md`, `IMPLEMENTATION_PLAN.md`, plus the three `.docx` source documents.

---

## 3. The Core Data Model — Digital Market Transaction (DMT)

Every entering vehicle creates one unique **DMT** (may hold multiple commodity line items). It's the shared business key across every role's screens.

**Lifecycle chain:**
`Vehicle Entry → Commodity Arrival → Trader/Shop → Gate Pass → Goods Receipt → Vehicle Exit → Declaration → Revenue Assurance → Investigation (if flagged) → Fee → Payment → Receipt → Closure → Audit History`

**Status stages:**
`Created → Commodity Registered → Goods Received → Vehicle Exited → Declaration Pending → Declaration Submitted → Under Revenue Assurance → Under Investigation (if flagged) → Payment Pending → Paid → Closed`

**Immutable business rules preserved throughout the build:**
- Vehicle exit permitted only against an active DMT
- One DMT can contain multiple commodity lines
- Every DMT and gate pass has a unique generated number
- Uploaded documents remain linked to the DMT
- Every critical modification requires audit information
- Failed/incomplete payment must never produce a statutory receipt
- Config values and tolerance thresholds are Super Administrator-configurable

---

## 4. How This Project Has Been Worked On (process, conventions, and precedent)

This section is the most important one for continuity — it's *how* to work on this repo, not just what's in it.

### 4.1 The standing implementation checklist
Before coding anything: read the relevant spec section, inspect current routes/shell/auth/shared components, identify what's already approved and immutable, map the request to specific screens/routes/mock entities, and only ask the user if a business rule is genuinely ambiguous.

While coding: touch only the files the current request actually concerns; reuse existing layout/table/modal/form/status patterns instead of inventing new ones; use realistic mock data linked by DMT/trader identifiers; keep every visible action clickable and demonstrable (no dead placeholder buttons).

Before considering anything done:
1. `npm run build` — must be clean
2. Start/confirm the dev server and spot-check the actual routes touched
3. `git status --short` — confirm only the expected files changed
4. Commit with a descriptive multi-paragraph message (the commit log itself is a good changelog — see `git log --oneline` for the full history of client-requested changes)
5. Update project memory (see §4.5) so the next session has this context without re-deriving it

### 4.2 The "only touch the current scope's files" rule — and its exceptions
The default rule for the entire project has been: **don't modify a role's files unless the current request is about that role.** Several explicitly-authorized exceptions exist and are documented — do not treat them as blanket permission to freely cross-wire files, but do reuse the same shared-module pattern they established:

- `commodityRates.js` — Inspector↔Trader rate validation (first cross-module exception, Phase 5)
- `masterCommodities.js` — Super Admin's commodity list read live by Exit Gate/Inspector/Trader (Entry Gate deliberately excluded — its commodity data has a richer shape and higher regression risk)
- `traderApprovals.js` — Super Admin + Management share one trader-approval-workflow store
- Global CSS fixes (modal scrolling, dropdown chevrons, table header wrapping, color palette) — CSS-only, cross-cutting, explicitly authorized each time
- `entryFees.js`, `goodsMovement.js`, `followUps.js`, `localPurchases.js`, `reconciliationChain.js` — the most recent wave of cross-role stores, all born from one large "post-demo client feedback" round and its follow-ups (see §6)
- `accountsOperations.jsx`'s `useLedger()` — exported specifically so Management and Super Admin could read Accounts' live fee ledger for the reconciliation chain

**When in doubt: a new cross-file read/write needs to be an explicit, disclosed exception, not an inference.** Document it in memory when you make one (see §4.5).

### 4.3 Established code patterns — reuse these, don't reinvent
- **Shared reactive store pattern** (used by every cross-role data file): a module-level array + a `Set` of listener callbacks + `useSyncExternalStore`. Example skeleton:
  ```js
  let rows = [...seed]
  const listeners = new Set()
  function notify() { listeners.forEach(fn => fn()) }
  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
  function getRows() { return rows }
  export function useRows() { return useSyncExternalStore(subscribe, getRows) }
  export function addRow(row) { rows = [row, ...rows]; notify() }
  ```
- **Derived/computed store**: `goodsMovement.js` and `reconciliationChain.js` don't hold their own state — they `useMemo`-join two or more other stores' live data. This is the pattern for any new "reconciliation" or "summary" view.
- **Shared per-file UI primitives**: every role file defines its own local `Kpi`, `Field`, `PanelTitle`, `Status`, `Head`/`PageHead` components with the same shape across files (not literally shared — each file has its own copy, kept structurally consistent by convention). When adding a portal-wide capability (e.g. translation), the efficient move is editing these ~4-5 primitives once per file (7 files) rather than touching every call site.
- **Filters**: always use `src/filters.jsx`'s `<DateRangeField>` + `matchesDateRange()` + `marketOptions` for any date/market filter — never hand-roll a new `<input type="date">` filter.
- **Translation**: always route new user-facing strings through `src/i18n.js`'s `translateLabel(text, language)` and add dictionary entries to `translationEntries` — never build a second i18n mechanism.
- **Toasts**: use the shared `Toast({ message, onClose })` component (auto-dismisses after 4s) — never a bare permanent `success-banner` div for a transient message.
- **Modals**: reuse `.modal-backdrop` / `.pass-modal` / `.modal-actions` CSS classes for any new modal — this is what makes them all automatically scrollable with a sticky footer.
- **CSV export**: use the shared `exportRowsAsCsv(rows, fields, filename)` helper (Super Admin) rather than a dead/placeholder Export button.

### 4.4 Known gotchas — read before you hit them again
- **`crypto.randomUUID()` is unsafe anywhere in this app.** It only works in secure contexts (HTTPS or `localhost`) and throws immediately when the app is opened via the LAN IP over plain HTTP (needed for demoing from other devices). Use a local `uid()` helper (`Math.random().toString(36).slice(2, 10)`) instead — grep for `crypto.randomUUID` before ever reintroducing it.
- **Bare single-word CSS classes are dangerous** (e.g. `.amber`, `.green`). They were written for one purpose (timeline dot colors) but silently collided with an unrelated `tone` prop using the same word, causing a KPI card to render as a solid filled color instead of a bordered card. Before adding any new bare color/status-word CSS class, grep for that exact string across all `.jsx` files and scope it as a compound selector (`.parent.classname`) if there's any risk of collision.
- **Every `status-*`/badge className used in JSX needs a matching CSS rule** — this codebase has had more than one case of a badge class referenced in JSX with zero matching CSS (renders invisible/unstyled). Grep before assuming a new badge class is already styled.
- **PowerShell `Get-Content`/`Set-Content` round-trips silently corrupt non-ASCII text** (Hindi/Marathi strings, ₹ symbols, curly quotes) in Windows PowerShell 5.1, even with `-Encoding utf8` on the write side — the read side uses the wrong codepage. **Never use PowerShell to bulk-edit any file containing non-English text in this repo — always use the Edit tool**, even for large mechanical block deletions. If a PowerShell rewrite of such a file is unavoidable, verify immediately with `grep -c "â€"` and be ready to `git checkout -- <file>` if the file was already committed.
- **Text/plain blobs downloaded with a `.pdf`/`.xlsx` extension will fail to open** ("We can't open this file") — there is no real PDF/Excel generation in this prototype. Every download function now correctly uses `.txt` and honest button labels ("Download" / "Export Report") — if you add a new export/download button, follow that same honesty convention rather than reintroducing a `.pdf`-named text file.
- **Page-header description subtitles were removed app-wide** — the shared `Head`/`PageHead` components in all 7 role files no longer render a `description` prop even though many call sites still pass one (harmless, just unused). Don't reintroduce a subtitle globally; if one page specifically needs one, add it locally.

### 4.5 Memory system
This project maintains a persistent memory store outside the repo (`~/.claude/projects/.../memory/`, indexed by `MEMORY.md`) — one file per major decision or round of work, cross-linked. That memory is what this handoff document was synthesized from. **Treat memory entries as point-in-time notes, not live state** — always cross-check against the actual repo before asserting something is still true. When you finish a meaningful round of work, write a new memory file (or update an existing one if it's now stale/wrong) rather than letting the next session re-derive everything from scratch.

---

## 5. Feature Status By Role

All **7 roles are fully implemented** (this was completed several sessions ago; everything since then has been refinement/feedback rounds, not net-new roles).

| Role | Routes prefix | Status |
|---|---|---|
| Entry Gate Operator | `/entry-gate/*` | ✅ Complete + Goods Entry Fee (₹150 cash/QR), live entry store, per-commodity structured line items |
| Exit Gate Operator | `/exit-gate/*` | ✅ Complete — **redesigned twice**, see note below |
| Trader / Shopkeeper | `/trader/*` | ✅ Complete — portal-generated Billing is the sole revenue source of truth (no manual declaration), Local Purchase module, invoice edit/cancel, dual payment methods, dynamic fee reminders |
| Inspector | `/inspector/*` | ✅ Complete — daily commodity rate bands (live-read by Trader), field visits, inspection case review |
| Accounts Officer/Clerk | `/accounts/*` | ✅ Complete — Fee Ledger, manual/external payment reconciliation, receipts, Bank Reconciliation, now exports `useLedger()` for cross-role reconciliation |
| APMC Management | `/management/*` | ✅ Complete — executive dashboards with hand-rolled SVG charts, Trader Approval workflow, Bank Reconciliation, Pending-Fees→Inspector follow-ups, reconciliation chain views |
| Super Administrator | `/super-admin/*` | ✅ Complete — enterprise-admin-console feel, master data (commodity/market/gate/vehicle/category/payment-mode), fee versioning, user management, Audit Center, Language Management |

**Exit Gate history (important not to regress):** originally DMT-linked with verification/checklist → redesigned to an independent digital exit register (no DMT relationship at all) → a "scan the trader's bill like a toll plaza to open the gate" feature was added → **the client explicitly retracted that same day after seeing it live** ("there is no physical gate barrier at Exit Gate"), and it was fully reverted back to the simple independent register with just Bill Capture (photo/document upload). **Do not reintroduce gate-scan/barrier/authorization logic to Exit Gate without a new, equally explicit ask** — it has now been asked for and retracted once already.

**Trader Billing history:** an initial "manual Sales Declaration" design (Phase 4A) was judged too easy to under-report and was fully replaced the same day with portal-generated invoicing (Phase 4B) as the permanent design — billing/invoices are the ground truth for fees, never reintroduce a manual declaration path.

---

## 6. The Big Post-Demo Feedback Arc (most recent substantial work)

After the 7 roles were feature-complete and polished, the client did a live demo and sent several large rounds of feedback. This is the most relevant recent history for understanding "where we are":

1. **14-item post-demo round** — Fees terminology (portal-wide rename of "Commission" → "Fees"), Entry Gate ₹150 Goods Entry Fee with dynamic QR, Exit Gate de-gated (see above), dual bill printing for Trader (Exit Gate copy + Buyer copy), Local Purchase + payment-method reconciliation in Accounts, Goods Movement reconciliation surfaced in 5 logins, Management→Inspector Pending-Fees follow-up loop, Bank Reconciliation module. One item (#14, "remove redundant tabs") was explicitly deferred — the client said they'd send a specific list; **that list was never sent**, so no tabs have been removed. If it comes up again, don't guess which tabs — ask for the list.
2. **Portal-wide filters + i18n round** — `filters.jsx` (Date Range presets + Custom From/To, Market filter) rolled out across nearly every list/log page; `i18n.js` extracted from Super Admin's Language Management into a shared module; header language selector wired to actually translate the sidebar nav.
3. **Follow-up feedback round (7 items)** — Entry Log Details was found to be **completely static** (always showed the same hardcoded example regardless of which entry you clicked) and fixed to read real data; dashboard filter parity across all 7 dashboards; new Local Purchase module for Trader (replacing a manual number-entry box); invoice edit/cancel with proper sales-exclusion; dual Trader payment methods (QR / ICICI gateway); dynamic (not static) fee due-date reminders for Trader only; page-title translation expanded to all 7 role headings.
4. **Reconciliation chain round** — the client wanted Local Purchase claims validated against real registered traders (not free text) and a proper 5-point reconciliation (Entry of Goods → Sale of Goods → Fees Calculation → Total Sale → Payment Received) surfaced with gap-highlighting in Accounts, Management, and Super Admin's Trader Management, all reading the same underlying `useLedger()` data so the numbers agree everywhere.
5. **"Entire portal in Hindi/Marathi" + commodity-level reconciliation round** — translation coverage broadened from just nav/headings to every KPI label, form field label, panel title, and status badge (via the shared per-file `Kpi`/`Field`/`PanelTitle`/`Status` components) across all 7 role files; the reconciliation chain gained a second, parallel commodity-level breakdown (`useCommodityReconciliationChain()`), requiring entry rows to start carrying structured per-commodity weight (`commodityLines`) instead of just a flattened display string.
6. **Bug-fix round** — the "Download PDF"/"Export PDF"/"Export Excel" buttons across the whole app were producing plain-text files with a `.pdf`/`.xlsx` extension, causing "We can't open this file" errors on open. Fixed everywhere (10 occurrences across 5 files) to use `.txt` and honest labels.
7. **Design polish round** — Bank Reconciliation's table headers were wrapping onto 2-3 lines; fixed with a global `white-space: nowrap` on `.data-table th` (benefits every table in the app) plus zebra striping/row-hover with dark-mode variants.

---

## 7. Known Gaps / Disclosed Incompleteness (be honest about these if asked)

These were explicitly scoped down due to size, not forgotten — each is documented in memory with the reasoning:

- **Item 14 from the 14-item round ("remove redundant tabs")** — still pending; needs the client's specific list.
- **Portal-wide filters** — applied broadly but not to literally every list page (e.g. Super Admin's master-data tables still only have Status + search, no Date Range, since they aren't date-bearing lists).
- **Translation coverage** — nav, page headings, KPI labels, form field labels, panel titles, and status badges all translate to Hindi/Marathi now. **Table column headers (`<th>` text) and one-off inline JSX strings do not** — this would require editing every individual table definition across ~40 pages. The i18n dictionary already has entries ready for the most common column headers (`field.status`, `field.trader`, `field.date`, etc.) under `i18n.js`'s `translationEntries` — wiring them into actual `<th>` tags is the next step if the client pushes for 100% coverage.
- **Fee due-date reminders** — real/dynamic for Trader only. Other roles (Management, Accounts, Inspector, etc.) still have their earlier static/seeded notification lists, not a generator. If asked to extend, replicate `generateFeeReminders()`'s dedupe-by-synthetic-id pattern (`DUE-${ref}` / `OVERDUE-${ref}`) per role.
- **Commodity-level fee reconciliation is an approximation** — `totalSale × 1.25%` (0.75% + 0.50% combined), since the fee model has no real per-commodity rate tiers. Disclosed as illustrative, not a precise computation.
- **Trader's own invoice/statement data (`traderInvoices.js`, `useStatements`) is still isolated from Accounts' `useLedger()`** — they're two parallel, hand-synced datasets. Only Accounts↔Management↔Super Admin share the live ledger; Trader-side billing was deliberately left out of that link.
- **Local Purchase validation** only checks whether the claimed seller trader has *any* recorded goods-entry activity (a plausibility check), not a real cross-trader invoice match — because `traderInvoices.js` rows have no `trader`/seller field at all (this is a single-trader-login prototype; there's no real "other trader's" invoice data to match against). This is disclosed as a structural limitation, not a bug.

---

## 8. Current State / Where To Resume

**As of this document:** working tree is clean, all work through the design-polish round (§6 item 7) is committed to `master` (latest commit `b4c3648`), `npm run build` passes cleanly, and both the local (`http://localhost:5173/`) and LAN (`http://192.168.29.128:5173/` — confirm this IP hasn't changed if resuming on different network) dev URLs were verified live.

**There is no open/half-finished task.** The last several turns were discrete, fully-completed client requests (each committed individually — see `git log` for the exact sequence), not one continuous unfinished feature.

**To resume work on this project:**
1. `cd "c:\Users\Anshu.Dubey\Documents\APMC digital mandi initiative"`, confirm `git status` is clean and `npm run build` passes, as a sanity check that nothing changed outside a session.
2. Start the dev server (`npm run dev`) and confirm both localhost and LAN URLs load.
3. Read this document, then check `MEMORY.md` in the project's memory folder for anything more recent than 2026-08-10 if this handoff is being read later.
4. When the client's next request arrives, apply the process in §4.1–§4.3 — scope the change to the smallest set of files it actually needs, reuse the established shared-module/component patterns, and don't forget the build→dev-check→commit→memory-update cycle before calling it done.
5. If the request is large/multi-part (the recent pattern has been 5-14 item feedback lists), it's fine to scope down and disclose what's partial rather than trying to do everything perfectly in one pass — that's been the working norm throughout this project (see §7 for the current honest list of what's already been disclosed as incomplete).

**Natural next candidates if the client doesn't have a new request ready:**
- Item 14 (redundant tabs) — needs their list first
- Table-header (`<th>`) translation — the dictionary groundwork is already laid
- Extending dynamic fee reminders beyond Trader to other roles
