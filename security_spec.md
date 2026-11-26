# HUDDLE Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict PII Isolation**: Public profiles (`/users_public/{userId}`) NEVER store `email` or real names. Private emails live exclusively in `/users_private/{userId}`, readable only by `request.auth.uid == userId`, with `list` permanently disabled.
2. **Predefined Communities Only**: Users CANNOT create or modify communities. Every post's `communityId` is automatically assigned client-side from its hashtags (defaulting to `general-discussions`) and MUST belong to the 10 system-defined community slugs enforced in `firestore.rules`.
3. **Authorship Integrity**: Only authenticated users can write posts, comments, votes, bookmarks, and reports, and `userId`/`reporterId` MUST equal `request.auth.uid`.
4. **One Vote Per User Per Post/Comment**: Vote document IDs are deterministically enforced as `{postId}_{userId}` and `{commentId}_{userId}`, preventing duplicate votes. Counter updates on `posts` and `comments` require atomic `existsAfter`/`getAfter` verification against the user's vote document.
5. **Owner-Only Edit & Delete**: Only the original author (`existing().userId == request.auth.uid` or `existing().reporterId == request.auth.uid`) can edit or delete their posts, comments, profile, or reports (supporting full account deletion).
6. **Server Timestamps & Immutable Metadata**: `createdAt`, `userId`, `postId`, and `commentId` are immutable after creation and validated against `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Post Creation**: Unauthenticated client attempts `setDoc(/posts/p1, {...})`.
2. **Shadow Field Injection on Profile**: Authenticated user attempts `create` on `/users_public/{uid}` with extra field `isVerified: true`.
3. **Identity Spoofing on Post**: User A (`uidA`) creates `/posts/p2` with `userId: "uidB"`.
4. **Arbitrary Community Injection**: User A creates `/posts/p3` with `communityId: "custom-hacked-community"`.
5. **Pre-Inflated Vote Counter on Create**: User A creates `/posts/p4` with `upvotes: 999`.
6. **Unauthorized Post Edit**: User B attempts to update `title` or `description` on User A's post.
7. **Detached Vote Counter Tampering**: User B attempts to update `upvotes: existing + 50` on `/posts/p1` without an atomic matching `/votes/p1_uidB` write.
8. **Duplicate / Spoofed Vote Key**: User A creates `/votes/p1_fakeId` with `userId: request.auth.uid` (ID mismatch).
9. **Orphan Comment Injection**: User A creates `/comments/c1` referencing non-existent `postId: "nonexistent_post"`.
10. **PII Scraping / Blanket List**: User B attempts `getDocs(/users_private)` or `getDoc(/users_private/uidA)`.
11. **Bookmark Scraping**: User B attempts `getDocs(/saved_posts)` without `where('userId', '==', uidB)` or reads `/saved_posts/uidA_p1`.
12. **Client-Forged Timestamp / Oversized ID**: User A creates `/posts/{1500_char_id}` or sets `createdAt` to a future timestamp instead of `request.time`.
