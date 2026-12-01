# Roadmap — Lãi kép

## Phase 0 — Google identity & local-only privacy
- [x] Firebase client config
- [x] Google sign-in/out
- [x] UID-scoped local storage
- [x] Firestore deny-all rules (no financial data stored in Firebase)
- [x] JSON export/import with validation and confirmation
- [ ] Verify Firebase Console Google provider and Vercel authorized domain
- [ ] Run typecheck/test/build and browser checks

## Phase 1 — Deposit contract model
- [ ] Add term, maturity date, interest payout, renewal mode and lifecycle state
- [ ] Define day-count and bank maturity rules
- [ ] Versioned migration for existing entries

## Phase 2 — Contribution schedules and maturity
- [ ] Daily/weekly/monthly/custom contribution schedules
- [ ] Maturity calendar, notifications, settlement and renewal events

## Phase 3 — History and reports
- [ ] Search/filter by date, bank, term and note
- [ ] Day/month/quarter/year reports
- [ ] Historical balance and maturity projections
- [ ] CSV/JSON export

## Phase 4 — Reminders and multi-device transfer
- [ ] Reliable reminders with documented browser/device limits
- [ ] Local export/import transfer workflow and restore testing
- [ ] Document that Google sign-in does not synchronize device data

## Phase 5 — Visual design
- [ ] Bright translucent glass UI with readable contrast
- [ ] Optimized MP4 loop background and reduced-motion fallback
- [ ] Responsive dashboard and calendar
