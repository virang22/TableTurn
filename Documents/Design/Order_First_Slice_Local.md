# First-slice local order integration

Candidate for team review only. The original application entry point is unchanged; the authenticated order router is deliberately not mounted in production. Existing legacy persistence tests remain valid; the new first-slice route uses the stock-aware service and requires an explicitly selected batch on every line.

- Staff context comes from the verified session, never the body.
- Proposed local matrix: CASHIER/counter, WAITER/captain, BANQUET_DESK/order_desk. QR, administrator bypass and all other source-role pairs denied. Confirm with team before public release.
- Menu and batch must match company, outlet and menu item. An allocation records consumed stock and references the matching tenant order and batch. Full plate = 10 tenths, half = 6 tenths. A 28-plate sample batch is 280 tenths.
- Stock decrement and order/items/allocation are one serializable transaction. No negative stock. A serialization conflict yields 409; no automatic retry that might duplicate an ambiguous submission.
- Batch preparation/closing UI, distinct batch recipes and production menu mappings, order status APIs, cancellation/refund/restock policy, customer QR access, handi sizes and future advance bookings remain separate pending work or approval. No stock restoration is assumed.
- Local tests use synthetic fixtures and remove only those fixtures. Existing test database and migration history are retained.
- Before release: agree source-role matrix and actual biryani batch-to-menu mapping, define stock operation and idempotency policies, replace legacy public order route rather than exposing both, run review and staging acceptance.
