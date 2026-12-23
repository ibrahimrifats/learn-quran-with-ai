## ADDED Requirements

### Requirement: Ramadan plans sync what was read
The mobile API SHALL store the ayat read in each khatm and accept pages beyond the first khatm. A field the app leaves out SHALL keep its stored value.

#### Scenario: Second khatm
- **WHEN** an app uploads page 605 of a two-khatm plan
- **THEN** the page is accepted

#### Scenario: Older app
- **WHEN** an app that does not know the ayah ranges uploads a plan
- **THEN** the stored ranges stay

### Requirement: Onboarding answers belong to the account
The chosen translation, word-by-word, transliteration and reminder choices SHALL be stored on the signed-in reader's profile only.

#### Scenario: Guest finishes onboarding
- **WHEN** a reader finishes onboarding without signing in
- **THEN** their answers stay on the phone
