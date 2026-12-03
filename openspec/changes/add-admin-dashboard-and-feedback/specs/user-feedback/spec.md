## ADDED Requirements

### Requirement: Feedback form rules
The form SHALL accept a 1–5 star rating and a message of at most 1000 characters. At least one of rating or message is required. Guests SHALL also give a valid email; signed-in users SHALL NOT be asked for one.

#### Scenario: Guest without email
- **WHEN** a guest submits a rating with no email
- **THEN** submission is blocked with an inline message

### Requirement: Gentle prompt trigger
The popup SHALL appear only after 2 finished recitation checks and visits on 5 distinct days within a 30-day window, tracked in local storage only. If the window passes without reaching 5 days, counting restarts at day 1. It SHALL appear at most once per session, SHALL be closable, and SHALL never auto-appear after feedback was submitted.

#### Scenario: Closed popup
- **WHEN** the reader closes the popup
- **THEN** it does not reappear in the same session

#### Scenario: Window expired
- **WHEN** the reader visited on 4 days and 31 days have passed since the first
- **THEN** the day count restarts at 1

### Requirement: Placement and thanks
The popup SHALL be fixed at the bottom end corner on desktop and bottom-centred on mobile, without layout shift. After submission it SHALL show a "Jazakallahu khairan" message.

### Requirement: Always-available entry
A feedback link SHALL be reachable from the footer and the reader settings at any time, even after submitting.
