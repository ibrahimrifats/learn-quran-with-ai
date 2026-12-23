## ADDED Requirements

### Requirement: Readers see every tafseer
The site SHALL list every tafseer source in the database that has text, without a deploy or an app update.

#### Scenario: A new source
- **WHEN** a source and its text are added to the database
- **THEN** it is in the list within an hour

#### Scenario: A source without text
- **WHEN** a source has no text yet
- **THEN** it is not listed

### Requirement: Readers choose a tafseer
A reader SHALL be able to choose a tafseer from the list, and the choice SHALL be remembered on the device.

#### Scenario: Unknown source
- **WHEN** a request names a source that is not listed
- **THEN** the answer is 404 and the database is not asked for its text
