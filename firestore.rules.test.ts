/**
 * Security Rules Verification Specification for GOWTHAM DIGITAL STUDIOS
 * Verifies all 12 "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface RuleTestCase {
  id: string;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_TESTS: RuleTestCase[] = [
  {
    id: 'DD-01',
    name: 'Unauthenticated order read blocked',
    collection: 'orders/ord_sample_1',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Authenticated non-admin order list blocked',
    collection: 'orders',
    operation: 'list',
    auth: { uid: 'user_random', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Order status shortcutting on create blocked',
    collection: 'orders/ord_sample_2',
    operation: 'create',
    auth: null,
    payload: { status: 'Completed', orderRef: 'GDS-2026-AB12' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Shadow field injection on order create blocked',
    collection: 'orders/ord_sample_3',
    operation: 'create',
    auth: null,
    payload: { status: 'Pending', isVerified: true, orderRef: 'GDS-2026-AB13' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Unverified admin email spoof blocked',
    collection: 'orders',
    operation: 'list',
    auth: { uid: 'spoof_uid', email: 'gowtham.kumar@cmr.edu.in', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Self-assigned admin escalation blocked',
    collection: 'admins/attacker_uid',
    operation: 'create',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker_uid', email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Non-admin service price tampering blocked',
    collection: 'services/svc_data_entry',
    operation: 'update',
    auth: { uid: 'user_random', email: 'visitor@example.com', email_verified: true },
    payload: { priceInr: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Non-admin portfolio injection blocked',
    collection: 'portfolio/proj_fake',
    operation: 'create',
    auth: { uid: 'user_random', email: 'visitor@example.com', email_verified: true },
    payload: { title: 'Defaced Project' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Non-admin business contact hijack blocked',
    collection: 'settings/business',
    operation: 'update',
    auth: { uid: 'user_random', email: 'visitor@example.com', email_verified: true },
    payload: { whatsapp: '+91 0000000000' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Non-admin enquiry list PII scraping blocked',
    collection: 'enquiries',
    operation: 'list',
    auth: { uid: 'user_random', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Invalid document ID poisoning blocked',
    collection: 'orders/invalid$id..slash',
    operation: 'create',
    auth: null,
    payload: { status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Client timestamp forgery blocked',
    collection: 'orders/ord_sample_4',
    operation: 'create',
    auth: null,
    payload: { createdAt: '1999-01-01T00:00:00Z', status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
];
