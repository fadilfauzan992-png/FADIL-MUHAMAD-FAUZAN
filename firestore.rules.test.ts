/**
 * Security Rules Specification Verification (Phase 0 TDD)
 * Documents the 12 adversarial Dirty Dozen assertions against firestore.rules.
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: 'Unverified Email Write',
    collection: 'laptops',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'isVerifiedUser() enforces request.auth.token.email_verified == true',
  },
  {
    name: 'Owner Spoofing on Create',
    collection: 'laptops',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'incoming().ownerId == request.auth.uid',
  },
  {
    name: 'Shadow Field Injection',
    collection: 'transactions',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'data.keys().hasOnly(...) inside isValidTransactionLog()',
  },
  {
    name: 'Role Escalation on Profile',
    collection: 'users',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'data.role == "staff" and incoming().role == existing().role',
  },
  {
    name: 'Cross-Tenant List Query',
    collection: 'laptops',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'allow list checks existing().ownerId == request.auth.uid || isAdmin()',
  },
  {
    name: 'Cross-Tenant Read',
    collection: 'borrowers',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'allow get checks existing().ownerId == request.auth.uid || isAdmin()',
  },
  {
    name: 'ID Path Poisoning',
    collection: 'laptops',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'isValidId() checks regex ^[a-zA-Z0-9_\\-]+$ and length <= 128',
  },
  {
    name: 'Payload Bloat (Denial of Wallet)',
    collection: 'laptops',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'size() <= 120 on model and specs.size() <= 6',
  },
  {
    name: 'Client Timestamp Forgery',
    collection: 'transactions',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    name: 'Immutable Field Tampering',
    collection: 'laptops',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt',
  },
  {
    name: 'Terminal State Bypass',
    collection: 'incidents',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'existing().status != "selesai" on non-admin updates',
  },
  {
    name: 'Type Poisoning on Update',
    collection: 'laptops',
    expectedStatus: 'PERMISSION_DENIED',
    ruleGuard: 'isValidLaptopAsset(incoming()) wraps entire update block',
  },
] as const;
