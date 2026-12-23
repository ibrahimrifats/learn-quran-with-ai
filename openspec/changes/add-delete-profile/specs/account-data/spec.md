# Account data

## ADDED Requirements

### Requirement: A reader can erase their history and keep their sign-in

The system SHALL let a signed-in reader delete their own history and profile
answers without deleting their account.

#### Scenario: Delete Profile

- **WHEN** a signed-in reader confirms Delete Profile
- **THEN** their plan, activity, reading days, points and answers are deleted
- **AND** their email, name and invite code remain
- **AND** every device is signed out

#### Scenario: Someone else's data

- **WHEN** a reader deletes their history
- **THEN** no other reader's rows change

#### Scenario: Guest

- **WHEN** the call has no signed-in reader
- **THEN** it is refused
