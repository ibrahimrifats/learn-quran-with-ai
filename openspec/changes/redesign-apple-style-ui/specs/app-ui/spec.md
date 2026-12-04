## ADDED Requirements

### Requirement: The app follows the Apple-style design
Every screen SHALL use the design's palette, radii and type scale from one
set of tokens in `globals.css`, in both dark and light themes. Text SHALL
have a contrast of at least 4.5:1, and every tap target SHALL be at least
44 × 44 px.

#### Scenario: Theme switch
- **WHEN** the reader switches Appearance from Dark to Light in Settings
- **THEN** every screen uses the light palette (`#F2F2F7` background, `#00704E` tint) without a reload

### Requirement: No existing feature is removed
Every feature in the checklist in design.md §5 SHALL remain reachable and
working after the redesign.

#### Scenario: Juz browsing still reachable
- **WHEN** a reader opens All surahs and picks Juz
- **THEN** the juz list shows, and each juz opens as it does today

#### Scenario: Support and login still reachable on a phone
- **WHEN** a reader on a 390 px screen opens the Settings tab
- **THEN** the Account, Support Noor, Install app and Send feedback rows are present and work

### Requirement: Tab navigation
On phones the app SHALL show a bottom tab bar with Read, Practice, Saved and
Settings. Each tab SHALL be a real URL. On tablet and desktop the same items
SHALL appear in a top bar. The tab bar SHALL hide while a recitation take is
running.

#### Scenario: Tab is a link
- **WHEN** the reader taps Saved
- **THEN** the URL becomes `/{locale}/saved` and the Saved tab is marked current (`aria-current="page"`)

#### Scenario: RTL
- **WHEN** the UI language is Arabic
- **THEN** the tab order and chevrons are mirrored

### Requirement: No offline banner
The app SHALL NOT show an "offline" banner or disable Read with AI or
Memorize based on the browser's online status.

#### Scenario: Online status misreported
- **WHEN** the browser reports offline while the network works
- **THEN** every mode and link stays enabled

### Requirement: Ayah bookmarks stored on the device
A reader SHALL be able to bookmark any ayah from its card or its options
sheet, and see all bookmarks in the Saved tab. Bookmarks SHALL be stored only
in the browser (`localStorage`) and never sent to a server.

#### Scenario: Save and open
- **WHEN** the reader bookmarks 2:255 and opens the Saved tab
- **THEN** Al-Baqarah · Ayah 255 is listed, and tapping it opens the reader at that ayah

#### Scenario: Corrupt storage
- **WHEN** the stored bookmark data is not valid JSON
- **THEN** the Saved tab shows the empty state ("Tap the bookmark on any ayah to save it.") and no error

### Requirement: Continue reading
The home screen SHALL show a Continue reading card with the last ayah the
reader viewed on this device, with Resume and Read with AI actions. The home
and surah page HTML SHALL stay the same for every visitor (INVARIANT 6).

#### Scenario: Returning reader
- **WHEN** the reader viewed 18:10 yesterday and opens home
- **THEN** the card shows Al-Kahf · Ayah 10, and Resume opens the reader at 18:10

#### Scenario: First visit
- **WHEN** there is no reading history
- **THEN** the card offers Al-Fatihah · Ayah 1
