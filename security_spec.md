# Security Specification — Study Workspace

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. A `Module` under `/users/{userId}/courses/{courseId}/modules/{moduleId}` cannot be created unless the parent `Course` exists and belongs to `userId`.
3. A `Lesson` under `/users/{userId}/courses/{courseId}/modules/{moduleId}/lessons/{lessonId}` cannot be created unless the parent `Module` exists and belongs to `userId`, and must contain a valid 11-character `youtubeVideoId`.
4. A `Bookmark` cannot be created with a negative `timestampSeconds` or without a referencing `courseId` and `lessonId`.
5. Immutable ownership and identity fields (`uid`, `id`, `userId`, `courseId`, `moduleId`, `createdAt`) cannot be modified on update.
6. All `createdAt` and `updatedAt` timestamps must match `request.time`.
7. No collection permits unauthenticated access or cross-user reads/queries.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Profile Read**: Authenticated User B attempts `get(/users/userA)` -> `PERMISSION_DENIED`.
2. **Cross-User Course List**: Authenticated User B attempts `list(/users/userA/courses)` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: User A with `email_verified: false` attempts to create `/users/userA/courses/c1` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Course**: User A attempts to create `/users/userA/courses/c1` with `userId: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field Injection**: User A attempts to create `/users/userA/courses/c1` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
6. **ID Path Poisoning**: User A attempts to create `/users/userA/courses/bad$id` with invalid characters -> `PERMISSION_DENIED`.
7. **Orphaned Module Write**: User A attempts to create `/users/userA/courses/nonexistent/modules/m1` -> `PERMISSION_DENIED`.
8. **Invalid YouTube Video ID**: User A attempts to create a lesson with `youtubeVideoId: "<script>alert(1)</script>"` -> `PERMISSION_DENIED`.
9. **Oversized Note Content Attack**: User A attempts to create a note with `content` length > 50,000 chars -> `PERMISSION_DENIED`.
10. **Client-Spoofed Timestamp**: User A attempts to create a session with `createdAt` in the past instead of `request.time` -> `PERMISSION_DENIED`.
11. **Immutable Owner Mutation**: User A attempts to update a course changing `userId` or `createdAt` -> `PERMISSION_DENIED`.
12. **Unbounded Tags Array**: User A attempts to create a note with 25 tags (exceeding max 10) or non-string tag elements -> `PERMISSION_DENIED`.
