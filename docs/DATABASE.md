# Local storage and future database

## Current schema

AsyncStorage stores one JSON snapshot under `pinhunter:progress:v1`. The key identifies the schema. Storage is device and app scoped. The browser preview has its own origin. Only fixtures are shared across installations.

| Field        | Type and meaning                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| `active`     | Null or a round with `length` of 9 or 18 and a zero-based `index` pointing at a visited hole                        |
| `rounds`     | Newest saved first. Each has a local ID, start date as an ISO string and 9 or 18 hole scores                        |
| `scores[]`   | Integer `strokes` from 1 through 20 and integer `putts` from 0 through strokes. Strokes include putts and penalties |
| `attending`  | Sample event IDs selected locally                                                                                   |
| `steps`      | Drill ID followed by the zero-based step number                                                                     |
| `seenEvents` | Whether the sample notification has been opened                                                                     |

### Backward-compatible additions

The v1 key and required fields are unchanged. New fields are optional. Existing histories, drafts, RSVPs, read status and checked steps load without migration.

- `profile` holds one trimmed display name (1–32 characters), a supported home card with `short11: false` and an optional self-reported handicap. Values have at most one decimal and range from −9.9 to 54. Golf plus handicaps are stored as negative numbers. Omitting the field leaves the handicap unset. This profile is local and provides no authentication.
- `active.practice` and `rounds[].practice` are optional booleans. True excludes a scorecard from personal results. Absent or false keeps previous local records eligible. Practice changes preserve dates, scores and simulated shots. Sample IDs stay read-only.

| Optional field                                | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `active.card` and `rounds[].card`             | Published rounds store `version`, `tee` and a boolean `short11`. The `eagle-hills-2026`, `tara-hills-2026` and `ashland-2026` editions accept Black, White, Gold and Red. The `johnny-goodman-2026`, `benson-park-2026` and `bay-hills-2026` editions accept Blue, White, Gold and Red. `willow-lakes-2026` accepts Black, Blue, White and Green. Only 18-hole Eagle Hills rounds may use `short11`. An absent card identifies the original practice data. |
| `scores[].fairwayMiss` and `scores[].girMiss` | Optional direction for a false answer. Left, Right, Short, Long, Short left, Short right, Long left or Long right. New entries use the four cardinal directions. Diagonals remain valid for history. A miss with no direction stays unspecified. No fairway directions on par 3s.                                                                                                                                                                          |
| `bag`                                         | Optional list of 1–14 clubs. Each has a trimmed unique name (case insensitive, up to 28 characters) and `yards` of 1–500 whole yards or explicit `null` for manual aim. An absent bag selects demo carries. Existing numeric bags retain their club count and distances. Shot names are snapshots.                                                                                                                                                         |
| `appearance`                                  | Optional golfer marker choices. Integer `polo` from 0 through 4 and `tone` from 0 through 5. No location or identifying information.                                                                                                                                                                                                                                                                                                                       |
| `scores[].fairway` and `scores[].gir`         | Boolean responses. A missing value is unanswered. Fairway percentages exclude par 3s. Map suggestions are recomputed on demand. A confirmed suggestion becomes a regular editable answer.                                                                                                                                                                                                                                                                  |
| `scores[].shots[]`                            | Demo club and landing `{ x, y }` in local yards, relative to this hole’s tee. Published shots at the hole’s full `y` length may add finite `beyondCenter` yards greater than zero and at most 40. Omit for older or shorter shots. No location, timestamp or GPS sensor data.                                                                                                                                                                              |
| `localEvents[]`                               | Name, local ID, display date, format, holes, details and a same-device demo code. Codes provide no identity or authorization.                                                                                                                                                                                                                                                                                                                              |
| `templates[]`                                 | Selected formats. When absent the 2v2v2v2 example is available. An empty list stays empty.                                                                                                                                                                                                                                                                                                                                                                 |
| `practiceLog[]`                               | Drill ID, completion timestamp and planned minutes. Completed drills count toward the local Monday-based week. Undo removes that completion. Restarting the session retains prior minutes.                                                                                                                                                                                                                                                                 |

Corrections to saved rounds replace only strokes, putts, fairway and green answers and their directions on an existing hole. They keep the round ID, date, demo shots and hole order. Nearby coordinates, scouting, camera state and external Earth destinations are never saved.

Older step checks have no timestamps, so they remain checked without backfilling dates. The daily schedule uses the calendar on the device and shows event times as Central wall time. No push deliveries, invitations or remote writes occur.

The stroke cap is a demo input constraint. The decoder resolves each round’s own [scorecard edition](COURSE_DATA.md) before validating shot bounds. Old records retain their original practice pars and shot limits. Unknown editions, unsupported tees, invalid directions and contradictory answers fail validation. Predictions and projected tracers are derived on demand and never saved as shots. Samples never enter the saved rounds array. Gross score and putting averages exclude the active round and group by hole count.

## Failure and migration rules

- Missing data initializes an empty snapshot. Malformed records prevent writes until the read succeeds. Retry cannot repair permanently invalid data. Preserve the original for recovery.
- Serialized writes prevent an older slow write from replacing newer progress. A failed write can be retried. The final snapshot replaces the active round with one history record. Only a successful write closes review. An abrupt process kill before the write completes can still lose the newest change.
- Builds predating optional carries can read numeric bags only. Keep the current decoder when testing a device with saved blank carries. Do not clear progress on a downgrade.
- The foreground green view stores no coordinates, permission state or accuracy values in the snapshot. Restarting a round from storage requires a fresh GPS opt-in.
- The snapshot has no remote backup, transaction log or multi-device merge. Do not store credentials, location history or other sensitive records here.
- Before a schema change, test a versioned decoder against older fixtures, migrate a copy, validate and read back the new snapshot before retiring the old key. Freeze the v1 hole definitions or migrate past scores first.

## Candidate cloud model

No cloud resources are provisioned. Proposed document groups are `users/{uid}`, `users/{uid}/clubs`, `courses/{courseId}/tees`, `rounds/{roundId}/holes`, per-hole shots, `events/{eventId}/teams` and user practice sessions. Plan membership checks, owner-scoped writes, server-side validation, retention and deletion tests before sync. Keep aggregate leaderboards and analytics reproducible from authoritative records.
