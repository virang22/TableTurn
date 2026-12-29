# TableTurn — Decision Log v0.4

Source: Zeba Rizvi, written response to the 20 client questions. Receipt date: [enter actual date from Team Workspace].
Record date and owner in the repository when committing. No written design approval has been received in this response.

| ID | Decision | Status | Source |
|---|---|---|---|
| D001 | Separate chicken, mutton and veg batches. | Confirmed | Client reply Q1 |
| D002 | Default 28 plates per 10 kg batch. | Assumption | Client reply Q2 |
| D003 | Unsold plates are lost at batch close. | Assumption | Client reply Q3 |
| D004 | Do not reallocate booked handis on early closure; flag to banquet desk. | Assumption | Client reply Q4 |
| D005 | No cross-outlet handi collection. | Confirmed | Client reply Q5 |
| D006 | Silver: 1 biryani, 2 curries, 1 kebab, 2 breads, 1 dessert. Gold adds 1 kebab and 1 dessert. Platinum adds galouti and nihari. | Confirmed | Client reply Q6 |
| D007 | Half plate price is 60% of full price, rounded to Rs 10. | Confirmed | Client reply Q7 |
| D008 | Use higher guest count in ranges; dates without a year refer to this season. Other cases require recorded assumptions. | Confirmed; other cases open | Client reply Q8 |
| D009 | Use the slot containing the booking time. | Assumption | Client reply Q9 |
| D010 | Treat paid as received; blank advance as zero. Amount for paid is unspecified. | Assumption; amount open | Client reply Q10 |
| D011 | Load custom and Gold + extra kebab as separate line items, not priced packages. | Assumption | Client reply Q11 |
| D012 | Load duplicate codes ND516, ND523, ND539 and ND560 once each. | Confirmed | Client reply Q12 |
| D013 | Use most frequent station for each dish. | Assumption | Client reply Q13 |
| D014 | Use Aminabad timing for Aminabad only. | Assumption | Client reply Q14 |
| D015 | Load Aminabad Mutton Biryani without a half price. | Assumption | Client reply Q15 |
| D016 | No guest-count reduction within 72 hours without Zeba Rizvi approval. | Assumption | Client reply Q16 |
| D017 | Do not refund advances on cancellation until confirmed. | Assumption | Client reply Q17 |
| D018 | Show cash and card at minimum in day close. | Assumption | Client reply Q18 |
| D019 | Show total and balance as well as advance on banquet confirmation. | Assumption | Client reply Q19 |
| D020 | Plan for acceptance testing on 5 January. | Assumption | Client reply Q20 |

## Follow-up and unresolved details
- Confirm the monetary amount for advances marked paid; do not invent an amount.
- Confirm time-slot boundaries, this-season year range, and handling of ambiguous dates such as after Eid or month-only dates before import.
- Confirm rounding ties at Rs 5 and any applicability of half pricing to handis and breads.
- Confirm any ties in station frequency, package prices and quantities for Platinum additions, and other outstanding access questions.
- Flag affected records for review where the available data is insufficient.

## Approval tracking
- Design v0.4: pending written approval.
- Sent date / workspace reference: [fill after sending].
- Approval date / saved reply location: [fill after receipt].
- No build beyond first slice until written approval is on file.
## Client review of v0.2 and v0.3 — follow-up
Receipt date: [enter actual date from Team Workspace]. Client: Zeba Rizvi. Written approval still pending.
- D021 (confirmed, latest reply point 1): link each biryani type to batches with capacity and remaining plate counts in the data model and summary.
- D022 (confirmed, latest reply point 2): no handi booking or stocking at any outlet other than its assigned outlet.
- D023 (confirmed, latest reply point 3): Silver = 1 biryani, 2 curries, 1 kebab, 2 breads, 1 dessert; Gold = Silver + 1 kebab + 1 dessert; Platinum = Gold + galouti + nihari.
- D024 (confirmed, latest reply point 4): half avl is half plate at 60% of full price, rounded to nearest Rs 10.
- D025 (proposed design assumption): package items represented as inherited base items plus additions; confirm unspecified Platinum quantities and package prices before loading.
- D026 (proposed design assumption): venue is linked to its associated outlet; confirm venue mapping.
- D027 (proposed design assumption): batch references must match company and outlet for sales and handi bookings; enforce in data model and server.
- D028 (proposed design assumption): do not infer a monetary amount from 'paid'; flag for review.
- D029 (proposed design assumption): no automatic resolution of ambiguous dates or station ties; flag for review.

## Open points for client review (not approval)
- D002–D004: default batch size, lost unsold plates, and early closure handling remain assumptions.
- D008–D011: ambiguous dates/season, slot boundaries, paid amounts, custom line items remain to be validated.
- D013–D020: station ties, outlet timing, missing half price, manager approval, cancellation refunds, payment modes, confirmation fields and UAT date remain assumptions.
- Administrator/Viewer access, login identifier and staff administration remain open.
- Rounding ties, half pricing applicability to handis and breads, package prices and Platinum addition quantities remain open.
- Written approval of v0.4 remains pending. No work beyond first slice until approval is on file.
