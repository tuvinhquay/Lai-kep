# Roadmap — Lãi kép

## Phase 0 — Google identity & local-only privacy
- [x] Firebase Google sign-in/out
- [x] UID-scoped local storage
- [x] Firestore deny-all rules
- [x] Local JSON export/import with confirmation
- [ ] Verify Firebase Authorized domains on owner's deployment

## Phase 1 — App design, deposit terms and reports
- [x] Emerald glass interface with legible contrast
- [x] Optional MP4 background component and gradient fallback
- [x] Local media/icon folder structure, SVG fallback icon and supplied coin PNG icon
- [x] Deposit term-month and renewal preference
- [x] Maturity date and estimated maturity amount
- [x] Upcoming/overdue maturity panel
- [x] Search history, date filters, month/quarter/year aggregation
- [x] CSV transaction export
- [x] Maturity helper unit tests added to test command
- [x] Verify typecheck, tests, lint and build in GitHub Actions
- [ ] Test latest deployed UI (Vercel currently rate-limited)
- [x] Add the supplied looping public/media/video.mp4 file

## Phase 2 — Recurring contributions
- [x] Daily, weekly, monthly, quarterly and yearly schedules
- [x] Create/pause/resume/delete schedules
- [x] Upcoming contribution due dates and manual mark-as-deposited action
- [x] Track completed recurrence dates to prevent duplicate records

## Phase 3 — Full maturity workflow
- [x] Maturity settlement record and payout history
- [x] Principal-only or principal+interest renewal workflow
- [x] Start a new term after renewal while preserving the old settlement record

## Phase 4 — Advanced reporting and privacy
- [ ] Day-level/quarter-level historical interest snapshots
- [x] Six-digit PIN app lock with PBKDF2 verifier, re-lock on app background and after inactivity (UI lock only)
- [x] Prevent temporary empty state from overwriting another account during account-scope switch
- [ ] Encrypted local data vault and unlock/backup key recovery design
- [x] Offline JSON restore with schema validation and confirmation
- [x] Password-protected AES-GCM backup export/import
- [ ] Encrypt the live local data store at rest and design safe key recovery

## Phase 5 — Final responsive/PWA release
- [x] Supplied coin PNG connected to browser favicon and PWA manifest\n- [ ] Export dedicated 192×192 and 512×512 installable PNG variants and verify manifest on devices
- [ ] Performance, accessibility and mobile layout checks
- [ ] Browser notification limitations and test matrix
- [ ] Production Vercel/Firebase configuration verification


## Phase 6 — Piggy bank for small cash savings
- [x] Record small cash additions (including 2,000đ / 3,000đ / 5,000đ) with date and note
- [x] Track piggy-bank balance, total added and amount transferred to bank savings
- [x] Set a savings goal and show progress
- [x] Set weekly or monthly in-app reminder day
- [x] Transfer ledger amount into a manually recorded bank deposit without double-counting the piggy balance
- [x] Include piggy entries, goal and reminder settings in backup schema v4; keep old backups importable
- [x] Unit tests for balance arithmetic, transfer limit and reminder day
- [ ] Verify full typecheck, tests, lint and build on the Phase 2 branch
- [ ] Verify mobile UX and reminder behavior on an actual device


## Phase 7 — Editable goals, safer records and first-use guide
- [x] Edit or clear the monthly savings target directly from the reminder card
- [x] Edit, pause/resume and delete recurring contribution schedules
- [x] Edit and delete manual piggy-bank cash entries; keep bank-transfer ledger entries linked and protected
- [x] Make piggy-bank history search functional
- [x] Add Vietnamese first-use guide for login, deposits, monthly goals, schedules, piggy bank, maturity, reports and backup
- [x] Add Q-89 developer attribution in the app footer
- [ ] Verify typecheck, tests, lint, build and mobile interaction on device
