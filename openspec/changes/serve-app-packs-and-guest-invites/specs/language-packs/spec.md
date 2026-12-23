## ADDED Requirements

### Requirement: One download per language
The server SHALL offer every translation, word-by-word language and tafseer as one zip from our own domain, listed in a public index with its size and SHA-256.

#### Scenario: Reader picks Bangla
- **WHEN** an app needs the Bangla translation
- **THEN** it reads the index, downloads one zip and asks Supabase for nothing

#### Scenario: Interrupted download
- **WHEN** the app asks for the rest of a zip with a `Range` header
- **THEN** the server answers 206 with that part

### Requirement: Published packs never change
A pack's file name SHALL carry its version, and the index SHALL be published only after every zip it names.

#### Scenario: Corrected translation
- **WHEN** a translation's text is corrected and packs are rebuilt
- **THEN** a new file name appears in the index and the earlier zip still downloads

### Requirement: Printed page lines
The server SHALL publish the lines of the 604-page Madani mushaf as word positions in our own Arabic text.

#### Scenario: Every word has one place
- **WHEN** the line data is built
- **THEN** each word of the Arabic text appears exactly once, in order, or the build fails
