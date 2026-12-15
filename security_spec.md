# Security Specification — GOWTHAM DIGITAL STUDIOS

## 1. Data Invariants
1. **PII Isolation**: Customer orders (`/orders/{orderId}`), contact enquiries (`/enquiries/{enquiryId}`), and order attachments (`/order_attachments/{attachmentId}`) contain personal emails, phone numbers, and private project files. They MUST NEVER be readable (`get` or `list`), updatable, or deletable by anyone except verified studio administrators (`isAdmin()`).
2. **Initial State Integrity**: Visitors creating an order MUST only create documents with `status == 'Pending'`, `adminNotes == ''`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Enquiries MUST start with `status == 'New'`.
3. **Immutable Audit Fields**: `createdAt` and `orderRef` MUST NEVER be modified after creation.
4. **No Shadow Fields**: Every collection enforces strict `keys().hasAll(...) && keys().hasOnly(...)` on creation and `affectedKeys().hasOnly(...)` on update.
5. **Verified Admin Authentication**: Admin privilege requires `request.auth != null`, `request.auth.token.email_verified == true`, and either a bootstrapped studio owner email (`gauthamkumar2424@gmail.com`, `gowtham.kumar@cmr.edu.in`) or a record in `/admins/{request.auth.uid}`.
6. **Bounded Resource Sizes**: Every string, number, and array field enforces explicit size/range bounds to prevent resource exhaustion.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Order Read**: `GET /orders/ord_1` without auth -> `PERMISSION_DENIED`.
2. **Authenticated Non-Admin Order List**: `LIST /orders` signed in as `attacker@gmail.com` -> `PERMISSION_DENIED`.
3. **Order Status Bypass on Create**: `CREATE /orders/ord_2` with `status: "Completed"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Order**: `CREATE /orders/ord_3` with extra field `isPaid: true` -> `PERMISSION_DENIED`.
5. **Unverified Admin Email Spoof**: `LIST /orders` with `email: "gowtham.kumar@cmr.edu.in"` and `email_verified: false` -> `PERMISSION_DENIED`.
6. **Privilege Escalation via `/admins`**: Non-admin `CREATE /admins/attacker_uid` with `role: "admin"` -> `PERMISSION_DENIED`.
7. **Service Price Tampering**: Non-admin `UPDATE /services/svc_1` setting `priceInr: 0` -> `PERMISSION_DENIED`.
8. **Portfolio Defacement**: Non-admin `CREATE /portfolio/hack_1` -> `PERMISSION_DENIED`.
9. **Business Email Hijack**: Non-admin `UPDATE /settings/business` changing `whatsapp` -> `PERMISSION_DENIED`.
10. **Enquiry PII Scraping**: Non-admin `LIST /enquiries` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: `CREATE /orders/` with 200-char ID or invalid characters `../admin` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: `CREATE /orders/ord_4` with `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
13. **Visitor Counter Inflation**: Unauthenticated `UPDATE /visitor_stats/2026-12-14` setting `visits: existing().visits + 50` -> `PERMISSION_DENIED` (`visits == existing().visits + 1` enforced).
14. **Visitor Analytics Read**: Non-admin `LIST /visitor_stats` or `LIST /visitor_events` -> `PERMISSION_DENIED`.
