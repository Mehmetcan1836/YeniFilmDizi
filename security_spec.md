# Sineva Firestore Security Specification

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`watchlist`, `favorites`, `history`) is strictly private and accessible only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Collection listing on `/users` is denied globally to prevent user enumeration.
3. All document IDs (`userId`, `itemId`) match `^[a-zA-Z0-9_\-]+$` with maximum length 128.
4. `uid`, `userId`, `mediaId`, `mediaType`, and `createdAt` are immutable after creation.
5. All timestamps (`createdAt`, `updatedAt`) must strictly equal `request.time`.
6. No extra ("shadow") fields are allowed on create or update (`hasAll` + `hasOnly` + `affectedKeys().hasOnly(...)`).
7. All strings have explicit `.size()` limits matching `firebase-blueprint.json`; numeric ranges (`year`, `rating`, `progressSeconds`, `durationSeconds`, `progressPercent`, `seasonNumber`, `episodeNumber`) are strictly bounded.
8. Every `allow list` rule enforces `resource.data.userId == request.auth.uid`.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated profile read**: GET `/users/alice` with `auth: null` -> DENIED.
2. **Cross-user profile read**: GET `/users/alice` with `auth.uid: 'bob'` -> DENIED.
3. **Unverified email write**: CREATE `/users/alice` with `email_verified: false` -> DENIED.
4. **User enumeration**: LIST `/users` with any authenticated user -> DENIED.
5. **Identity spoofing**: CREATE `/users/alice/watchlist/tv_1` with `userId: 'bob'` -> DENIED.
6. **Shadow field injection**: CREATE `/users/alice` with extra field `isAdmin: true` -> DENIED.
7. **ID poisoning**: CREATE `/users/alice/watchlist/bad id with spaces!!!` -> DENIED.
8. **Timestamp forgery**: CREATE `/users/alice/history/tv_1` with client `Date.now()` instead of `request.time` -> DENIED.
9. **Immutable field tampering**: UPDATE `/users/alice` changing `uid` or `createdAt` -> DENIED.
10. **String size exhaustion**: UPDATE `/users/alice` with `bio` length 5000 -> DENIED.
11. **Value poisoning**: UPDATE `/users/alice/history/tv_1` with `progressPercent: 999` or string `"50"` -> DENIED.
12. **Blanket subcollection listing**: LIST `/users/alice/favorites` with `auth.uid: 'bob'` -> DENIED.
