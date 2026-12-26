# C450 retrospective: what would a player tell a friend?

**Rules.**
- Each sentence is what a player would tell a friend. It starts from "I" and needs no system name.
- Banned words: beat, ink, arc, believer, regional form, Field Notes.
- Each one is marked **did** (the player acted) or **watched**.
- **These sentences are our predictions, not player reports.** No player has been asked.

## One sentence per block of hours

| Block | Sentence | Did / watched | Verdict |
|---|---|---|---|
| 0-3 | "The Professor's notes were wrong, so I caught the thing and it got corrected in red." | did | Strong, full |
| 3-6 | "I chased a Skitty all the way down the road and it kept looking back at me." | did | Strong, full. Runner-up: "I beat a whole family and heard them gossip about it through the door." |
| 6-10, before Fortree | Predicted since C452: "I caught my dad watching for me, and he pretended to read his own sign." | watched | Filled C452, quiet and missable (players who leave Petalburg west). Before: **THE GAP**, Lavaridge → Petalburg → Route 118. Beating your father has a good battle and good lines, but no moment that is ours |
| 6-10, from Fortree | "I poked a sleeping Poochyena twice and it left for good." | did | Strong. Runner-up: "It was raining indoors and I had to fight in it." |
| 10-15 | "I beat Maxie, the volcano shook, and everyone ran past me except the one guy who's always late." | did, then watched | Strong, full |
| 15+ | "I got to the Champion and he had all three of the changed starters." | did | Strong, full |
| Postgame | "I walked into a blacked-out power plant, the item balls exploded, and somebody laughed." | did | Strong, closed. Runner-up: "My mom asked me to help fold a sheet." |
| Postgame sea quests | before the trims: "A text box told me about a Lapras." | watched | Cut C449 (Route 132), C450 (Route 131), C451 (Route 126). Predicted now: "I followed a cry into the fog and a Lapras came up." (did) |

**What follows from it.** The gap goes to C452 (Norman checks the sign); the weak row to C451 (Route 126, BUILT). Both are specified in [c450-specs.md](c450-specs.md).

## Notes

- **First DIVE (after Mossdeep):** "I went underwater for the first time" already works without us, and Hours 13-15 are full. Propose nothing.
- **Winona:** in the C449 sweep a well-matched party that never switched won 46 of 50 ([c449-winona-sweep.md](c449-winona-sweep.md)). Her sun is spectacle, not a puzzle. Don't call it a puzzle in current memory text, and don't retune her.

## Scenes that talk most

`make report_scene_boxes`, C450, after the Route 131 cut. It covers the scenes in `scripts/data/scene_releases.json` (scenes that start on their own), not NPCs the player chooses to talk to. Each row is the wordiest path, so it is an upper bound.

| Pages | Boxes | A-presses | Scene | What it is |
|---|---|---|---|---|
| 13 | 6 | 17 | Meteor Falls 1F, colony researcher | Narration to trim: the BAGON cries come first, then he explains them |
| 12 | 4 | 15 | Sky Pillar top, Deoxys arrives | Narration to trim: nobody is speaking |
| 11 | 4 | 14 | Route 119, HARTLEY in the storm | Cut in C453 to 2 pages, 2 boxes, 2 presses: the thunder interrupts him |
| 11 | 5 | 12 | Mt. Pyre summit, the keeper's warning | Narration to trim: she tells the player there are ghosts, then one appears |
| 7 | 1 | 12 | Route 118, BIRCH calls | Vanilla-style ceremony: a phone call |
| 6 | 3 | 14 | Route 126, the fog and LAPRAS | Narration: cut in C451 |
| 6 | 3 | 8 | Route 128, the pod passes | Narration to trim: it describes shapes the screen doesn't show |
| 5 | 2 | 6 | Route 131, Resonance vision | Narration to trim. Not the C450 scene: same tile, later quest |
| 4 | 2 | 6 | Terra Cave, GROUDON wakes | Vanilla-style ceremony: a legendary's entrance and its catch text |
| 4 | 4 | 4 | First Ink (Route 102, 113, Woods, Granite B2F) | Ours, a ceremony the player earned; keep. One page is built at run time, so it counts as 1 |

Tied at 4 pages with First Ink: the migration sightings on Routes 102, 104, 116 and in Petalburg Woods.
Route 131's own scene went from 3 boxes / 10 pages / 19 presses to 1 / 1 / 1. Route 132 is 1 / 1 / 1.

"Narration to trim" is a design read of the text, not a schedule. Hours 0-15 are full, so these would be cuts only.

## Index row
C450 | memory only; the ROM side is in [c431-dive-spots.md](c431-dive-spots.md) (C450 section)
