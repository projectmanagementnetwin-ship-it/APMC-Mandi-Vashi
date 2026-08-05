# APMC Digital Mandi Initiative — Project Context

## Business Objective

APMC Vashi regulates wholesale Dry Fruits and Spices trading and collects statutory fees from licensed traders. The initiative is a Digital Market Revenue Assurance & Operations System that must digitize the market journey from vehicle arrival to fee receipt and transaction closure.

The core business objective is revenue assurance: link operational evidence to trader declarations so APMC can verify collections with substantially better traceability, transparency, and timeliness. The current statutory rates are Market Fee **0.75%** and Supervision Fee **0.50%**. The SOW records an estimated annual fee potential of ₹80 crore, current collection of ₹36 crore, and estimated leakage of approximately ₹44 crore.

## Existing Problems

- Gate-in data is entered in a standalone process; exit is recorded separately in a handwritten register.
- Paper passes, purchase bills, declarations, payments, receipts, and inspection records are not connected by a common record.
- Traders self-declare monthly sales and local purchases; there is no systematic reconciliation to actual market arrivals.
- Inspection is reactive, manual, and triggered only by suspicious patterns.
- Fee calculation, collection, reporting, and management visibility are largely manual.

## Proposed Solution

The proposed system centres on a **Digital Market Transaction (DMT)**. Every vehicle entering the market creates one unique DMT; a DMT may contain multiple commodity line items. It connects vehicle and commodity arrival, trader and shop, gate pass, goods receipt confirmation, vehicle exit, declarations, reconciliation, investigation, payment, receipt, and audit history.

The solution is a role-based web application with multilingual capability (English, Hindi, Marathi), multi-gate support, role dashboards, reports, and simulated payment/document/print interactions for the prototype.

## User Roles

| Role | Primary responsibility |
| --- | --- |
| Entry Gate Operator | Creates DMTs, captures vehicle/commodity arrival, and issues digital gate passes. |
| Exit Gate Operator | Finds an active DMT, verifies the vehicle and gate pass, and completes vehicle exit. |
| Trader / Shopkeeper | Confirms goods receipt, tracks DMTs, submits monthly sales/local-purchase declarations, pays fees, and accesses receipts. |
| Inspector | Maintains daily commodity reference rate bands, reviews variances, investigates cases, and records findings/evidence. |
| Accounts Officer | Verifies declarations, runs/reviews reconciliation, calculates fees, verifies payments, and issues receipts. |
| APMC Management | Monitors operations, revenue, variances, investigations, compliance, and business analytics. |
| Super Administrator | Manages users, roles, masters, configuration, audit/activity monitoring, and administrative reporting. |

The Prototype Architecture calls the Accounts Officer role “Accounts Clerk.” This prototype should treat these as the same role, using **Accounts Clerk** in the role selector and navigation to match the requested implementation sequence, while preserving the SOW responsibilities of Accounts Officer.

## Functional Modules

- Dashboard and role-specific KPIs, alerts, quick actions, charts, activity, and notifications.
- User & Access Management: mock authentication, users, roles, permissions, and user lifecycle.
- Master Management: users, roles, traders, shops, commodities/categories/grades, gates, vehicle types, units, rates, fee configuration, financial years, languages, system configuration, market areas, document types, reason codes, and investigation statuses.
- Gate Operations: vehicle entry, commodity registration, digital gate pass, vehicle exit, and movement tracking.
- Digital Transaction Management: DMT search, details, linked data, lifecycle, and status tracking.
- Trader Management, declaration management, fee/payment/receipt management.
- Revenue Assurance and Investigation Management.
- Operational, financial, trader, gate, revenue, investigation, administrative, and management reports.
- System Administration: configuration, multilingual UI, audit logs, activity monitoring, and notification settings.

## Business Workflow

1. Entry Gate Operator records vehicle, driver/transporter, gate, arrival date/time, trader/shop, commodity lines, quantity/unit/bags, purchase bill, and supporting documents; the system creates a DMT and digital gate pass.
2. Trader receives and acknowledges the commodity, optionally recording a discrepancy.
3. Exit Gate Operator searches active market-wide DMTs, verifies vehicle and gate pass, records exit, and closes gate movement. Exit may happen at any authorised exit gate.
4. Trader submits monthly Sales Declaration and Local Purchase Declaration for the applicable period.
5. The system aggregates relevant DMTs and creates a Reference/Expected Transaction Value Range using quantity, declaration period, and Inspector-maintained reference rate bands.
6. The Revenue Assurance process compares declared values against the expected range and configured tolerance. Normal cases proceed; abnormal cases are flagged for Inspector review/investigation.
7. Accounts verifies declarations and, only after verification, calculates Market Fee and Supervision Fee. Flagged cases require the investigation path before verification completion.
8. Trader pays through the simulated ICICI/QR payment journey. A digital receipt is generated only after successful payment confirmation; failed/incomplete payments never generate a statutory receipt.
9. The DMT is closed and remains available with linked audit history and reports.

### DMT Status Hierarchy

`Created → Commodity Registered → Goods Received → Vehicle Exited → Declaration Pending → Declaration Submitted → Under Revenue Assurance → [Under Investigation, when flagged] → Payment Pending → Paid → Closed`

## Revenue Assurance Logic

- Inspector supplies a daily minimum/maximum reference rate per commodity; these are reference values, not statutory selling prices.
- Expected transaction value range is derived from recorded quantity and the applicable reference rate range, for the declaration period.
- The system compares DMT arrivals, declared sales, local purchases, reference range, and relevant transaction history using configurable tolerance rules.
- High variance produces a Revenue Assurance Case and routes it to the Inspector. The Inspector records observations, field visits, stock checks, documents/photos, findings, recommendation, and closure.
- Accounts is the financial verification authority. Fee calculation follows declaration verification, and payment/receipt follow approved payable fees.
- Super Admin owns configurable fee percentages, thresholds, and operational parameters. Every business-critical change must be auditable with old/new value, user, date, and time.

## Navigation Structure

`Login → role selection → role dashboard → role modules/submodules → transaction/detail/report → logout`

Authenticated screens share a role-specific sidebar, common header (search, language, notifications, optional theme toggle, profile/logout), breadcrumb, page header, and content layout. Navigation must support both menu access and the next step in a workflow, with no required screen more than three levels deep.

## Screen Hierarchy

- Entry Gate: Dashboard; Vehicle Entry; Commodity Registration; Gate Pass; Digital Transactions; Entry History/Reports.
- Exit Gate: Dashboard; Search Open Records; Exit Verification; Closed Transactions; Exit History/Reports.
- Trader: Dashboard; Profile; Commodity Receipt; Digital Transaction History; Monthly Declaration; Declaration History; Payments; Digital Receipts.
- Inspector: Dashboard; Daily Commodity Rate Bands; Revenue Assurance; Investigation Cases; Field Visit Records; Inspection Reports.
- Accounts Clerk: Dashboard; Declaration Verification; Reconciliation/Flagged Cases; Fee Management; Payment Collection/Verification; Digital Receipts; Financial Reports.
- APMC Management: Executive Dashboard; Revenue Analytics/Monitoring; Collection Reports; Variance Monitoring; Compliance/Investigation Monitoring; Market Insights.
- Super Administrator: Dashboard; Masters; User Management; Role & Permission Management; System Configuration; Audit Logs; Reports.

## Prototype Objective

This is a high-fidelity, fully clickable React + Vite prototype for requirement validation, stakeholder demonstration, UI/UX review, and end-to-end workflow demonstration. It is not a production solution: it must have no backend, database, live APIs, or production authentication. It must instead use realistic, consistent mock data and simulated calculations/actions while ensuring every SOW-defined module and screen is navigable and no screen is a placeholder.
