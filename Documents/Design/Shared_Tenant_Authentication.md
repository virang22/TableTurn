# TableTurn - Shared Tenant Schema and Authentication

Author: Virang Baldaniya
Date: 31 December 2026
Branch: feature/shared-tenant-schema
Status: Draft - Ready for team review

## 1. Implemented Database Models

- Company
- Outlet
- Station
- Staff
- StaffSession
- StaffRole enum

## 2. Database Constraints

- Unique company code
- Unique outlet code within a company
- Unique station code within an outlet
- Unique staff credential within a company
- Staff outlet must belong to the same company
- Unique session token hash

## 3. Authentication

- Password hashing using scrypt
- Company-scoped staff login
- Random session token generation
- Hashed session token storage
- Proposed eight-hour session expiry
- Session revocation and logout
- Active staff, company and outlet validation

## 4. Proposed API Endpoints

- POST /api/v1/auth/login
- POST /api/v1/auth/logout
- GET /api/v1/auth/me
- GET /api/v1/tenant/outlets/:id
- GET /api/v1/tenant/stations/:id

These routes are implemented and locally tested.
They are not mounted on the public application.

## 5. Role-Based Authorization

Supported roles:

- Administrator
- Outlet Manager
- Waiter
- Cashier
- Kitchen
- Banquet Desk
- Viewer

Generic authorization middleware requires explicitly
allowed roles. No automatic administrator bypass.

Actual endpoint permissions require client confirmation.

## 6. Tenant Isolation

- Tenant context comes from verified staff sessions.
- Client-supplied tenant headers are ignored.
- Cross-company outlet and station access returns 404.
- Access is restricted to the assigned outlet.
- Cross-outlet role permissions remain unconfirmed.

## 7. Testing Results

- Regular automated tests: 93 passed
- Authentication HTTP integration: 12 passed
- PostgreSQL session integration: 14 passed
- Tenant isolation integration: 13 passed
- Total reported test results: 132 passed
- Failed tests: 0
- npm audit: 0 reported vulnerabilities

Integration tests use an isolated local PostgreSQL
database and roll back synthetic test records.

## 8. Test Commands

npm test
npm run test:integration

Integration tests require the dedicated local
tableturn_tenant_test database on port 5433.

## 9. Pending Decisions and Security Work

- Client confirmation of staff login identifiers
- Administrator and Viewer cross-outlet permissions
- Staff account administration policy
- Password change and account reactivation session policy
- Production distributed and account-level rate limiting
- Password verification concurrency limits
- Trusted proxy configuration
- Public application route integration
- Order and Menu API tenant isolation
- Team review and approval

The current login rate limiter is local and in-memory.
It allows five attempts per IP in fifteen minutes,
including successful attempts.

## 10. Integration Plan

1. Review schema and migrations with the team.
2. Resolve overlapping schema work.
3. Confirm staff access policies.
4. Complete production security improvements.
5. Integrate authentication with order and menu APIs.
6. Run full regression and deployment testing.
7. Merge and deploy after team approval.

No production database migration or deployment
is included in this draft implementation.
