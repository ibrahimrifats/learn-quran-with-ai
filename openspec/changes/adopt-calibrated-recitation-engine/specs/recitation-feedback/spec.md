# Spec Delta

## Purpose

Decides what a learner is told about their recitation in Read with AI and
Memorize: judgements come only from Quran Lab's documented calibrated engine,
proven by its published vectors, with a known rate of false flags.

## ADDED Requirements

### Requirement: Judgements come only from the calibrated engine
Every mistake shown, highlight or count of mistakes SHALL come from the
documented engine run on the whole take after it ends, with thresholds read
from the loaded model's calibration. The app SHALL NOT decide a mistake by
comparing decoded text or tokens with the ayah, by thresholds written in
code, or by any other model.

#### Scenario: Flags after the take
- **WHEN** the learner recites ayat 2:1 to 2:3 and taps Stop
- **THEN** flags appear on those ayat once the engine has read the whole take, and none appeared while they recited

#### Scenario: No calibration
- **WHEN** the loaded model has no calibration
- **THEN** the reader shows what was heard, flags nothing, and the report says the check is unavailable on this device

### Requirement: The engine is proven by Quran Lab's vectors
The project's tests SHALL run the engine on every case with heads in the
engine vectors file for the calibration in use. Every number SHALL match
within the file's tolerance, and every flag SHALL match exactly. A failure
SHALL fail `make check`, and the tolerance SHALL never be loosened.

#### Scenario: Vectors pass
- **WHEN** `make check` runs
- **THEN** every vectors case passes: log-likelihood ratios within 0.001 nats, probabilities within 0.0001, ratios within 0.001, spans and flags exact

#### Scenario: Fixture integrity
- **WHEN** the vectors fixture's SHA-256 differs from the one in Quran Lab's index
- **THEN** the test fails before any case runs

### Requirement: Only validated checks show by default, at the strict set
By default the learner SHALL see only checks whose calibration status is
`validated`, flagged at the `strict` set. A check with status `off` SHALL
never show. Ghunna and tafkheem SHALL never be flagged.

#### Scenario: Experimental check hidden
- **WHEN** a site class has status `experimental` and its fused value is above its strict threshold
- **THEN** no flag is shown for it

#### Scenario: Strict set
- **WHEN** a fused value equals the strict threshold exactly
- **THEN** it is not flagged

### Requirement: Recitation is followed live without judgement
While a take runs, the reader SHALL light the current word and keep it on
screen, and SHALL mark no word as right or wrong.

#### Scenario: Live following
- **WHEN** the learner is reciting word 4 of 2:2
- **THEN** word 4 is lit as the current word, and no word is red or green

### Requirement: Flags appear ayah by ayah, without blocking the page
After Stop, the engine SHALL run off the main thread and show each ayah's
flags as soon as that ayah is done. The reader SHALL say that the check is in
progress until the last ayah is done.

#### Scenario: Mean ayah on a low-end phone
- **WHEN** the take was one ayah of 75 units or fewer on a low-end Android
- **THEN** its flags appear within 2 s of Stop (p95), and scrolling and taps stay responsive

#### Scenario: Several ayat
- **WHEN** the take covered 2:1 to 2:5
- **THEN** 2:1's flags appear first and the others follow in order, while "Checking…" shows

### Requirement: Joined ayat are not flagged where the reading changes
When the learner joins two ayat without stopping, the app SHALL show no flag
inside the last word of the first ayah. When it cannot tell whether the
learner stopped, it SHALL treat the ayat as joined.

#### Scenario: Ayat joined
- **WHEN** the learner reads the end of 2:2 straight into 2:3
- **THEN** no flag is shown in the last word of 2:2

### Requirement: No percentage or score is shown
The app SHALL show no percentage, score or grade for a letter, a word, an
ayah or a take. The session report SHALL show counts instead: words read,
and places flagged.

#### Scenario: Report after a take
- **WHEN** a take ends with 2 places flagged in 24 words read
- **THEN** the report shows "24 words read" and "2 places to review", and no percentage

### Requirement: Wording states what was heard, never a ruling
Feedback text SHALL say what the model heard against what the ayah has. It
SHALL NOT use words that sound like a religious ruling on the learner's
recitation. A line saying that automatic feedback can be wrong and does not
replace a qualified teacher SHALL show wherever flags show.

#### Scenario: Flag text
- **WHEN** a vowel was inserted after a letter with sukūn
- **THEN** the text says what the ayah has and what was heard, and does not call the recitation invalid or sinful

### Requirement: The recitation stays on the device
The engine SHALL run in the browser. No audio, heads or flags SHALL be sent
to Noor's servers or anyone else.

#### Scenario: Network during a check
- **WHEN** a take is recorded and checked
- **THEN** no network request carries its audio, heads or flags
