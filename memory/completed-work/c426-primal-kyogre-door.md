# C426 — Saga walk step 2: the Primal Kyogre door (DONE C426)

## Finding
Primal Kyogre (SeafloorCavern_Room9, LOCALID_SEAFLOOR_CAVERN_KYOGRE 17,38, trigger 17,42 VAR_TEMP_1 0) showed only after FLAG_SEAFLOOR_CAVERN_INVESTIGATED, which **only** the Room 9 researcher (8,6) set: a single-NPC gate (tech-debt 426, W3 liveness lint). Birch's caves check (BirchLab :1625) needs the same flag, so a player who walked past him could never finish the saga.

## Reach (STEP 0, scripts/lib/map_reach.cjs)
bfsReachable on SeafloorCavern_Room9 from the Room 8 arrival 5,4: 226 tiles; **17,42 reached in 62 steps**; researcher 8,6 talkable from **9,6** (other three neighbours are collision). He was **not moved**. Room 8: start 5,3, door 5,2 (Room 8 rows 2-3 are walls except 5,2-5,3 and the boulder room below).
Shortest path 5,4 → 17,42 (used by the walk-in playtests): right 7, down 22, left 3, down 1, left 1, down 1, left 1, down 2, left 1, down 8, right 1, down 2, right 5, down 1, right 1, down 1, right 4. 17,41 is a wall (expectControl "up" there fails as "frozen").

## Changes
- **SeafloorCavern_Room9/scripts.inc**
  - TryShowPrimalKyogre: the INVESTIGATED gate is gone (CAUGHT / DEFEATED_PRIMAL / ALL_SIGNS stay).
  - PrimalKyogre: no rain, no SE_M_HYDRO_PUMP, no message. Music fades (Script_FadeOutMapMusic), SE_M_DETECT + sparkle at 16,42 (Archie's orb beat), ShakeCamera + `waitse` (C418 rule), cry, battle. Rain in battle comes from Drizzle.
  - Every outcome `call`s new `PrimalKyogreCloseOut`: FLAG_DEFEATED_KYOGRE (no second KYOGRE in MARINE CAVE, like vanilla), FLAG_SEAFLOOR_CAVERN_INVESTIGATED, VAR_SHOULD_END_ABNORMAL_WEATHER 1 if VAR_ABNORMAL_WEATHER_LOCATION ≥ MARINE_CAVE_LOCATIONS_START.
  - Defeated and fled `removeobject` the sprite (it sets the same hide flag; it used to linger until reload). The catch path still uses OnResume TryRemoveKyogre.
  - KyogreFled text is now "The water goes still. / KYOGRE is gone."; KyogreCaught is unchanged; PrimalKyogreAwakens was deleted.
  - Researcher: colour only. "Something massive" before; "It came back to where it was woken." after CAUGHT or DEFEATED_PRIMAL. DeepSeaResearcherFull was deleted, and he sets no flag.
- **LittlerootTown_ProfessorBirchsLab/scripts.inc**: PrimalDebrief is two quiet boxes ("The sea's gone quiet." … "I won't write this one up."), closemessage + delay 30, no SE_PIN, no quake. Debrief3 (ozone/skyward) was deleted. The next talk → PrimalResolved → SkyGuardianTrigger ("Come quickly!").
- **Route119_WeatherInstitute_2F/scripts.inc** (tech-debt 425b resolved): HartleyQuestDone falls through to the vanilla TryStartAbnormalWeather unless ALL_SIGNS is set and Primal Kyogre is not yet settled. The Sky Guardian branches below Hartley stay unreachable after FLAG_QUEST_HARTLEY_COMPLETE (C427 audit).
- **scripts/data/scene_releases.json**: Room9 row → primal-saga-seafloor-kyogre-walk-in.json; Route128 38-40,36 rows → route128-deep-migration-surf.json. Re-targeted the other four pending-C426 rows: Route131 shimmer + SkyPillar_Top → C427 (on the Sky Guardian walk); Route126 + Route132 dive spots → C429.

## Surf / dive: no harness change needed
The "surf harness" that rows had waited on since C422 is not needed. On land facing water, `talk {answers:["yes"]}` answers "Would you like to SURF?", and the surf jump itself puts the player one tile out (count your walk from there). On MB_DEEP_WATER, the same talk answers DIVE. Underwater, `press B` + `talk {start:false, answers:["yes"]}` surfaces through the map's dive warp (Underwater_SeafloorCavern OnResume `setdivewarp` → Entrance 10,17). Walking off water onto land dismounts by itself.
Route 128: the start is Steven's island 40,23 (needs FLAG_HIDE_ROUTE_128_STEVEN/ARCHIE/MAXIE). Deep water 38,27 lies right above Underwater_Route128's door 38,26 (MB_WATER_DOOR). Swimmer ISAIAH (35,33, WALK_SEQUENCE range 5, TRAINER_ISAIAH_1) blocks column 40 around row 32, so the route goes down column 41.

## Playtests (13 new, suite 268/268)
primal-saga-seafloor-kyogre-walk-in (SE_M_DETECT, cry, rain, catch, flags, absent, control; no box before battle in transcript), -defeated (SCEPTILE Lv100 LEAF_BLADE, 1-2 turns; re-warp 16,42 → expectNoSound), -fled (press RIGHT, DOWN, A → "Got away safely"), -marine-site-closes (var 9 → SHOULD_END 1), -before-saga, primal-saga-seafloor-researcher-lines / -after (two files: no setFlag step), primal-saga-birch-debrief-quiet (expectBoxCount **2**), primal-saga-weather-institute-vanilla-after-hartley / -no-marine-before-primal-kyogre / -both-spent, primal-saga-route128-dive (island → surf → dive 38,27 → Underwater_SeafloorCavern 6,7 → surface → Entrance → Room1), route128-deep-migration-surf (pod scene, Wailmer KO, re-step quiet).
Harness lessons: expectObject only sees objects on screen (Kyogre 17,38 is off-screen from 5,4 and 9,6, so check the hide flag instead). `expectControl` passes on a turn alone, so walk explicitly before the next step.

## Index row
C426 files: pokeemerald/data/maps/SeafloorCavern_Room9/scripts.inc, data/maps/LittlerootTown_ProfessorBirchsLab/scripts.inc, data/maps/Route119_WeatherInstitute_2F/scripts.inc, scripts/data/scene_releases.json, playtests/primal-saga-seafloor-*.json (7), primal-saga-birch-debrief-quiet.json, primal-saga-weather-institute-{vanilla-after-hartley,no-marine-before-primal-kyogre,both-spent}.json, primal-saga-route128-dive.json, route128-deep-migration-surf.json. No C, no src/emulator change.
