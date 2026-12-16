# Security Specification — Tourist Places Schedule (`tourist_places`)

## 1. Data Invariants
1. Every document in `/tourist_places/{placeId}` MUST belong to a verified authenticated user (`ownerId == request.auth.uid` and `request.auth.token.email_verified == true`).
2. `placeId` MUST match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
3. `ownerId` and `createdAt` are immutable after creation.
4. `createdAt` (on create) and `updatedAt` (on create & update) MUST equal server `request.time`.
5. `placeType` and `bestTime` MUST match the strict enum allowlists from `firebase-blueprint.json`.
6. `amountPaid` MUST be a number between `0` and `10,000,000`.
7. No shadow/ghost fields may be written; `keys().hasAll` + `keys().hasOnly` on create and `affectedKeys().hasOnly` on update enforce exact schema shapes.
8. List queries MUST be scoped to `resource.data.ownerId == request.auth.uid`; blanket reads are prohibited.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Read/Write**: `request.auth == null` attempting to list or create `/tourist_places/place1`.
2. **Unverified Email**: Authenticated user with `email_verified: false` attempting to create `/tourist_places/place1`.
3. **Identity Spoofing on Create**: User `alice` creating a document with `ownerId: "bob"`.
4. **Cross-Tenant Read/List**: User `alice` calling `get(/tourist_places/bob_place)` or `list` without `where('ownerId', '==', 'alice')`.
5. **Cross-Tenant Update/Delete**: User `alice` attempting to update or delete `bob_place`.
6. **Ghost/Shadow Field Injection**: Creating or updating a place with an extra field `{ isAdmin: true }` or `{ discount: 99 }`.
7. **Owner Mutation on Update**: Owner `alice` attempting to reassign `ownerId` to `"bob"` during update.
8. **Timestamp Forgery**: Client passing a past or future Date for `createdAt` or `updatedAt` instead of `serverTimestamp()`.
9. **Immutable `createdAt` Tampering**: Owner modifying `createdAt` during an update operation.
10. **Negative or Out-of-Range `amountPaid`**: Sending `amountPaid: -50` or `amountPaid: "100"` (wrong type) or `amountPaid: 999999999`.
11. **Oversized String / Resource Exhaustion**: Sending a 500-char `placeName` (>120), 500-char `notes` (>300), or invalid `placeId` containing spaces/slashes or >128 chars.
12. **Invalid Enum Injection**: Sending `placeType: "أخرى غير معروفة"` or `bestTime: "منتصف الليل"` outside the schema enum allowlist.
