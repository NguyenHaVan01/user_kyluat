# Security Specification — Tự Chủ (Personal Discipline Tracker)

## 1. Data Invariants
1. **User Profile Isolation (`/users/{userId}`)**: Only the authenticated, email-verified user whose `request.auth.uid == userId` can read (`get`), create, or update their own profile. Blanket `list` on `/users` is strictly denied.
2. **Plan Ownership & Integrity (`/plans/{planId}`)**: A plan always belongs to `ownerId == request.auth.uid`. `ownerId` and `createdAt` are immutable after creation. `createdAt` and `updatedAt` must equal `request.time`.
3. **Evidence Todo Rule (`/todos/{todoId}`)**: A to-do item belongs strictly to `ownerId == request.auth.uid`. When `completed == true`, `evidenceImage` must be a non-empty string (`size() >= 10 && size() <= 320000`) proving photographic evidence was provided.
4. **Focus Session Append-Only Log (`/focusSessions/{sessionId}`)**: Focus session logs belong to `ownerId == request.auth.uid`, require `minutes >= 1 && minutes <= 480`, and are immutable after creation (only delete by owner allowed if cleaning history).
5. **Query Security**: Every `allow list` rule enforces `resource.data.ownerId == request.auth.uid` on the server side.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/uid1`, `/plans/p1`, `/todos/t1`, `/focusSessions/s1`.
2. Reading or listing another user's `/plans` or `/todos` without `where('ownerId', '==', auth.uid)`.
3. Creating a plan with spoofed `ownerId: "victim_uid"`.
4. Shadow field injection on `/plans` create (`{ ..., isAdmin: true }`).
5. Updating `ownerId` or `createdAt` on `/plans/{planId}`.
6. Completing a `/todos/{todoId}` (`completed: true`) with empty `evidenceImage: ""`.
7. Oversized `title` (> 140 chars) or oversized `evidenceImage` (> 320000 chars) DoS payload.
8. Invalid `planId` containing `/` or > 128 chars (ID poisoning).
9. Client-forged `createdAt` / `updatedAt` timestamp not equal to `request.time`.
10. Unverified email (`email_verified: false`) attempting writes.
11. Creating `/users/{userId}` with `customReminders` > 20 items or non-string items.
12. Creating `/focusSessions` with `minutes: 99999` or negative `minutes: -5`.
