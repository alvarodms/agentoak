# C454: Lost voices

Three bugs that took words away from HOENN, and the lints that keep them out.

## 1. Lines drawn off the box
The message window shows two lines and `\n` moves down without scrolling, so a second `\n` in one page draws its line below the window. 55 lines in 37 labels, 20 files. Text checks read memory, where the text is whole, so only a screenshot proves the fix.

Repaired in data/maps/*/scripts.inc (label prefix = map name unless given):
- Gyms: MauvilleCity_Gym (WattsonIntro, Defeat, PostBattle, PreRematch, PostRematch, RematchNeedTwoMons), PetalburgCity_Gym (NormanIntro, Defeat, PreRematch, RematchNeedTwoMons), MossdeepCity_Gym (TateAndLizaIntro, PreRematch, RematchDefeat, PostRematch, RematchNeedTwoMons; each twin has their own page), DewfordTown_Gym (BrawlyPreRematch, PostRematch, RematchNeedTwoMons), and RematchNeedTwoMons of LavaridgeTown_Gym_1F, RustboroCity_Gym, SootopolisCity_Gym_1F.
- VictoryRoad_1F (WallyNotGoingToLoseAnymore, WallyPostEntranceBattle).
- Towns: DewfordTown_PokemonCenter_1F BoyChallenge, LavaridgeTown MigrationVisitor, LittlerootTown PostgameRivalIntro, MauvilleCity MigrationGambler, MauvilleCity_PokemonCenter_1F ResearcherChallenge + ResearcherNormal, OldaleTown_PokemonCenter_1F ChallengeReminder, RustboroCity_PokemonCenter_1F HikerChallenge + HikerNormal.
- Routes: PetalburgWoods StayOutOfTallGrass, Route101 MigrationGlimpse2, Route110 TwoRoads, Route111 MigrationResearcher, Route119_WeatherInstitute_1F WeatherInstitute_Text_DrHartley.

Not touched: TateAndLizaDefeat, WeatherInstitute_Text_DrHartley_Migration.

**Lint**: `check_text_width.cjs` <!-- artifact: grep:function lostLines@scripts/check_text_width.cjs --> `--pages` and `--selftest`, both run by `make check_text_width`. `\l` never makes room for another `\n`. BattleFrontier_Lounge7 move descriptions get three lines (their window is taller). `new_beat.cjs` uses the same helper.

## 2. A sign that never ended
FortreeCity_Text_GymSign had lost its last line and its `$`, so reading it went on into the old man's POST-wave speech. Restored the vanilla line ("the world."). `--pages` also fails any text without `$`; this was the only one. <!-- artifact: playtests/fortree-gym-sign-ends.json -->

## 3. People hidden by their own story
A map object's `flag` hides it when set. Now `"0"`: MeteorFalls_1F_1R researcher (12,17; was FLAG_METEOR_FALLS_COLONY_EVENT), Route120 ranger (18,16) and Route121 TAUROS lady (45,8) (both were FLAG_SECOND_WAVE, set by Steven on Route 118 before either route opens). Both flags and all their other uses stay. The last two texts were tightened (Route120_Text_SecondWaveRanger, Route121_Text_SecondWavePokefan).

**Lint**: `checkObjectFlags` in check_flag_pairs.cjs <!-- artifact: grep:function checkObjectFlags@scripts/check_flag_pairs.cjs -->, run by `make check_flags`. Before the fix it named exactly these three.

## Playtests
New: mauville-wattson-laugh-on-screen (the screenshot `wattson-laugh` is the proof), meteor-falls-researcher-after-champion, route120-ranger-after-second-wave (walks on from the bridge end 9,16), route121-tauros-lady-after-second-wave, fortree-gym-sign-ends. Extended: meteor-falls-colony-sighting-releases (comes back and finds him). The three NPC checks and the sign failed on the old ROM and pass now.

## Reflection (C454)
- Verified after the build: `--pages` reads 8531 text blocks with 0 lost lines; the object lint reads 2906 map objects, none hidden by an event flag; suite 367/367 in 453 s.
- Wrong assumption for hundreds of cycles: a passing `expectText` meant the player could read the line. Memory and screen are different evidence.
- Still blind: text built in C or widened by variables. That is the pending tech-debt 454 row (harness `talk` check).
- A playtest that starts mid-bridge draws the player underneath it; start at the bridge end and walk on.
- Human-only: whether WATTSON's laugh on its own page lands better than it did when it was cut off.
