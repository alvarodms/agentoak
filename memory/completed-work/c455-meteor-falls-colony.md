# C455: The little BAGON (Meteor Falls 1F)

Was 13 pages, 6 boxes, 17 A-presses and a forced Lv27 battle. Now 1 page, 1 press, then sound.

## The scene
`MeteorFalls_1F_1R_EventScript_ColonySighting`, coord events 15,17 and 15,18 (unchanged since C422: VAR_TEMP_2 0, VAR_METEOR_FALLS_STATE 1, Badge 4). <!-- artifact: grep:SE_LITTLE_THUD@include/constants/songs.h; grep:Text_LittleOne:@data/maps/MeteorFalls_1F_1R/scripts.inc; playtests/meteor-falls-colony-sighting-releases.json; playtests/meteor-falls-fang-bag-full.json; playtests/meteor-falls-fang-after-champion.json -->
1. The researcher (12,17, never leaves it) turns right: "Shh! Stay still…"
2. He turns back to the falls. 40 frames, BAGON cry, 24 frames, SE_LITTLE_THUD.
3. `delay 150` after the thud ends. Measured from the thud's start to the second cry: 179 frames, about 3 seconds.
4. The cry again. He turns right. FLAG_METEOR_FALLS_COLONY_EVENT is set, control returns.

## Talking to him
Not heard yet: "Shh…". Heard, fang unclaimed: three short pages and the DRAGON FANG (checked before the Champion branch). Fang claimed: "…It'll try again.", or after the League his untouched C209/C215/C225 speeches.
- **0x280 FLAG_METEOR_FALLS_COLONY_EVENT** = the player has heard the scene. Nothing else.
- **0x44 FLAG_METEOR_FALLS_DRAGON_FANG** = the fang was received. A save from before C455 with 0x280 set can get a second fang; accepted.
- **Full bag**: `giveitem` then `goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull`, so no flag is set and the offer repeats. The ex-Magma grunt (24,30, RARE CANDY) got the same line; before, a full bag lost his candy for good.

## The thud: SE_LITTLE_THUD, song slot 270
sound/songs/se_little_thud.s, voicegroup_rs_sfx_2, priority 4, MUSIC_PLAYER_SE1. Track 1: voice 6 (timpani), one Fn2 hit that bends down and fades. Track 2: voice 5 (noise), a faint scuff. It replaced the first dummy slot after se_sudowoodo_shake.
**Checked, not heard.** Nobody has listened to it.
- By reading: one onset; written Fn2, below An2, the lowest hit in SE_M_VITAL_THROW2; about 0.4 s of score. SE_LEDGE is two quick notes going up.
- By one rough offline render of track 1 (no scuff, no reverb): swells for about 60 ms, then fades, gone by about 260 ms, strongest near 160 Hz.
- **Open risk, SE_WALL_HIT**: it is also one low hit of about 0.2 s that sinks and fades (Gn1, voicegroup_rs_sfx_1 voice 89: square wave, sweep 106, decay 2). The render drew it as a flat tone, so that comparison proves nothing. What separates them on paper: a drum sample against a buzzing square wave, a different pitch, the scuff, the pan to the left, and that the player is standing still between two cries. A person has to judge it. If a tester hears a wall bump, change this song file.

## Early-catch trade
The Lv27 BAGON at Badge 4 is gone. BAGON is still wild in Safari Zone South (20%, Lv25-27) and Meteor Falls B1F_2R (20%, Lv30-35), among later caves, and is a starter choice.

## Lint (tech-debt 453)
`check_box_budget.cjs` rows take optional `playtests`, `files`, `retiredWords`. <!-- artifact: grep:function checkLeftovers@scripts/check_box_budget.cjs; grep:retiredWords@scripts/data/box_budgets.json --> Selftest 14/14. Planted on the real files: a missing playtest name, and "Go take a closer / look" split over a line break; both FAILed, both restored. Matching is case-sensitive on purpose: Route 119's Weather Intern says "Barometric pressure", which is not HARTLEY's retired "barometric". `_ColonyResearcherGift` counts 4 pages, 4 presses because the wordiest path includes the bag-full box (3 pages without it).

## Playtests
Rewritten: meteor-falls-colony-sighting-releases (cry, thud, 120 frames without a cry, cry, in that order; one-time fang; still there later). New: meteor-falls-fang-bag-full, -fang-after-champion, -researcher-listening, -ex-magma-bag-full. meteor-falls-researcher-after-champion now starts with the fang claimed.
**Full ITEMS pocket in a scenario**: a bag entry is capped at 999, so use three items at 990 each (10 slots of 99 apiece = 30 slots).

## Human-only
Whether the thud reads as a small body (its likeness to the wall bump can be measured: tech-debt 456), whether the silence worries, whether players choose to talk to him.
