# Live desktop refresh
Built desktop successfully (build.log), generated web bundle index-BWOyPMx-.js. Using the computer-use skill, observed the normal Tessera window on journal2026-10-14 with no metadata dialog, active rich editor or save error. Closed normally via Alt+F4, observed window gone, then launched the existing local Electron against dist/desktop/main.mjs.

Fresh screenshot verified same journal/user hierarchy and metadata. Opened the existing meeting's clean time summary without entering or changing any values: start00:07 is now an ordinary text field; optional end shows ЧЧ:ММ. No AM/PM segment or clock-hour cycle. Existing creation/modification times remain padded24-hour text. Left the clean popup open for inspection. No seeding, content editing or metadata mutation was performed in the user's graph; all editing tests use isolated databases.

Visual browser regression screenshot browser/time-24-stale-popover.png was inspected: both explicit time fields, long error and retry button fully visible. Existing popover sizing/placement, colors and spacing remain intact.
