# API integration candidate — staff order-source policy

Review branch only. This integrates the actual Express entry point, removes the old public prototype order mount, and tests the application factory with synthetic PostgreSQL fixtures. Do not merge/deploy until the team reviews the changes and resolves release blockers.

## Role/source policy
This record supersedes the earlier candidate role matrix in Order_Status_and_Channels.md.
- CASHIER: counter and order desk.
- WAITER: captain only.
- OUTLET_MANAGER: counter, captain and order desk in their assigned outlet only.
- BANQUET_DESK: bookings only; no order creation or order status mutation through these endpoints.
- KITCHEN, VIEWER, ADMINISTRATOR: no order creation through the staff ordering endpoint. No administrator bypass.
- Order Desk: the BRD defines no dedicated role. On 1 January 2027 Pravin agreed to allow CASHIER and OUTLET_MANAGER as a team assumption, recorded in DECISIONS.md; client confirmation remains open.
- Table QR: mentor review pending; preserve the existing enum, validation and lower-level tests. Do not activate customer ordering or decide its release disposition here.

Order-source authorization is checked again using the live staff role in the same transaction as stock/order creation. Session-derived company and outlet IDs cannot be overridden by input. Preserve the previous candidate kitchen/serve/status-transition policy. A manager who creates an order may cancel their own order under the same existing transition rules; this status policy is still subject to team review. No automatic status change or stock re-credit on ordinary biryani cancellation is introduced.

## API paths
- GET / and GET /health remain available for service checks.
- POST /api/v1/auth/login, POST /api/v1/auth/logout, GET /api/v1/auth/me.
- GET /api/v1/outlets/:id and GET /api/v1/stations/:id use the existing tenant router.
- GET /api/v1/outlets/:id/menu: now requires staff authentication. The assigned outlet ID or code is accepted; unknown or other-outlet IDs return 404. Only explicitly tenant-mapped, available and on-sale menu items are returned. Order-entry roles receive open batches and remaining stock in tenths of a plate; other roles receive menu data only. No legacy company-name fallback. Alternate dates are accepted only in NODE_ENV=test.
- POST /api/v1/orders and PATCH /api/v1/orders/:orderId/status: use the authenticated router at the original order path. The public prototype is no longer mounted. The first-slice API still requires an explicit batch ID for every order line.

## Verification and release blockers
The updated Week 2 integration suite uses the real Express app, verifies all three staff sources and the manager's three permissions, denies customer QR and unauthorized roles, checks authentication, tenant menu scoping, server prices, stock, order status persistence and concurrency. Existing isolated test suites remain. Run against local test databases only.

The menu response/authorization changes need team review before deployment, including any external callers that relied on the old public menu API. Real client menu-to-tenant mapping, batch setup, confirmed status roles/station restrictions, customer QR flow and client confirmation of the Order Desk assignment remain unresolved. CR-001 Nihari reservation/portion handling is a separate task and is not implemented in this change. No database migrations or production configuration changes.
