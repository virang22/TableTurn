# Decision Log

## 23 Dec: answers from Zeba Rizvi

### Confirmed

- Chicken, mutton and veg biryani have separate batches.
- A handi cannot be collected at another outlet.
- Silver: 1 biryani, 2 curries, 1 kebab, 2 breads, 1 dessert. Gold adds a kebab and a dessert. Platinum adds galouti and nihari.
- Half plate is 60% of full price, rounded to Rs 10.
- Use the higher number in a guest range. Dates without a year are this season.
- Load duplicate menu rows once.

### Assumptions

- 28 plates per 10 kg batch by default.
- Unsold plates are lost at batch close.
- Booked handis are not reallocated; flag them to the banquet desk.
- Use the slot the booking time falls in.
- "paid" means received; blank means zero.
- Custom items load as separate line items.
- Use the most frequent station for each dish.
- Aminabad Nihari/paya timing applies to Aminabad only.
- Load without a half price where none is given.
- No guest reduction within 72 hours without Zeba's approval.
- No advance refund until confirmed.
- Day close shows cash and card at minimum.
- Banquet confirmation shows total, advance and balance.
- Plan the acceptance test for 5 January.
- Bookings dated "after Eid" are loaded as "date to be confirmed", keeping the original text. No venue slot is blocked until the banquet desk confirms the date.
- Month-only dates are handled the same way: no day is guessed, and they are flagged in the row report.

- Assumption: the menu file has no choices column, so no choices are loaded.
- Assumption: "morning" means before 12 noon India time.

- 30 Dec (Zeba): online banquet self-booking is not in Release 1.0; recorded as a later-release item.

- Assumption: only the first row of a duplicate code is counted and saved. A dish with a station tie stays unavailable until Zeba confirms its station.


## 31 Dec 2026: CR-001 — Client approval

### Approved by Zeba Rizvi

- Include Nihari table booking (CR-001) in Release 1.0.
- Move Table QR Ordering to the next release.
- Approved estimate: 5–6 developer-days, including testing.
- The kitchen holds the fixed number of Nihari portions for
  the booked table. The counter can sell only unreserved portions.
- On cancellation, return held portions to counter sale once
  the cancellation is recorded.
- For a no-show, return unclaimed portions to counter sale
  30 minutes after the booked time.
- Cancellation: Reserved portions return to counter availability
  immediately when cancellation is recorded.
- No-show: Unclaimed portions return to sale 30 minutes
  after the booked time.
- Advance Payment: No advance payment is required for now.
  This is an explicit assumption for the current release.

### Release Scope
- CR-001 is included in Release 1.0.
- Approved estimate: 5–6 developer-days.
- Table QR Ordering is moved to the next release.

### Assumption

- Assume no advance payment for now. The advance amount
  remains undecided.

### Follow-up

- Notify Zeba if the final estimate changes.

### Approval reference and scope

- Approval recorded on 31 Dec 2026 in [PR #7](https://github.com/virang22/TableTurn/pull/7), commit 9a6c19d. The original written reply reference still needs to be added from the Team Workspace.
- This approval supersedes the earlier first-slice-only gate for CR-001 only. Other banquet and release work remains subject to approval.

## Release 1.0 scope record

The canonical Release 1.0 scope record is [Release_1.0.md](Documents/Client_approved/Release_1.0.md). The 31 Dec CR-001 approval adds Nihari table booking and moves Table QR Ordering to the next release. All other scope decisions remain unchanged.
