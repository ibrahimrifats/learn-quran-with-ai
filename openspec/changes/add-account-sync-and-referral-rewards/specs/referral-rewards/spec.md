## ADDED Requirements

### Requirement: One invite code per reader
A signed-in reader SHALL get one permanent 8-character invite code from `get_or_create_invite_code()`. Calling it again SHALL return the same code.

#### Scenario: Second call
- **WHEN** a reader calls `get_or_create_invite_code()` twice
- **THEN** both calls return the same code and URL

### Requirement: Joining through an invite earns 100 points at every level above
`claim_invite(code, platform)` SHALL create one referral when the caller's account is at most 7 days old, has no referral yet, does not own the code, and is not already an ancestor of the code owner. Each joined, non-voided referral SHALL add 100 points to every non-voided inviter above them in the chain.

#### Scenario: Cycle refused
- **WHEN** A invites B and B invites C, and A tries to claim B's or C's code
- **THEN** the status is `invalid` and nothing changes

#### Scenario: New account claims
- **WHEN** an account created today claims a valid code
- **THEN** the status is `claimed` and the inviter's points grow by 100

#### Scenario: Old account
- **WHEN** an account created 10 days ago claims a code
- **THEN** the status is `too_late` and nothing changes

#### Scenario: Own code
- **WHEN** a reader claims their own code
- **THEN** the status is `own_code` and nothing changes

#### Scenario: Claim repeated
- **WHEN** a reader claims again after succeeding
- **THEN** the status is `already` and the points stay the same

### Requirement: Ayat earn points for reader and inviter
Each distinct ayah a signed-in reader reads SHALL earn 10 points for the reader, at most once per ayah per local day, and at most 1,000 ayat per day. If the reader has a non-voided referral, the inviter SHALL earn the same 10 points for that ayah. Ayat read before the claim earn the inviter nothing.

#### Scenario: Same ayah twice in a day
- **WHEN** a reader syncs 2:255 twice on the same day, from one or two devices
- **THEN** it is rewarded once

#### Scenario: Daily cap
- **WHEN** a reader syncs 1,500 distinct ayat in one day
- **THEN** 1,000 are rewarded

#### Scenario: Day too far in the past
- **WHEN** a sync sends ayat for a day 5 days ago
- **THEN** no points are given for that day

### Requirement: Inviter dashboard
The inviter SHALL see link clicks, Android installs, direct joined friends, direct friends' ayat, total network joined people (`networkJoined`), total network ayat (`networkAyat`), points from invites (`networkJoined * 100 + networkAyat * 10`) and own points. Direct friends are listed by first name with their ayat, 50 per page; people further down the chain are totals only and never expose names or ids.

#### Scenario: Voided referral
- **WHEN** an admin voids a referral
- **THEN** its 100 points, its ayah points, and the entire branch below it no longer count for any inviter above

### Requirement: Link clicks are counted but earn nothing
Opening `/i/{code}` SHALL count at most one click per browser per 24 h, ignore known bots and SHALL NOT award points.

#### Scenario: Refresh
- **WHEN** a visitor reloads the invite page 5 times
- **THEN** one click is counted
