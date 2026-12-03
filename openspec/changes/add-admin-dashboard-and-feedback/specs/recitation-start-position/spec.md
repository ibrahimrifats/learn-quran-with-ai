## ADDED Requirements

### Requirement: Start at the ayah in view
When the reader starts a recitation check without a part-way take to continue, the check SHALL begin at the first ayah visible below the sticky header, not at the first ayah of the page.

#### Scenario: Scrolled to ayah 70
- **WHEN** ayah 70 is the first visible ayah and the reader presses the mic
- **THEN** the expected recitation starts at ayah 70

#### Scenario: Pausing and resuming
- **WHEN** a take stopped part-way and its next word is still on screen
- **THEN** the check continues from that word; if the reader scrolled away, it starts at the ayah in view

#### Scenario: Nothing scrolled
- **WHEN** the page is at the top
- **THEN** the check starts at ayah 1
