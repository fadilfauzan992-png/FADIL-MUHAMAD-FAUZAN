# Security Specification — EduRent Laptop (Unit Layanan TIK Kampus)

## 1. Data Invariants
1. **Identity Integrity**: Every document in `laptops`, `borrowers`, `transactions`, and `incidents` must carry an `ownerId` equal to `request.auth.uid` on creation, and `ownerId` is strictly immutable on update.
2. **Verified Email Gate**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Zero-Trust List Queries**: Every `allow list` rule evaluates `resource.data.ownerId == request.auth.uid` (or `isAdmin()`), never delegating filtering solely to the client.
4. **Strict Keys & No Shadow Fields**: Every collection uses `keys().hasAll(...)` and `keys().hasOnly(...)` inside its `isValid[Entity]` helper, and every `allow update` branch enforces `affectedKeys().hasOnly(...)`.
5. **Immutable Timestamps & Temporal Integrity**: `createdAt` must equal `request.time` on create and remain unchanged on update; `updatedAt` must equal `request.time` on both create and update.
6. **Terminal State Locking**: Once an `IncidentReport` reaches `status == 'selesai'`, non-admin clients cannot mutate it further.
7. **Self-Assigned Privilege Prevention**: `UserProfile.role` is restricted to `'staff'` on client create and cannot be escalated on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a `laptops` document -> `PERMISSION_DENIED`.
2. **Owner Spoofing on Create**: User `uid_A` creates a `laptops` doc with `ownerId: "uid_B"` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: User includes `isAdmin: true` or `extraFlag: 1` in a `transactions` create payload -> `PERMISSION_DENIED`.
4. **Role Escalation on Profile**: User creates or updates `/users/{uid}` with `role: "admin"` -> `PERMISSION_DENIED`.
5. **Cross-Tenant List Query**: User `uid_A` runs an unfiltered `list` query on `/laptops` without `where('ownerId', '==', 'uid_A')` -> `PERMISSION_DENIED`.
6. **Cross-Tenant Read**: User `uid_A` attempts `get` on `borrowers/doc_owned_by_B` -> `PERMISSION_DENIED`.
7. **ID Path Poisoning**: User attempts to write to `/laptops/invalid id with spaces and $$$` or >128 chars -> `PERMISSION_DENIED`.
8. **Payload Bloat (Denial of Wallet)**: User sends a `model` string of 5,000 chars or `specs` array with 50 items -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: User submits `createdAt` set to a past client date instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: User updates `createdAt` or `ownerId` on an existing `laptops` doc -> `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Non-admin user tries to reopen a `selesai` `incidents` report back to `draft` -> `PERMISSION_DENIED`.
12. **Type Poisoning on Update**: User updates `batteryHealth` on a laptop to `"100%"` (string) or `-50` -> `PERMISSION_DENIED`.
