# C427 — Saga walk step 3: the Sky Guardian (PARTIAL C427)

## Shipped (build OK, suite 280/281; the 1 failure is the throwaway zz-probe-route131)
- **SkyPillar_Top/scripts.inc**: Rayquaza wakes in silence: `fadeoutbgm 1`, delay 90, cry, delay 30, Lv70 battle. Storm, ShakeCamera, StormBuilds/SkyClearance/RayquazaCaught/RayquazaFled boxes deleted (outcome flags unchanged; catch still re-arms VAR_TEMP_1 for CosmicArrival). Guarded by **check_intent I9** (no msgbox/message/setweather/doweather/playse/ShakeCamera/LegendMacro_ScreenShake/SE_M_DETECT in Rayquaza + EnhancedDefeated/EnhancedRan; cry must stay; 3 selftest plants).
- **BirchLab/scripts.inc**: SkyGuardianAlert = one short page set ("The instruments again." … "Go and hear them first. I'd only get it wrong."); PrimalResolved = "The sky readings haven't settled. The PACIFIDLOG elders will know where to look."; SkyGuardianComplete = one box "…Even the sky,\nthen." (also for a player who settled Rayquaza before Birch raised the sky). REGI ruins removed everywhere: PrimalStirring3/Reminder say two sites; AllSignsDirective ends on Ho-Oh and the ALL_SIGNS talk now also shows PrimalInvestigateCaves (names TERRA/SEAFLOOR); PrimalNextPhase deleted, its two callers goto PrimalInvestigateCaves.
- **PacifidlogTown/scripts.inc**: TideElder plays DraconidLegend first when SKY_GUARDIAN_QUEST_ACTIVE and not SPOKE/CAUGHT/DEFEATED (it was shadowed by her v1.8 Elder-quest states), then dispatches as before (TideElderDispatch). Wallace removed from the legend and reminder ("east of here … door open since the day the sky came down").
- **Route119_WeatherInstitute_2F/scripts.inc**: ScientistSkyAnomaly + ScientistSkyGuardianDone deleted (unreachable below the Hartley checks, C426 audit).
- 12 playtests: sky-guardian-birch-alert-short / -even-the-sky-caught / -even-the-sky-defeated, sky-guardian-pacifidlog-to-pillar, sky-pillar-rayquaza-silent-catch / -defeat / -flee, route131-shimmer-surf-releases, weather-institute-no-sky-branch(-after-rayquaza), pacifidlog-elder-legend-after-elder-quest, primal-saga-allsigns-names-caves; 3 edited (tide-elder-draconid, birch-after-groudon, birch-debrief-quiet).

## NOT done (carry to C428)
- **Mach Bike climb unproven**: sky-guardian-pacifidlog-to-pillar stops on SKY PILLAR 1F; Rayquaza playtests start at Top 14,7. 2F/4F cracked floors (CrackedFloorPerStepCallback, field_tasks.c ~800) need a held-direction ride; `walk` taps per tile, so at Mach speed the harness likely falls. Needs a harness `ride`/hold step.
- **scene_releases.json** not edited: Route131 30,8 row still `"pending":"C427"` though route131-shimmer-surf-releases covers it; SkyPillar_Top 14,9 CosmicArrival still pending.
- **zz-probe-route131.json** (throwaway, fails "walk down: blocked at 36,8"): delete. Probe is wrong, not the game.
- No intent-invariant prose row for I9 in strategy-notes (added C427 reflection).

## Facts found
- Route 131 map.json layout is open sea at 36,6-9; the Sky Pillar sandbar exists only in **LAYOUT_ROUTE131_SKY_PILLAR**, set by Route131_OnTransition. Static reach on map.json alone says "unreachable": apply OnTransition layout swaps before trusting map_reach.
- Route 131 entrance: warp 36,6 → MAP_SKY_PILLAR_ENTRANCE; Entrance 6,16 → 14,4 then Outside door 14,5 → 1F.
- Pacifidlog 18,13 surf east works with talk answers (C426 recipe); all Route 131 trainers must be beaten + repel for a clean walk.
