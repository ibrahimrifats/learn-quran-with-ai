## ADDED Requirements

### Requirement: Translations are credited where they appear
Every place that shows a translation SHALL show one line with QuranEnc.com, the translation's publisher and its version.

#### Scenario: Reading a surah
- **WHEN** a reader opens a surah with a translation
- **THEN** one linked credit line stands under the surah's title

#### Scenario: Sharing
- **WHEN** a reader copies or shares an ayah with its translation
- **THEN** the text carries the credit line

### Requirement: Translations are shown in full
The reader SHALL show the translation unchanged and SHALL offer the translator's notes with each ayah that has them.

#### Scenario: An ayah with notes
- **WHEN** an ayah has notes
- **THEN** its markers stay in the text and the notes open under it

### Requirement: Imports are complete or refused
The import SHALL write nothing when any file is incomplete or a translation we show is no longer published.

#### Scenario: A missing ayah
- **WHEN** a downloaded file misses an ayah
- **THEN** the import stops and the stored files stay as they were
