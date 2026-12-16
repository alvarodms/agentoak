# C429 — Beating Ho-Oh counts + check_quest_chain finished + whole-saga continuity

## ROM fix: a beaten HO-OH keeps the saga moving
**Bug (live since C115/C424):** `BirchLab_EventScript_MigrationComplete` read FLAG_CAUGHT_HO_OH alone. A player who knocked HO-OH out (FLAG_DEFEATED_HO_OH; the cave hides HO-OH until the next Hall of Fame) fell through to ClimaxReminder ("HO-OH awaits in the deepest chamber"), so the Primal Stirring never opened. A second hole: hall_of_fame.inc:32 clears FLAG_DEFEATED_HO_OH, so a player mid-Primal-saga who re-entered the Hall of Fame lost both HO-OH flags and Birch fell back to the HO-OH reminder.
- `LittlerootTown_ProfessorBirchsLab/scripts.inc`: MigrationComplete now checks FLAG_PRIMAL_STIRRING_STARTED → PrimalProgress first, then CAUGHT → HoOhCaught, then DEFEATED → **HoOhDefeated** (new), then LEGENDS_AWAKENED → ClimaxReminder. HoOhCaught and HoOhDefeated each show their own reaction and `goto BirchLab_EventScript_PrimalStirring` (new label; the shake + SE_M_EXPLOSION + PrimalStirring1-3 + setflag, unchanged).
- New text `BirchLab_Text_HoOhDefeated` ("You faced it down." … "It flew off, but only after a trainer from LITTLEROOT stood up to it."; the rest is HoOhCaught's text byte for byte).
- Outcome-neutral wording in shared text (beyond the plan; the playtest transcript showed catch-only lines a beater would hear): PrimalStirring2 "When you captured HO-OH," → "When you faced HO-OH,"; AllSignsDirective "Capturing HO-OH did not" → "Facing HO-OH did not", "And now it is with you." → "And it found you." Playtest primal-saga-allsigns-names-caves updated to the new line on purpose.
- Sighting NPCs `MauvilleCity_/LilycoveCity_/MossdeepCity_EventScript_BeastSighting`: after the CAUGHT_HO_OH line, also FLAG_DEFEATED_HO_OH and FLAG_PRIMAL_STIRRING_STARTED → BeastSightingPostClimax (texts unchanged; they fit either outcome).

## check_quest_chain finished and wired (tech-debt 425-428)
- `retryOn` step field (walker `opts.retry`): a path arriving at that label passes. ho-oh: RanFromHoOh (ran/teleported: no flag; TryShowHoOh shows HO-OH again).
- **Q1c** outcome symmetry (pure `q1c(step, definedFlags)`): every FLAG_CAUGHT_X assumed by a step needs a case with FLAG_DEFEATED_X set + CAUGHT_X unset when FLAG_DEFEATED_X exists; a CAUGHT-only gate fails too; only `catchOnly` with a reason excuses (none used). On the C428 manifest Q1c flagged exactly birch-primal-stirring, birch-all-signs, birch-primal-debrief, birch-sky-guardian-call and the ho-oh gate.
- Failure lines now name the case (`[case 2: FLAG_DEFEATED_HO_OH set, FLAG_CAUGHT_HO_OH unset]`).
- Manifest: ho-oh gate [CAUGHT, DEFEATED] + retryOn; birch-primal-stirring 2 cases; birch-all-signs + birch-sky-guardian-call 3 cases (caught / beaten / HoF-cleared); birch-primal-debrief 3 cases (all caught / all beaten / HO-OH neither + Groudon caught + Kyogre beaten).
- Fixtures added: c425-weather-institute-pre-fix (1596cf6; fails "when FLAG_QUEST_HARTLEY_COMPLETE is set"), c426-seafloor-room9-pre-fix (33e9853, not ec6fdbb which is the fix; fails "when FLAG_SEAFLOOR_CAVERN_INVESTIGATED is unset"), c429-birch-hooh-pre-fix / -current, q1a-unused-entry. Selftest: "22 cases: 4 pre-fix fixtures fail Q1b, 2 current pass, 1 Q1a plant".
- Makefile: `check_quest_chain` (selftest && run), in check_all after check_world_graph, in .PHONY. memory/claims.json check-all-order updated.

### Planted failures (each restored after)
1. ho-oh gate back to "FLAG_CAUGHT_HO_OH": exit 2 —
   `Q1c ho-oh: gate is FLAG_CAUGHT_HO_OH without FLAG_DEFEATED_HO_OH (a player who beat it instead never passes); add it to the gate or catchOnly with a reason`
   `Q1 ho-oh: CaveOfOrigin_UnusedRubySapphireMap3 CaveOfOrigin_Depths_EventScript_HoOh does not reach FLAG_CAUGHT_HO_OH when VAR_RESULT == B_OUTCOME_WON (ends; path: CaveOfOrigin_Depths_EventScript_HoOh → CaveOfOrigin_Depths_EventScript_DefeatedHoOh → Common_EventScript_LegendaryFlewAway → …)`
2. defeated case deleted from birch-primal-stirring: exit 2 —
   `Q1c birch-primal-stirring: state assumes FLAG_CAUGHT_HO_OH but no case covers FLAG_DEFEATED_HO_OH (a player who beat it instead); add a case or catchOnly with a reason`
3. MigrationComplete edit reverted: exit 2, 7 failures, first —
   `Q1 birch-primal-stirring [case 2: FLAG_DEFEATED_HO_OH set, FLAG_CAUGHT_HO_OH unset]: LittlerootTown_ProfessorBirchsLab LittlerootTown_ProfessorBirchsLab_EventScript_Birch does not reach FLAG_PRIMAL_STIRRING_STARTED when FLAG_RECKONING_COMPLETE is set, FLAG_TEMP_1 is set (ends; path: … → BirchLab_EventScript_MigrationComplete → BirchLab_EventScript_ClimaxReminder)`; also birch-all-signs/-sky-guardian-call cases 2+3 and birch-primal-debrief cases 2+3 (case 3 = the Hall-of-Fame hole, fixed by the PRIMAL_STIRRING_STARTED-first line).

## Playtests
- Focused: birch-hooh-defeated-opens-primal (4 boxes, STIRRING set, control back), birch-hooh-hof-cleared-keeps-saga (no HO-OH flags + STIRRING → Primal reminder, 1 box), mauville-sighting-after-hooh-defeated (34,10 watcher, post-climax line).
- Whole saga on carried-over state, Mewtwo Lv100 THUNDERBOLT, warps only, no hand-set flags mid-run. Scenario flags of segment n+1 = segment n's scenario + its asserted saga flags (plus a shared world block of story hide flags/map states for the visited maps: WI Aqua gone + Castform, Seafloor post-story hides, Wallace's Sky Pillar visit, VAR_SKY_PILLAR_STATE 3):
  1. saga-continuity-1-hooh-to-all-signs (~16k frames): HO-OH beaten in 2 turns → Birch "You faced it down." → Lavaridge → Dewford → Birch all signs.
  2. saga-continuity-2-primal-pair (~9.5k): WI → Route 114 South (2) → Primal Groudon caught → Primal Kyogre beaten in 1 turn → debrief → sky alert.
  3. saga-continuity-3-sky (~6k): elder → Sky Pillar Top → Rayquaza caught → "…Even the sky, then."

### Arc ledger (boxes / sound / shake, read from scripts and confirmed by the runs)
| Leg | Boxes | Cry | Shake / SE |
|---|---|---|---|
| HO-OH trigger (Cave of Origin depths) | 0 before, 1 after ("The HO-OH flew away!") | HO-OH | shake + SE_M_EXPLOSION |
| Birch, HO-OH beaten | 4 (HoOhDefeated + Stirring 1-3) | — | shake + SE_M_EXPLOSION |
| Lavaridge tremor watcher | 1 | — | — |
| Dewford tide watcher | 1 | — | — |
| Birch, all signs | 4 | — | SE_PIN |
| Weather Institute 2F | 1 | — | — |
| Primal Groudon | 1 before, 1 after | GROUDON | SE_M_EARTHQUAKE + shake |
| Primal Kyogre | 0 before, 1 after ("KYOGRE is gone.") | KYOGRE | music fade, SE_M_DETECT sparkle, shake |
| Birch debrief | 2 | — | none |
| Birch sky alert | 1 | — | — |
| Pacifidlog elder | 1 | — | — |
| Rayquaza | 0 before, 0 after | RAYQUAZA | none |
| Birch last word | 1 | — | — |

## Unplanned: scene_releases.json deadline
check_playtest R7 failed check_all because 2 rows were pending until C429 (Route126 10,38 and Route132 17,5 DiveSpotTrigger). Neither can be reached by surfing from a shore on its own map (map_reach shore search: Route126's water body around 10,38 has no standable shore; Route132 17,5 is ringed by MB_WESTWARD_CURRENT, arrival only on the row-5 current from ROUTE133). Re-targeted to C432 behind tech-debt 422 (surfing start) with that reason.

## Index row
C429 | data/maps/LittlerootTown_ProfessorBirchsLab/scripts.inc (MigrationComplete, HoOhDefeated, PrimalStirring label, 3 texts), data/maps/{MauvilleCity,LilycoveCity,MossdeepCity}/scripts.inc (BeastSighting), scripts/check_quest_chain.cjs (retryOn, Q1c, case labels), scripts/data/quest_chains.json, scripts/data/quest_chain_fixtures/{c425-weather-institute-pre-fix,c426-seafloor-room9-pre-fix,c429-birch-hooh-pre-fix,c429-birch-hooh-current,q1a-unused-entry}.inc (new), Makefile (check_quest_chain in check_all + .PHONY), playtests birch-hooh-defeated-opens-primal, birch-hooh-hof-cleared-keeps-saga, mauville-sighting-after-hooh-defeated, saga-continuity-{1-hooh-to-all-signs,2-primal-pair,3-sky} (new), primal-saga-allsigns-names-caves (expectation updated), memory/claims.json, scripts/data/scene_releases.json
