# Family invitation and member identity flow

Status: implementation specification; not yet runtime functionality.

## User experience

1. After Google sign-in, show a compact member identity chip in the top-right app header.
2. The identity chip shows a display name and a short member reference derived from the authenticated account, but never exposes the Firebase UID or email as an invitation secret.
3. The first member who chooses "Tạo nhóm gia đình" becomes the family owner/primary device (Mother in the intended household setup). The app creates a family identity locally on that device.
4. The owner creates an invitation and shares it using the Android share sheet / QR display. The invite must not be silently broadcast to contacts; the owner chooses whom to send it to.
5. On another device, after Google sign-in, the user chooses "Tham gia gia đình" and enters/scans the invitation code.
6. The owner's device must be online to receive the join request and explicitly approve the joining Google account. Only after approval does the new device become a member.
7. The invitation is single-use, short-lived, and bound to the family and permitted role. A fresh invitation is required for each additional member.
8. After joining, the member identity chip displays the member's family role and member reference. The same Google account keeps its own separate personal savings namespace.

## Security requirements

- Firebase UID is the authenticated account identity; never trust a typed display name, member ID, role, or UID.
- The short member reference is a display identifier only, not an authenticator and not sufficient to join a family.
- Invitation secret must be cryptographically random, single-use, expire quickly (for example 10 minutes), and be transmitted only over TLS.
- Store only a hash of an invitation secret on the authoritative Mother's device; do not put the raw secret in logs, analytics, URLs, or long-lived local storage.
- Joining requires a Firebase ID token verified by the owner-side pairing protocol and explicit owner approval. A code alone must not grant access to old ledger data.
- Use end-to-end encrypted ephemeral signaling/relay packets. Cloudflare must not persist invitation payloads, family transactions, or durable message queues.
- If the Mother's device is offline, code redemption cannot complete; show "Thiết bị Mẹ đang ngoại tuyến, vui lòng thử lại khi Mẹ kết nối".
- Prevent replay, brute force, duplicate membership, and invite reuse. Rate-limit attempts and provide a way to revoke invitations and remove a member.
- Never combine the family ledger with the signed-in member's private deposits, piggy-bank balance, savings goals, or personal Dola context.

## Family roles and device model

- The first owner device is the sole authoritative writer for accepted shared-ledger events.
- Additional devices have a local encrypted replica and durable local outbox for their own pending events.
- When the owner is offline, events remain local and visibly pending; no server queue is available.
- Member permissions are validated by the owner device before an event is accepted.
- A family member's Google identity and their family member profile are linked, but remain separate from personal savings data.

## Release acceptance tests

- The identity chip appears only after Firebase authentication resolves and changes correctly on sign-out/account switch.
- A second Google account cannot join with an expired, revoked, reused, malformed, or guessed invitation.
- A valid invite creates a pending join request; only owner approval adds the member.
- A member cannot claim the Mother's role by editing local storage or request payloads.
- No raw invitation secret, Firebase token, or financial payload appears in logs.
- No financial content or durable queue is stored by Cloudflare.
- Firestore rules remain deny-all and unchanged.
- Existing personal savings data, UID scoping, and JSON backup/import remain unchanged.
