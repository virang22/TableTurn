# Biryani Batch Integration Plan

Date: 31 December 2026
Author: Virang Baldaniya
Scope: Approved First Slice
Status: Proposed Technical Design

## 1. Objective

Support one biryani order from a batch at one outlet
for the approved Day 10 demonstration.

## 2. Confirmed Requirements

- Separate chicken, mutton and veg biryani batches.
- Link biryani batches to capacity and remaining plates.
- Enforce the same-outlet handi restriction.

## 3. Assumptions and Open Questions

- Default capacity is 28 plates per 10 kg batch.
- Unsold plates are lost when a batch closes.
- Confirm half-plate stock consumption rules.
- Confirm cancellation and stock restoration rules.
- Confirm batch selection and closure rules.

## 4. Proposed Batch Fields

- Batch ID
- Company reference
- Outlet reference
- Menu item reference
- Total capacity
- Remaining plates
- Batch status
- Creation timestamp

Final field names depend on the shared Prisma schema.

## 5. Proposed Order Workflow

1. Validate order input.
2. Verify company and outlet access.
3. Retrieve menu item and server-side price.
4. Identify an eligible batch at the same outlet.
5. Validate available batch capacity.
6. Calculate order total.
7. Allocate stock and save order atomically.
8. Return the saved order.

## 6. Stock Protection

Use a database transaction and conditional stock
update to prevent concurrent orders from overselling.

If order creation fails, roll back stock allocation.

## 7. Proposed Test Cases

- Accept an order with sufficient batch stock.
- Reject an order exceeding remaining stock.
- Reject an order from a closed batch.
- Reject a batch from another outlet.
- Reject a batch from another company.
- Reject mismatched biryani type.
- Prevent overselling during concurrent orders.
- Roll back stock changes when order storage fails.

## 8. Dependencies

- Shared Company, Outlet and Station models.
- Authenticated company and outlet context.
- Permanent Order and OrderItem models.
- Team agreement on batch schema ownership.

## 9. Scope Limitations

This plan covers the approved first-slice demonstration.
Broader batch management, banquet allocation and CR-001
Nihari reservations require separate scope confirmation.

No database migrations are included in this document.
