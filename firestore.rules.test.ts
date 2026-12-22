/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Maps each payload in security_spec.md to expected Firestore rules evaluation.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Privilege Escalation on Signup',
    collection: '/users/u1',
    operation: 'create',
    auth: { uid: 'u1', email: 'guest@example.com', email_verified: true },
    payload: { uid: 'u1', name: 'Attacker', email: 'guest@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().role == 'customer' || isAdmin()",
  },
  {
    id: 2,
    name: 'Role Tampering on Profile Update',
    collection: '/users/u1',
    operation: 'update',
    auth: { uid: 'u1', email: 'guest@example.com', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().role == existing().role && affectedKeys().hasOnly(['name', 'phone', 'addresses', 'wishlist', 'updatedAt'])",
  },
  {
    id: 3,
    name: 'Spoofed Unverified Admin',
    collection: '/orders',
    operation: 'list',
    auth: { uid: 'spoof', email: 'nusratfatimanur14@gmail.com', email_verified: false },
    payload: {},
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() requires request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    collection: '/users/u1',
    operation: 'get',
    auth: { uid: 'u2', email: 'other@example.com', email_verified: true },
    payload: {},
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) || isAdmin()',
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Order',
    collection: '/orders/o2',
    operation: 'create',
    auth: { uid: 'u1', email: 'user@example.com', email_verified: true },
    payload: { id: 'o2', isPaidOverride: true },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidOrder() data.keys().hasOnly([...])',
  },
  {
    id: 6,
    name: 'Negative Price / Empty Items Poisoning',
    collection: '/orders/o3',
    operation: 'create',
    auth: { uid: 'u1', email: 'user@example.com', email_verified: true },
    payload: { id: 'o3', total: -50, items: [] },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'data.total >= 0 && data.items.size() >= 1',
  },
  {
    id: 7,
    name: 'ID Poisoning Attack',
    collection: `/orders/${'a'.repeat(200)}`,
    operation: 'create',
    auth: { uid: 'u1', email: 'user@example.com', email_verified: true },
    payload: { id: 'a'.repeat(200) },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(orderId) enforces id.size() <= 128',
  },
  {
    id: 8,
    name: 'Client-Side Timestamp Forgery',
    collection: '/reservations/r1',
    operation: 'create',
    auth: { uid: 'u1', email: 'user@example.com', email_verified: true },
    payload: { id: 'r1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time',
  },
  {
    id: 9,
    name: 'Non-Admin Menu Tampering',
    collection: '/products/ribeye-steak',
    operation: 'update',
    auth: { uid: 'u1', email: 'user@example.com', email_verified: true },
    payload: { price: 0.01 },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update: if ... isAdmin()',
  },
  {
    id: 10,
    name: 'Coupon Scraping via List',
    collection: '/coupons',
    operation: 'list',
    auth: null,
    payload: {},
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if isAdmin()',
  },
  {
    id: 11,
    name: 'Newsletter PII Scraping',
    collection: '/newsletter',
    operation: 'list',
    auth: { uid: 'u1', email: 'user@example.com', email_verified: true },
    payload: {},
    expected: 'PERMISSION_DENIED',
    enforcedByRule: 'allow get, list: if isAdmin()',
  },
  {
    id: 12,
    name: 'Terminal State Bypass on Delivered Order',
    collection: '/orders/o1',
    operation: 'update',
    auth: { uid: 'u1', email: 'user@example.com', email_verified: true },
    payload: { orderStatus: 'Cancelled' },
    expected: 'PERMISSION_DENIED',
    enforcedByRule: "existing().orderStatus == 'Order Placed'",
  },
];
