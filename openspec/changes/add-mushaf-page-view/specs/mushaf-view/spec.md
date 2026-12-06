## ADDED Requirements

### Requirement: Readers can read the Quran page by page as a printed mushaf
Noor SHALL offer a page view for two mushafs, Madani 15-line and IndoPak
15-line. Each page SHALL show the same words on the same lines as the
printed edition it comes from, in that mushaf's script, right to left in
every interface language. The text SHALL be shown as published by a verified
source (INVARIANTS 1 and 2), never converted or generated in code.

#### Scenario: A Madani page matches print
- **WHEN** a reader opens `/mushaf/madani/2`
- **THEN** they see Al-Baqarah 2:1–2:5 on 15 lines, word for word as on page 2 of the King Fahd Complex print

#### Scenario: An IndoPak page shows IndoPak script
- **WHEN** a reader opens page 1 of the IndoPak mushaf
- **THEN** the text is in IndoPak script and line breaks match the chosen IndoPak 15-line print

#### Scenario: Unknown page
- **WHEN** a reader opens `/mushaf/madani/700`
- **THEN** the not-found page is shown

### Requirement: Mushaf pages are static, fast and work offline
Mushaf page HTML SHALL be the same for every visitor and SHALL NOT read
cookies, headers or search params on the server (INVARIANT 6). A page not
opened before SHALL render in under 1 s on a mid-range phone on 4G. The next
and previous pages SHALL be preloaded, so a flip renders in under 100 ms.
The surah reader's first-load JavaScript SHALL NOT grow.

#### Scenario: No garbled glyphs while a font loads
- **WHEN** a Madani page is opened and its page font is still loading
- **THEN** a same-size skeleton is shown, never boxes or wrong letters, and the layout does not shift when the page appears

#### Scenario: Instant page flip
- **WHEN** a reader has been on page 50 for a moment and swipes to the next page
- **THEN** page 51 appears with no loading skeleton

#### Scenario: Offline after download
- **WHEN** a reader downloaded the Madani mushaf in Settings › Offline and opens page 300 with no connection
- **THEN** page 300 shows in full

### Requirement: Readers choose their mushaf and move between it and the reader
Settings SHALL offer "Mushaf type" (Madani or IndoPak), saved on the device.
The default SHALL be IndoPak for Bengali, Urdu, Hindi, Assamese and Punjabi,
and Madani for every other language. "Open in mushaf" in the surah reader
SHALL open the page of the chosen mushaf that holds that ayah, and the
mushaf page SHALL link back to the ayah in the reader.

#### Scenario: Open an ayah in the mushaf
- **WHEN** a Bengali reader with no saved choice taps "Open in mushaf" on 2:255
- **THEN** the IndoPak page holding 2:255 opens and that ayah is briefly highlighted

#### Scenario: Back to translation
- **WHEN** a reader taps an ayah on a mushaf page and chooses "Read with translation"
- **THEN** the surah reader opens at that ayah

### Requirement: Mushaf pages are accessible
Screen readers SHALL read each ayah as Arabic Unicode text, not as glyph
codes. Copying text from a mushaf page SHALL give Unicode Arabic text.

#### Scenario: Copy from a Madani page
- **WHEN** a reader selects a line on a Madani page and copies it
- **THEN** the clipboard holds the Unicode Arabic of those words, not private-use characters
