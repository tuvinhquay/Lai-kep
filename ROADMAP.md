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
- [x] Local media/icon folder structure and SVG app icon
- [x] Deposit term-month and renewal preference
- [x] Maturity date and estimated maturity amount
- [x] Upcoming/overdue maturity panel
- [x] Search history, date filters, month/quarter/year aggregation
- [x] CSV transaction export
- [x] Maturity helper unit tests added to test command
- [ ] Verify build/typecheck/lint in CI and test deployed UI
- [ ] Add the actual licensed public/media/video.mp4 file

## Phase 2 — Recurring contributions
- [ ] Daily, weekly, monthly, quarterly and yearly schedules
- [ ] Add/edit/pause/delete schedules
- [ ] Upcoming contribution calendar and mark-as-deposited action
- [ ] Prevent duplicate generated transactions

## Phase 3 — Full maturity workflow
- [ ] Maturity settlement record and payout history
- [ ] Principal-only or principal+interest renewal workflow
- [ ] Recalculate new term after renewal; never silently change the original record

## Phase 4 — Advanced reporting and privacy
- [ ] Day-level/quarter-level historical interest snapshots
- [ ] Encrypted local data vault and unlock/backup key recovery design
- [ ] Offline restore and data-integrity checks

## Phase 5 — Final responsive/PWA release
- [ ] Installable icons (192/512 PNG), manifest review
- [ ] Performance, accessibility and mobile layout checks
- [ ] Browser notification limitations and test matrix
- [ ] Production Vercel/Firebase configuration verification
