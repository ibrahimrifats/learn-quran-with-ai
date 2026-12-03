## ADDED Requirements

### Requirement: The learner can replay their own recitation
After a practice or memorize take, the session report SHALL play the
learner's real recorded audio, both as one full take and per ayah. The
recording SHALL stay in the browser tab's memory. It SHALL NOT be uploaded,
and it SHALL be deleted on Start over, on mode change and when the page
closes.

#### Scenario: Full replay
- **WHEN** the learner finishes a take and presses "Play full"
- **THEN** they hear their own voice from the start of the take

#### Scenario: Per-ayah replay
- **WHEN** the learner presses ▶ on ayah 3 in the line-by-line list
- **THEN** playback starts within ±0.7 s of their first word of ayah 3 and stops after its last word

#### Scenario: Recording stays on the device
- **WHEN** a take is recorded and replayed
- **THEN** no network request contains the audio

#### Scenario: Recording unavailable
- **WHEN** the browser has no `MediaRecorder` or the second microphone stream fails
- **THEN** practice still works, and the report says no recording is available

### Requirement: The reciting word is highlighted during reference audio
While reference ayah audio plays, the reader SHALL highlight the Arabic word
being recited, in every mode. The highlight SHALL be within 150 ms of the
audio. Timings SHALL come only from a verified source (INVARIANT 2). They
SHALL be loaded only when audio is played, and the surah page HTML SHALL
stay the same for every visitor (INVARIANT 6).

#### Scenario: Word follows the reciter
- **WHEN** the reader presses ▶ on 1:7
- **THEN** the highlight moves through its 9 words in order, matching the reciter

#### Scenario: Missing timings
- **WHEN** no timings exist for the surah or the file fails to load
- **THEN** the audio plays as before with no highlight, and no error is shown
