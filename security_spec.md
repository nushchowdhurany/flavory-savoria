# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Identity Integrity**: Users can only create `/users/{userId}` with `uid == request.auth.uid` and `role == 'customer'`. Self-escalation to `admin` is strictly blocked.
2. **PII Isolation**: `/users/{userId}`, `/orders/{orderId}`, `/reservations/{reservationId}`, `/newsletter/{id}`, and `/contact_messages/{id}` contain PII and never permit blanket reads. Public order tracking uses PII-free `/order_tracking/{orderNumber}` and slot availability uses PII-free `/reservation_slots/{slotId}`.
3. **Admin Authority**: Admin privileges are verified strictly via `request.auth.token.email_verified == true` against bootstrapped admin email (`nusratfatimanur14@gmail.com`) or existence in `/admins/{uid}`.
4. **Menu & Pricing Integrity**: Only admins may create, modify, or delete `/categories`, `/products`, `/coupons`, and `/settings`.
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time` via `serverTimestamp()`.
6. **Terminal State Locking**: Once an order reaches `Delivered` or `Cancelled`, or a reservation reaches `Completed` or `Cancelled`, non-admins cannot mutate it.
7. **Shadow Field Prevention**: Every `create` validates exact allowed keys via `hasAll` + `hasOnly`, and every `update` validates `affectedKeys().hasOnly(...)` paired with the entity validation helper.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Signup**: `POST /users/u1` with `{ uid: "u1", role: "admin", ... }` -> `PERMISSION_DENIED`.
2. **Role Tampering on Profile Update**: `PATCH /users/u1` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
3. **Spoofed Unverified Admin**: Auth with `email: "nusratfatimanur14@gmail.com"`, `email_verified: false` reading `/orders` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated `u2` reading `/users/u1` or `/orders/o1` (owned by `u1`) -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Order**: `POST /orders/o2` with extra field `{ isPaidOverride: true }` -> `PERMISSION_DENIED`.
6. **Negative Price / Quantity Poisoning**: `POST /orders/o3` with `total: -50` or `items: []` -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: `POST /orders/<200-char-junk>` -> `PERMISSION_DENIED`.
8. **Client-Side Timestamp Forgery**: `POST /reservations/r1` with `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED`.
9. **Non-Admin Menu Tampering**: Customer attempting `PATCH /products/ribeye-steak` `{ price: 0.01 }` -> `PERMISSION_DENIED`.
10. **Coupon Scraping via List**: Unauthenticated user listing `/coupons` -> `PERMISSION_DENIED`.
11. **Newsletter PII Scraping**: Non-admin user reading `/newsletter` -> `PERMISSION_DENIED`.
12. **Terminal State Bypass**: Customer updating an `Order` already in `Delivered` status -> `PERMISSION_DENIED`.
