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

## 1 Jan 2027: Order Desk role assignment (team assumption)
- The BRD defines no dedicated Order Desk staff role. Pravin agreed on 1 Jan 2027 that CASHIER and OUTLET_MANAGER may create order_desk orders within their authenticated assigned outlet.
- WAITER is restricted to Captain, CASHIER may use Counter and Order Desk, and OUTLET_MANAGER may use Counter, Captain and Order Desk. BANQUET_DESK is for bookings, not order creation. No implicit administrator bypass.
- This is a team-approved implementation assumption, not written client approval. Confirm final staff permissions with the client; record any changes before production rollout.
- Table QR remains inactive in this staff API pending mentor clarification of the BRD Annexure A and CR-001 release-scope conflict.
