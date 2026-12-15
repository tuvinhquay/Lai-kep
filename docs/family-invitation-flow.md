# Family identity, invitations, and shared expense reporting

Status: finalized product specification; implementation and APK validation are still pending.

## 1. Member identity

- After Google sign-in, show a compact member identity chip in the top-right app header.
- Each approved family member receives a permanent, unique family member ID, for example `1783984633`, and a display name such as `Ngọc Hưng`.
- The permanent member ID is assigned/registered by the family owner during the join approval flow. It is a stable display/reference identifier for the lifetime of that family membership; it does not expire when invitation codes expire and does not change during normal sign-out/sign-in or app updates.
- The ID is not a password, invitation secret, Firebase UID, or proof of authorization. Never expose Firebase UID or email as the public member ID.
- Do not derive the permanent ID from a user-editable name or treat a typed ID as authenticated identity. Bind the member profile to the verified Firebase account and family membership record.
- Prevent duplicate IDs within the family. If a member leaves and is later re-invited, restore the existing member profile/ID only after verifying the same authenticated account and owner approval; do not silently assign an old ID to a different person.
- Display name can be changed with owner/member policy, while the permanent ID remains stable.

## 2. One-time invitation codes

- The family owner/primary device (Mother in the intended household setup) creates a separate invitation code for each person and chooses whom to send it to.
- Invitation codes are cryptographically random, single-use, short-lived (default example: 10 minutes), bound to the family and intended role, and revocable by the owner before use.
- A code is invalid after successful redemption, expiry, revocation, or family cancellation. A fresh code is required for another invite.
- Store only a secure hash of the invitation secret on the authoritative Mother's device. Never put the raw code in logs, analytics, URLs, or long-lived local storage.
- The permanent member ID and one-time invitation code are distinct: the ID remains for the membership lifetime; the invitation code is temporary and grants no access by itself.
- Share invitations through the Android share sheet or QR display. Do not silently broadcast invitations to contacts.
- On another device, the person signs in with Google, enters/scans the code, and sends a join request. The Mother's device must be online and explicitly approve the verified Google account before membership is activated.
- A code alone must never grant access to the family ledger or historical reports. Prevent replay, brute force, duplicate membership, and invite reuse; rate-limit attempts.
- If Mother's device is offline, joining cannot complete. Show a clear waiting/offline message; do not create a server-side durable queue.

## 3. Family member list and shared expense reports

- After approval, show a family directory containing the member's display name, permanent member ID, role, and that member's total spending for the current calendar month from the shared family expense ledger.
- Show the family-wide total spending for the selected period.
- Every approved family member can view the shared expense reports of every other approved member. This is the selected family-wide visibility policy; do not restrict reports to Mother only.
- Selecting a member opens their shared-ledger expense detail: totals by year, month, and day; category breakdown (for example food, shopping, utilities, education, healthcare); transaction list with amount, purpose/category, timestamp, author, and status; date filters; and appropriate charts/export reports.
- Support period selection (month/year/custom date range) and clearly label the selected period and currency.
- Totals must be calculated only from authorized shared-family-ledger events, with clear handling of pending, approved, reversed, and adjusted entries. Do not count pending or rejected entries as confirmed spending.
- Every shared expense event records a unique event ID, authenticated member identity, amount, currency, category/purpose, timestamp, event type, and approval/status metadata.
- Keep an auditable event history. Correct mistakes by reversal/adjustment events rather than silently editing or deleting confirmed transactions.

## 4. Strict separation of private personal finances

- Family expense visibility applies only to transactions explicitly entered into or shared with the family ledger.
- Never expose another member's personal savings deposits, savings balance, piggy-bank balance, savings goals, private transaction history, or private Dola context through the family directory, reports, comparisons, exports, notifications, or AI prompts.
- A contribution from a member's private savings into the family fund may create a contribution record showing only the amount intentionally contributed; it must not reveal the member's private balance or other private savings details.
- Keep the existing per-Google-UID personal savings namespace, local persistence, and JSON backup/import behavior separate and unchanged.

## 5. Family roles and device authority

- The first member who creates the family becomes its owner/manager, represented by the Mother's primary device in the intended household setup.
- The Mother's device is the sole authoritative device for approving members and accepting shared-ledger events.
- Additional devices keep a local encrypted replica and durable local outbox for their own pending shared-ledger events.
- When Mother is offline, new shared-ledger events remain on the originating device and are visibly marked pending. They are not accepted, counted as confirmed family spending, or uploaded to a durable server queue until the owner device reconnects and validates them.
- The owner can revoke unused invitations, remove members, and manage roles. Removal revokes future access but does not silently erase personal data on the removed member's device.
- A member's Firebase identity and family profile are linked for authentication but remain separate from personal savings data.

## 6. Transport and infrastructure constraints

- Firebase Authentication is used to authenticate Google accounts. Firestore rules remain deny-all; do not loosen them to store family transactions or personal financial data.
- Cloudflare may provide only ephemeral encrypted signaling/relay transport. It must not persist invitation payloads, family transactions, financial snapshots, or durable message queues.
- If the transport design cannot guarantee that financial payloads are not stored by infrastructure, do not send those payloads through that service; keep them local until a permitted direct/owner-device connection is available.
- No claim of end-to-end encryption or server non-retention is allowed until the implementation and tests verify it.
- Dola may use only the current member's own personal data plus shared family-ledger data that the member is authorized to view. Since all approved members can view the shared ledger, Dola may summarize that shared ledger, but must never infer or reveal another member's private finances.

## 7. Release acceptance tests

- Identity chip appears only after Firebase authentication resolves and updates correctly on sign-out/account switch.
- Permanent member IDs are unique within a family, stable across normal sign-in/app updates, and cannot authenticate or authorize access by themselves.
- Invitation codes are single-use, expire, can be revoked, are not reusable, and cannot be guessed or replayed to join.
- A valid invite creates a pending join request; only explicit owner approval of the verified account adds the member and assigns/restores the permanent member ID.
- A member cannot claim the owner role by editing local storage or request payloads.
- Every approved member can view all approved members' shared-ledger reports; unauthorized private savings data remains inaccessible in UI, APIs, exports, notifications, and Dola context.
- Member monthly totals, member detail reports, and family totals match the underlying confirmed shared-ledger events; pending/rejected events are excluded and reversals/adjustments are handled correctly.
- Offline events remain local and pending until Mother's device reconnects and accepts them; no durable server queue is used.
- No raw invitation secret, Firebase token, or financial payload appears in logs.
- No financial content or durable queue is stored by Cloudflare.
- Firestore rules remain deny-all and unchanged.
- Existing personal savings data, UID scoping, local persistence, and JSON backup/import remain unchanged.
- The Android app builds, installs as an update over the existing package without requiring data deletion, and passes the relevant authentication, family flow, privacy, and regression tests before release.
