# Week 2: approved order channels and status updates

Local review candidate for PR #6. The authenticated order router remains unmounted in the production application. No production deployment or database migration is part of this change.

## Local HTTP contract
- First-slice batch-backed `POST /orders` persists `counter`, `captain` or `order_desk` with authenticated staff and scoped server-side prices. Explicit batch IDs remain required for every first-slice order line.
- `PATCH /orders/:orderId/status` accepts a JSON body such as `{"status":"preparing"}` and a valid staff bearer session.
- Valid status updates return 200; invalid input 400; missing or invalid session 401; forbidden role or transition permission 403; unknown or other-tenant/outlet order 404; illegal/concurrent transition 409.
- Existing lifecycle rules are retained: pending to preparing or cancelled; preparing to ready or cancelled; ready to served; served/cancelled are terminal. Same-status requests are rejected.
- Tenant context is derived only from the verified session; the service rechecks active staff/company/outlet and the live role. The write compares the current status inside a serializable transaction. Only order status/updatedAt change; an invalid transition makes no change to the order or stock.

## Local role assumption (requires team/client confirmation)
- Counter = cashier; captain = waiter; order desk = banquet desk.
- Kitchen starts preparation and marks ready; a waiter serves; the original order-entry staff member may cancel their own order where permitted by the lifecycle. No automatic administrator bypass.
- These are test candidate permissions, not confirmed operational policy. Station-specific kitchen access and final permission matrix remain open. Do not mount in production until confirmed.
- Ordinary biryani order cancellation does not automatically return allocated stock. The separate CR-001 cancellation/no-show release rules apply specifically to held Nihari portions and are not implemented here.
- Zeba approved moving Table QR ordering to the next release on 31 December 2026, as part of CR-001. The legacy enum remains for compatibility; the first-slice authenticated creation API denies QR.

## Verification
`npm run test:week2` uses synthetic data in local tableturn_order_test only, verifies all three approved channels, price/tenant tampering, status transitions, authorization, rollback, unchanged database records and concurrency. It cleans its own fixtures.

Run the existing unit, order, first-slice and authentication integration suites as well. Actual client menu mapping, approved staff roles, CR-001 integration, removal of legacy public order endpoints, production routing and final deployment are separate follow-ups.
