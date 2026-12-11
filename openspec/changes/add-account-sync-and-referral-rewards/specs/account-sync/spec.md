## ADDED Requirements

### Requirement: Onboarding answers sync for signed-in readers
The apps and web SHALL save goals, Arabic level, daily minutes, UI language and Arabic script to `user_onboarding` when the reader is signed in. First name and greeting SHALL never be sent. The newest `client_updated_at` SHALL win.

#### Scenario: New phone
- **WHEN** a reader who finished onboarding signs in on a second phone
- **THEN** the saved answers are restored and onboarding questions already answered are skipped

#### Scenario: Older write arrives late
- **WHEN** a write with an older `client_updated_at` arrives after a newer one
- **THEN** the stored answers stay the newer ones

### Requirement: Dashboard data syncs by state, not deltas
`sync_reading` SHALL merge each sent day with the stored day: ayat by set union, seconds by maximum. Sending the same state again SHALL change nothing. Days outside `[UTC today − 2, UTC today + 1]` SHALL be ignored.

#### Scenario: Retry after timeout
- **WHEN** the same sync is sent 10 times
- **THEN** the stored day and the points equal those after one call

#### Scenario: Two devices on the same day
- **WHEN** a phone sends ayat {1, 2} and a tablet sends {2, 3} for the same day
- **THEN** the day has 3 distinct ayat

### Requirement: Restore the dashboard in one call
`get_dashboard()` SHALL return the last 371 days, lifetime totals, the daily goal, points and invite summary in one response.

#### Scenario: Reinstall
- **WHEN** a reader reinstalls the app and signs in
- **THEN** the streak, week chart and totals match their other devices

### Requirement: Guests stay device-only
Without an account nothing in this change SHALL be sent to the server, except an anonymous invite click or Android install ping.

#### Scenario: Guest reads
- **WHEN** a signed-out reader reads for 10 minutes
- **THEN** no sync request is made
