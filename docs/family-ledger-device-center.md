# Family ledger: Mother-device center

Status: architecture contract only. No family-ledger runtime code is enabled by this document.

## Non-negotiable privacy boundaries

- Personal savings, deposits, piggy-bank records, goals, and personal history remain in each member's existing UID-scoped local store.
- The family ledger is a separate data domain and is stored authoritatively on the Mother's device.
- Each member may keep a local replica and a durable local outbox of their own pending family-ledger events.
- Firebase Authentication identifies the signed-in account only. Firestore remains deny-all.
- Cloudflare may authenticate connections and relay opaque encrypted packets while endpoints are online. It must not persist transaction payloads, queue financial messages, log request bodies, or bind a database/storage service for family financial content.
- Family event payloads must be end-to-end encrypted on clients before relay. Relay metadata should be minimized.
- Gemini must never receive another member's private savings data. Family-ledger context may be supplied only when the current member is authorized to see it.

## Availability contract

- The Mother's device is the sole authoritative writer for accepted family-ledger events.
- If the Mother's device is offline, other devices may create local pending events only. They must be visibly marked pending and must not be represented as accepted in the shared ledger.
- When the Mother reconnects, members resend pending events. The Mother validates family membership, permissions, schema, event IDs, and approval requirements before accepting.
- Event IDs are globally unique and idempotent. Duplicate delivery must not create duplicate ledger entries.
- Accepted events are append-only. Corrections use reversal or adjustment events; no silent mutation/deletion.
- No server-side durable queue exists. If the sender closes or loses its device before the outbox is safely persisted, the app must not claim the event is backed up.

## Required event envelope

- protocolVersion
- familyId
- eventId
- actorUid
- actorMemberId
- createdAt
- eventType: contribution | expense | transfer | adjustment | reversal
- amountMinorUnits (integer VND)
- category
- purpose
- approvalStatus / approval metadata when applicable
- encrypted payload envelope and schema version

Do not include personal savings balances or before/after balances in family contribution events.

## Security and pairing requirements

- The Mother creates the family and issues a one-time/expiring invitation from her device.
- Joining requires a Firebase-authenticated UID and explicit approval by the Mother.
- Member roles and permissions are enforced by the Mother's device, not merely hidden in UI or inferred by Dola.
- The relay must reject unauthenticated sockets, enforce message size/rate limits, and route only within the authorized ephemeral room.
- Use client-side cryptography so Cloudflare relays ciphertext, not readable financial content.
- Never treat a client-supplied UID, role, or approval flag as trusted without verification by the authoritative device.

## Acceptance tests before release

1. Firestore rules are byte-for-byte unchanged and deny all reads/writes.
2. Existing savings-store keys, schema, import/export, and per-UID isolation are unchanged.
3. Personal savings data is not included in family events or other members' Dola context.
4. With Mother online, an approved member can submit an event; the Mother accepts it once and replicas converge.
5. With Mother offline, a member event persists locally as pending and is not shown as accepted.
6. Reconnection delivers the pending event exactly once, even after retries/restarts.
7. Unauthorized members cannot read or write family events.
8. Duplicate, malformed, stale, oversized, and replayed messages are rejected safely.
9. Cloudflare has no persistent family-data binding and no request-body logging.
10. Backup/export and restore preserve personal data and family ledger data as separate domains.
11. Build, typecheck, unit tests, Worker tests, and two-device integration tests pass before deployment.

## Known current-state gaps

- No family ledger domain/model exists yet.
- No member invitation/approval flow exists yet.
- No client outbox or reconciliation protocol exists yet.
- Current Worker exposes the Dola chat endpoint only; no ephemeral relay endpoint exists.
- Current Dola chat sends the current device's financial snapshot to Gemini through the Worker for inference. This is transient processing, not local-only inference, and must remain strictly scoped to the signed-in user's own device data.
