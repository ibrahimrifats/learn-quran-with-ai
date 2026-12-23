## ADDED Requirements

### Requirement: Guests own an invite code
A reader who has not signed in SHALL be able to get one permanent invite code, stored in the database for that app installation.

#### Scenario: Asking twice
- **WHEN** the same installation asks for its code again
- **THEN** it gets the same code

### Requirement: Guests can use a code
A guest SHALL be able to use one friend's code. It SHALL be stored at once and earn points only after sign-in.

#### Scenario: Friend's code
- **WHEN** a guest applies a valid code
- **THEN** the answer is `pending` and nobody's points change

#### Scenario: Own code
- **WHEN** a guest applies the code they own
- **THEN** the answer is `own_code` and nothing is stored

### Requirement: One account, one code
Signing in SHALL move the guest's code and claim to the account exactly once.

#### Scenario: Account without a code
- **WHEN** a guest with a code signs in to an account that has none
- **THEN** the guest code becomes the account's code

#### Scenario: Account with a code
- **WHEN** the account already has a code
- **THEN** it keeps that code, and the guest code still leads to the account

#### Scenario: Repeated merge
- **WHEN** the merge is sent again
- **THEN** nothing changes and no points are paid twice

### Requirement: Invite links open the iOS app
The site SHALL serve Apple's association file for invite links when `APPLE_TEAM_ID` is set.

#### Scenario: Team not configured
- **WHEN** `APPLE_TEAM_ID` is missing
- **THEN** the file answers 404 and invite links keep opening the website
