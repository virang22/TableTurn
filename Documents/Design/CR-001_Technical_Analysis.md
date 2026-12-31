# CR-001 - Nihari Table Booking Impact Analysis

Date: 31 December 2026
Author: Virang Baldaniya
Status: Proposed - Awaiting Release Approval

## 1. Requirement

Table bookings must guarantee a fixed number of
Nihari portions. The kitchen must hold reserved
portions, and the counter can sell only the remainder.

Advance payment is excluded from the proposed scope.

## 2. Current Implementation

- Database-backed menu pricing is implemented.
- Full and half plate pricing is supported.
- Menu availability and time-slot validation are implemented.
- Company and outlet query filtering is implemented.
- 76 automated tests have passed.
- Permanent order storage is pending.
- Kitchen stock and reservation integration are pending.

## 3. Proposed Changes

- Add table booking and Nihari reservation models.
- Track planned, reserved and sold portions.
- Associate reservations with outlet and service date.
- Calculate available portions for counter orders.
- Use atomic database transactions to prevent overselling.
- Support kitchen reservation visibility.
- Release reserved stock according to approved policies.

## 4. Stock Calculation

Available portions =
Planned portions - Active reserved portions - Sold portions

When a reserved portion is served, reduce the active
reservation and increase sold portions atomically.

Example:
Planned portions: 100
Reserved portions: 30
Sold portions: 20
Available portions: 50

## 5. Dependencies

- Shared Company, Outlet and Station schema.
- Staff authentication and access rules.
- Permanent order storage.
- Kitchen stock management.
- Client confirmation of cancellation and no-show rules.
- Confirmation of future-date kitchen capacity.

## 6. Estimated Development Effort

Schema and reservation model: 0.5-1 day
Menu availability changes: 0.5 day
Booking and reservation handling: 1 day
Order handling and concurrency: 1 day
Kitchen integration: 0.5-1 day
Automated and integration testing: 1 day

Calculated total: 4.5-5.5 developer-days
Planning estimate: 5-6 developer-days

Estimate assumes the required shared infrastructure
is ready. Dependency delays are excluded.

## 7. Proposed Test Cases

- Successful Nihari reservation.
- Reject reservation exceeding planned capacity.
- Correct remaining stock calculation.
- Reject counter orders exceeding available portions.
- Concurrent booking and order protection.
- Reserved portion fulfilment without double counting.
- Cancellation and no-show handling.
- Cross-outlet and cross-company isolation.
- Correct future-date reservation.
- Transaction rollback on failure.

## 8. Risks

- Overselling caused by concurrent requests.
- Incorrect kitchen capacity.
- Unreleased reservations after cancellations.
- Shared schema integration delays.
- Unconfirmed portion units for half plates.
- Existing release milestone delays.

## 9. Release Trade-off

Table QR ordering may be moved to the next release,
subject to Zeba's approval and confirmation that the
saved development effort covers CR-001.

## 10. Approval

This document is a preliminary technical assessment.
No CR-001 implementation is authorized by this document.
Final scope approval must be obtained before development.
