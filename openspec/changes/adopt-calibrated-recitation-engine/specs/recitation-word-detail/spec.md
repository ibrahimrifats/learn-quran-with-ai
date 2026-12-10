# Spec Delta

## Purpose

Answers "what was wrong with this red word?" after a take, in one small
popup: the engine's evidence for that word and nothing else.

## ADDED Requirements

### Requirement: A red word opens its popup
In Read with AI and Memorize, when no take is running, a tap or Enter on a
flagged (red) word SHALL open a small popup for that word. Words with no flag
SHALL stay as they are. The red word SHALL be a button with an accessible
name giving its reference.

#### Scenario: Red word
- **WHEN** the learner taps the red word 4 of 2:2 after a take
- **THEN** a popup opens for "2:2 · word 4"

#### Scenario: During a take
- **WHEN** a take is running
- **THEN** tapping a word opens nothing

### Requirement: The popup says what was wrong
For each flag in the word, the popup SHALL show what the ayah has at that
place and what the model heard instead, in one sentence built from the
flag's class. Where the flag's check is read from a probability head
(qalqalah, shadda), it SHALL also show that probability as the model gave
it. It SHALL show no other score or percentage.

#### Scenario: Vowel inserted
- **WHEN** the flag is a vowel heard after yā with sukūn in رَيْبَ
- **THEN** the popup says "Expected يْ with sukūn. The model heard يَ with a vowel."

#### Scenario: Qalqalah flag
- **WHEN** the flag is a missing qalqalah with P(burst) 0.31
- **THEN** the popup says the bounce on the letter was heard with 31 % probability, and the expected bounce

### Requirement: Reading the ayah again is the learner's choice
The popup SHALL offer an optional "Read this ayah again" button. Nothing
SHALL start unless the learner presses it. Closing the popup SHALL change
nothing.

#### Scenario: Learner closes the popup
- **WHEN** the learner closes the popup
- **THEN** the results stay as they were and no listening starts

#### Scenario: Learner chooses to read again
- **WHEN** the learner presses "Read this ayah again"
- **THEN** the popup closes, the results of that ayah and later are cleared, and listening starts at that ayah

### Requirement: The popup is accessible and works right to left
The popup SHALL close on Escape, on its close button and on a tap outside,
and return focus to the word. Arabic SHALL be marked `lang="ar"` and laid
out right to left. All text SHALL come from the UI text files.

#### Scenario: Keyboard
- **WHEN** a keyboard user opens the popup and presses Escape
- **THEN** it closes and focus returns to the word
