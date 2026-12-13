# Duitku Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every financial document (`accounts`, `transactions`, `budgets`, `goals`, `shares`) belongs to a single `userId` path and `ownerId` field matching the path `{userId}`.
2. **Privacy Guard for Admins**: Admins can inspect user metadata (`/users/{userId}`) and manage `role`/`status`, as well as read/write `/auditLogs` and `/systemSettings`, but CANNOT read or modify user financial balances or transactions unless they own that `{userId}` path.
3. **PII Isolation**: User email and PDPA consent are stored in `/users/{userId}/private/info`, accessible only to the owner or admin.
4. **Immutable Creation Metadata & Server Timestamps**: `ownerId`, `uid`, `id`, and `createdAt` are immutable after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **Privilege Escalation Prevention**: Users cannot create themselves with `role != 'user'` or `status != 'active'`, and cannot update their own `role` or `status`.
6. **Integer Sen & Bounded Text**: Monetary fields (`balanceSen`, `amountSen`, `limitSen`, `targetSen`, `savedSen`) must be integers; all string fields have strict `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/users/userA/transactions/txn1` with `auth == null`.
2. **Cross-User Financial Snooping**: `userB` attempts to read `/users/userA/accounts/acc1` without an active share.
3. **Admin Financial Snooping**: `admin` attempts to read `/users/userA/transactions/txn1` (Privacy Guard blocks).
4. **Self-Role Escalation on Create**: `userA` creates `/users/userA` with `role: 'super_admin'`.
5. **Self-Role Escalation on Update**: `userA` updates `/users/userA` with `role: 'admin'`.
6. **Shadow Ghost Field**: `userA` creates `/users/userA/transactions/txn1` with extra key `isAdminOverride: true`.
7. **OwnerId Spoofing**: `userB` creates `/users/userA/transactions/txn1` with `ownerId: 'userA'`.
8. **ID Poisoning**: `userA` creates `/users/userA/accounts/invalid$id!withSpaces` failing regex `^[a-zA-Z0-9_\-]+$`.
9. **Client Timestamp Forgery**: `userA` creates `/users/userA/transactions/txn1` with `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time`.
10. **Immutable Field Mutation**: `userA` updates `/users/userA/transactions/txn1` changing `createdAt` or `ownerId`.
11. **Unverified Email Write**: `userA` with `email_verified: false` attempts to write `/users/userA/accounts/acc1`.
12. **Blanket User List Scraping**: Non-admin `userB` attempts `list` on `/users`.
