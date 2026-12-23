# Security Specification — LEARNIX (Akshaya Institute of Technology, Tumkur)

## 1. Data Invariants
1. Every `/users/{userId}` document can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`. No blanket reads or listing of user profiles are allowed.
2. Every `/users/{userId}/tasks/{taskId}` document requires its parent `/users/{userId}` document to exist, requires `ownerId == request.auth.uid`, and enforces strict field allowlists, sizes, and server timestamps.
3. Every `/users/{userId}/bookmarks/{bookmarkId}` document requires its parent `/users/{userId}` document to exist, requires `ownerId == request.auth.uid`, and enforces immutable creation timestamps.
4. `uid`, `ownerId`, and `createdAt` are immutable after creation; `updatedAt` and `createdAt` must equal `request.time`.
5. Document IDs match `^[a-zA-Z0-9_\-]+$` and are bounded to 128 characters.

## 2. Dirty Dozen Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. **Cross-user profile read**: User A calls `get('/users/userB')`.
2. **Profile list scraping**: User A calls `list('/users')`.
3. **Unverified email write**: User with `email_verified: false` creates `/users/{uid}`.
4. **UID spoofing on create**: User A creates `/users/userA` with `{ uid: 'userB' }`.
5. **Shadow field injection on profile**: User A updates `/users/userA` with extra key `{ isAdmin: true }`.
6. **Client-forged timestamp**: User A creates `/users/userA` with `createdAt: new Date(0)`.
7. **Mutating immutable `createdAt`**: User A updates `/users/userA` modifying `createdAt`.
8. **Oversized string poisoning**: User A writes `college` of length 2000 characters.
9. **Orphaned task creation**: User A creates `/users/userA/tasks/t1` before `/users/userA` exists.
10. **Cross-user task creation**: User A creates `/users/userB/tasks/t1`.
11. **Invalid enum on task `day`**: User A creates task with `day: 'Yesterday'`.
12. **Poisoned document ID**: User A creates `/users/userA/tasks/bad..id$space`.

## 3. Red Team Audit Summary
- **Identity Spoofing**: Blocked (`isOwner(userId)` + `data.uid == request.auth.uid` / `data.ownerId == request.auth.uid`).
- **Email Spoofing**: Blocked (`request.auth.token.email_verified == true` enforced on all writes).
- **PII Blanket Read**: Blocked (`users/{userId}` restricts `get` strictly to `isOwner(userId)` and denies `list`).
- **Query Trust**: Blocked (all `allow list` rules on subcollections require `isOwner(userId) && resource.data.ownerId == request.auth.uid`).
- **Value Poisoning & Shadow Updates**: Blocked (every `allow update` wraps `isValid*()` and restricts `affectedKeys().hasOnly(...)`).
