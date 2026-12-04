## ADDED Requirements

### Requirement: Verdicts keep pace with the reader on low-end phones
The recitation check SHALL do bounded work per audio chunk, independent of
how long the take has run. On a low-end Android phone (Cortex-A53/A55 class,
Chrome), the time from a sound being spoken to its verdict SHALL have a p95
under 800 ms over a 3-minute take. That time SHALL NOT grow during the take.

#### Scenario: Long take on a slow phone
- **WHEN** a learner recites Al-Baqarah for 3 minutes on a low-end Android
- **THEN** p95 verdict lag is under 800 ms, and the lag in the last minute is no higher than in the first

#### Scenario: Engine briefly falls behind
- **WHEN** several chunks arrive at once because the phone was busy
- **THEN** every chunk is decoded and judged in order, and no word verdict is lost

#### Scenario: Ten-minute take
- **WHEN** a learner recites for 10 minutes on a low-end Android
- **THEN** the take does not end with `engine_failed` because of backlog

### Requirement: Faster decoding never changes what was heard
The streaming decoder SHALL give exactly the sounds the SDK's `decodedOf`
gives for the same frames: the same ids, times and confidences, and the same
settled count after every chunk. A verdict SHALL depend only on the audio,
never on how fast the phone is.

#### Scenario: Decoder parity
- **WHEN** random frames are split into random chunk sizes and fed to both decoders
- **THEN** the judge's input is identical after every chunk and at the end

#### Scenario: Same verdict on every phone
- **WHEN** the same take is checked on a fast and a slow phone
- **THEN** every chunk is judged, in order, on both, so the verdicts are the same

### Requirement: Device measurements stay on the device
Lag and speed measurements SHALL be kept only in the browser's local
storage, and SHALL NOT be sent anywhere (INVARIANT 4).

#### Scenario: Profile is local
- **WHEN** several takes have built a device profile
- **THEN** no network request contains lag or profile data

### Requirement: The learner sees when the check is catching up
While the check is more than 1.5 s behind the reader, a polite, translated
"Catching up…" hint SHALL be shown. It SHALL be hidden again once the lag
is under 0.8 s.

#### Scenario: Slow moment
- **WHEN** live lag rises above 1.5 s during a take
- **THEN** the hint appears without moving the layout, is announced politely to screen readers, and disappears once the lag falls below 0.8 s
