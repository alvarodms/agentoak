# C434: Release-candidate walk, Hours 6-15 (both branches) — DONE

No ROM change. Issue #228 closed (rc-u-3 passes). Measured from report.json `arrivals[]` of the chain runs (rc-u 5/5, rc-t 2/2, all walkWaits 0).

## Files
- `pokeemerald/scripts/plan_walk.cjs` (new, tech-debt 433b): BFS over lib/map_reach.cjs; blocks object start tiles, each moving object's start±range box, coord triggers (`--var NAME=V` marks a spent one), sighted-trainer sight lines (`--beaten x,y`), `--avoid/--allow/--hide FLAG`; tracks elevation over bridges; prints run-length `walk` steps. Exit 1 = no path.
- Harness (src/emulator/): `walkOneTile` waits out a live object on the next tile (or the tile it is stepping off, `MapObject.prevX/prevY` = ObjectEvent.previousCoords) in 30-frame retries up to 300 frames, then fails naming the localId; terrain blocks still fail at once; `walkWaits` per test and per arrival. `battleMessageButton`: A on "Stop learning X?" (B there loops forever with "Delete a move…?"). `ArrivalSummary.firstBoxFrame` + `soundsBeforeFirstBox`. Unit tests 112/112.
- Playtests: rc-u-3-mossdeep (re-routed), rc-u-4-sootopolis, rc-u-5-victory-road, rc-t-1-fortree, rc-t-3-mossdeep (new). Saves rc-u-mossdeep/-sootopolis/-victory-road, rc-t-fortree/-mossdeep.

## Rubric (both branches): PASS
No freeze, no save contradiction, no silent heal (all 6 heals had a nurse, 4 boxes each). Turned beats show before tell: Fortree dolls + WREN on the first frame with 0 boxes; Mossdeep clifftop: grunt wades out (2 SE_PUDDLE) before WREN's one box "It was mine to give."; peg empty from the first frame.

## Pacing chart (intensity 1 quiet - 5 peak; boxes / frames to control)
Fortree 1 (0) → charm keeper/WREN fight 3 → PC 1 → Winona 4 (4t 0f) → badge 2 (6 boxes, 2681f) → Scott call 2 (1) → peg 1 ·
Pyre summit 2 → theft 3 (4 boxes, 2642f) → lantern 1 ·
Mossdeep 1 → PC 1 → Tate&Liza 4 (2t 0f) → badge 2 (6, 2536f) → clifftop 1 / turned: charm grunt fight 3 + "mine to give" 2 → Magma walk-in 3 → Space Center tag 5 (6-7t, 1 faint) → Steven 2 (1) → Steven's house 2 (4, 2037f) + shelf 1 ·
Sootopolis crisis 5 (0 boxes, 894f, 14 sounds) → Steven to cave 3 (3, 3932f) → evening old man 1 → Rayquaza descends 5 (0 boxes, 3548f) → PC 1 → Maxie/Archie leave 2 (1) → Wallace 4 (9t 0f) → badge 2 (6, 2711f) ·
Ever Grande 1 → PC 1 → WALLY 5 (12t 2f; slot-1 spam LOSES 17t 4f) → DAX 3 (4t 1f) → steps aside 1 (0 boxes, 82f) → EDGAR 3 (9t 0f) → exit 1.
Shape: 1-4-2 alternation holds; both legendary set pieces are wordless peaks. Peaks: Space Center, Sootopolis, Wally.

## Ranked tone-patch list (report-only in C434; 1-3 applied C435)
1. **APPLIED C435** (ruled INTENDED, guard playtest) (C435: [c435-tone-patches.md](c435-tone-patches.md)). **WALLY at Victory Road is the difficulty peak of Hours 6-15** (journey party: Wallace 9t 0 faints, Wally 12t 2 faints, slot-1 LOSS). Decide intended (rival climax, v2.4 redesign) vs dial; one dial max (C389 rule).
2. **APPLIED C435 for Tate & Liza only** (text trim; Winona/Wallace not yet) (C435: [c435-tone-patches.md](c435-tone-patches.md)). **Badge ceremonies**: 6 boxes / ~2600 frames ×3, the longest locks in the chain, right after each peak. Trim candidate (show the badge, cut the TM/explanation boxes).
3. **APPLIED C435** (C435: [c435-tone-patches.md](c435-tone-patches.md)). **Mt. Pyre theft**: 4 Archie boxes back to back before the lantern; cut 1-2 so the quiet lantern isn't buried.
4. **Steven to the Cave of Origin**: 3 boxes over 3932 frames between two wordless peaks; trim one.
5. **Steven's house**: 4 boxes before HM08; acceptable, lowest priority.
Kept as-is: PC heal 4 boxes (vanilla, consistent).

## Unwalked (bridged by setFlag/setVar/warp)
Gym puzzles/trainers (warp to the leader), Routes 120-128 travel, Seafloor Cavern, Cave of Origin B1F Wallace talk (multichoice the harness can't answer), Sky Pillar climb (own playtests C428), Victory Road B1F/B2F boulder floors, Ever Grande waterfall, Elite Four. Turned branch: Mt. Pyre, Sootopolis and Victory Road have no 0x35-gated content, so rc-t-2/-4/-5 were not written (no known branch difference). Party Lv60 ×4 (not a difficulty reading except relative ranking).
