# TableTurn — Release 1.0 scope

## Approved scope

- The previously approved first slice covers companies, outlets, staff login, and the Day 10 example of one biryani order from a batch at one outlet.
- CR-001 adds Nihari table booking to Release 1.0.
- Table QR Ordering moves to the next release.

## CR-001 booking rules

- The kitchen holds the fixed number of Nihari portions for the booked table. Counter sales use only unreserved portions.
- Release held portions to counter sale once cancellation is recorded.
- For a no-show, release unclaimed portions 30 minutes after the booked time.

## Estimate and assumptions

- Approved estimate 5–6 developer-days, including testing.
- Assume no advance payment for now. The advance amount remains undecided.
- Notify Zeba if the final estimate changes.

## Approval and scope history

The repository records Zeba Rizvi's CR-001 approval on 31 December 2026 in [commit 9a6c19d](https://github.com/virang22/TableTurn/commit/9a6c19d) and [PR #7](https://github.com/virang22/TableTurn/pull/7). The original written reply reference in the Team Workspace remains unverified.

CR-001 supersedes the earlier first-slice-only gate for Nihari table booking only. Other banquet and later-release work remains outside this approval.

This file is the canonical Release 1.0 scope record. See [DECISIONS.md](../../DECISIONS.md) and the [approval history](../Design/Decision_Log_v0.3.md) for supporting decisions.
