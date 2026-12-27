FortreeCity_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, FortreeCity_OnTransition
	map_script MAP_SCRIPT_ON_RESUME, FortreeCity_OnResume
	.byte 0

@ C375 v3.5 "Taken North": once the Route 104 schoolkid has turned (0x35), three
@ LOTAD DOLLs face back down Route 119 and the charm-keeper stands among them
@ (the _TURNED twin). Otherwise the dolls and that twin are hidden (FLAG_TEMP_5)
@ and the plain twin stands alone (FLAG_TEMP_6 hides it when 0x35 is set).
@ Sighted trainer scripts must start with trainerbattle (src/trainer_see.c),
@ hence two keeper objects on 3,7. Once beaten she faces the storms too.
@ C379 v3.6 "The ink has a price" Beat 1: once she is beaten and Badge 6 is held,
@ DOLL_2 (2,7, FLAG_TEMP_7) is gone for good; the peg next to her stays empty.
FortreeCity_OnTransition:
	setflag FLAG_VISITED_FORTREE_CITY
	call_if_defeated TRAINER_FORTREE_CHARM_KEEPER, FortreeCity_EventScript_KeeperFacesStorms
	goto_if_set FLAG_ROUTE104_SKEPTIC_TURNED, FortreeCity_EventScript_StormCharmsOut
	setflag FLAG_TEMP_5
	setflag FLAG_TEMP_7
	end

FortreeCity_EventScript_StormCharmsOut:
	setflag FLAG_TEMP_6
	goto_if_unset FLAG_BADGE06_GET, FortreeCity_EventScript_StormCharmsEnd
	goto_if_not_defeated TRAINER_FORTREE_CHARM_KEEPER, FortreeCity_EventScript_StormCharmsEnd
	setflag FLAG_TEMP_7
FortreeCity_EventScript_StormCharmsEnd:
	end

FortreeCity_EventScript_KeeperFacesStorms:
	setobjectmovementtype LOCALID_FORTREE_CHARM_KEEPER, MOVEMENT_TYPE_FACE_LEFT
	setobjectmovementtype LOCALID_FORTREE_CHARM_KEEPER_TURNED, MOVEMENT_TYPE_FACE_LEFT
	return

FortreeCity_OnResume:
	setstepcallback STEP_CB_FORTREE_BRIDGE
	end

FortreeCity_EventScript_Man::
	lock
	faceplayer
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, FortreeCity_EventScript_ManSkyGuardianDone
	goto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, FortreeCity_EventScript_ManSkyGuardianDone
	goto_if_set FLAG_SKY_GUARDIAN_QUEST_ACTIVE, FortreeCity_EventScript_ManSkyDisturbance
	msgbox FortreeCity_Text_SawGiganticPokemonInSky, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_ManSkyDisturbance::
	msgbox FortreeCity_Text_SkyDisturbance, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_Woman::
	lock
	faceplayer
	special IsRoamerActive
	goto_if_eq VAR_RESULT, TRUE, FortreeCity_EventScript_WomanBeastSighting
	goto_if_set FLAG_KECLEON_FLED_FORTREE, FortreeCity_EventScript_WomanGymAccessible
	msgbox FortreeCity_Text_SomethingBlockingGym, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_WomanBeastSighting::
	msgbox FortreeCity_Text_WomanBeastSighting, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_WomanGymAccessible::
	msgbox FortreeCity_Text_ThisTimeIllBeatWinona, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_Girl::
	msgbox FortreeCity_Text_TreesGrowByDrinkingRainwater, MSGBOX_NPC
	end

FortreeCity_EventScript_OldMan::
	lock
	faceplayer
	goto_if_set FLAG_SECOND_WAVE, FortreeCity_EventScript_OldMan_Post
	msgbox FortreeCity_Text_EveryoneHealthyAndLively, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_OldMan_Post::
	msgbox FortreeCity_Text_OldMan_PostWave, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_Boy::
	msgbox FortreeCity_Text_BugPokemonComeThroughWindow, MSGBOX_NPC
	end

FortreeCity_EventScript_GameboyKid::
	msgbox FortreeCity_Text_PokemonThatEvolveWhenTraded, MSGBOX_NPC
	end

FortreeCity_EventScript_CitySign::
	msgbox FortreeCity_Text_CitySign, MSGBOX_SIGN
	end

FortreeCity_EventScript_GymSign::
	msgbox FortreeCity_Text_GymSign, MSGBOX_SIGN
	end

FortreeCity_EventScript_Kecleon::
	lock
	faceplayer
	checkitem ITEM_DEVON_SCOPE
	goto_if_eq VAR_RESULT, TRUE, FortreeCity_EventScript_AskUseDevonScope
	msgbox FortreeCity_Text_SomethingUnseeable, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_AskUseDevonScope::
	msgbox FortreeCity_Text_UnseeableUseDevonScope, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, FortreeCity_EventScript_UseDevonScope
	release
	end

FortreeCity_EventScript_UseDevonScope::
	msgbox FortreeCity_Text_UsedDevonScopePokemonFled, MSGBOX_DEFAULT
	closemessage
	applymovement VAR_LAST_TALKED, Movement_KecleonAppears
	waitmovement 0
	waitse
	playmoncry SPECIES_KECLEON, CRY_MODE_ENCOUNTER
	delay 40
	waitmoncry
	applymovement VAR_LAST_TALKED, FortreeCity_Movement_KecleonFlee
	waitmovement 0
	removeobject VAR_LAST_TALKED
	setflag FLAG_KECLEON_FLED_FORTREE
	release
	end

FortreeCity_Movement_KecleonFlee:
	walk_right
	step_end

FortreeCity_Text_SawGiganticPokemonInSky:
	.string "I have catalogued bird POKéMON here\n"
	.string "for twenty years. Last week I spotted\l"
	.string "three Dragonite circling MT. PYRE.\p"
	.string "Three! In twenty years, not one.\n"
	.string "Something has shifted in this world.\l"
	.string "I can feel it in the treetops.$"

FortreeCity_Text_SomethingBlockingGym:
	.string "I want to go to the POKéMON GYM,\n"
	.string "but something's blocking the way.\p"
	.string "After all the bother I went through\n"
	.string "training on ROUTE 120…$"

FortreeCity_Text_ThisTimeIllBeatWinona:
	.string "I've got my pride-and-joy POKéMON\n"
	.string "with me. This time, I'll beat WINONA.$"

FortreeCity_Text_TreesGrowByDrinkingRainwater:
	.string "The ground absorbs rainwater, and\n"
	.string "trees grow by drinking that water…\p"
	.string "Our FORTREE CITY exists because\n"
	.string "there's both water and soil.$"

FortreeCity_Text_EveryoneHealthyAndLively:
	.string "Three Skarmory nested on the platform\n"
	.string "above mine two weeks ago.\p"
	.string "Skarmory do not nest this far inland.\n"
	.string "A ranger tracked whole formations\l"
	.string "moving through Hoenn.\p"
	.string "Like they are passing through\n"
	.string "on their way to somewhere bigger.$"

FortreeCity_Text_BugPokemonComeThroughWindow:
	.string "The tree bridges creak more at night.\p"
	.string "Something large has been roosting in\n"
	.string "the upper canopy.\l"
	.string "I have seen wing shadows I do not\l"
	.string "recognize.\p"
	.string "I leave out Oran Berries. Whatever it\n"
	.string "is, it takes them before dawn.$"

FortreeCity_Text_PokemonThatEvolveWhenTraded:
	.string "There are POKéMON that evolve when\n"
	.string "you trade them! That's what I heard.$"

FortreeCity_Text_SomethingUnseeable:
	.string "Something unseeable is in the way.$"

FortreeCity_Text_UnseeableUseDevonScope:
	.string "Something unseeable is in the way.\p"
	.string "Want to use the DEVON SCOPE?$"

FortreeCity_Text_UsedDevonScopePokemonFled:
	.string "{PLAYER} used the DEVON SCOPE.\p"
	.string "An invisible POKéMON became completely\n"
	.string "visible!\p"
	.string "The startled POKéMON fled!$"

FortreeCity_Text_CitySign:
	.string "FORTREE CITY\n"
	.string "“The treetop city that frolics with\l"
	.string "nature.”$"


FortreeCity_Text_GymSign:
	.string "FORTREE CITY POKéMON GYM\n"
	.string "LEADER: WINONA\p"
	.string "“The bird user taking flight into\n"
	.string "the world.”$"

FortreeCity_Text_OldMan_PostWave:
	.string "Forty years I have lived in\n"
	.string "these trees.\p"
	.string "The first migration was a\n"
	.string "curiosity. Strange creatures\l"
	.string "wandering through.\p"
	.string "This is different. This is\n"
	.string "an invasion. The forest\l"
	.string "cannot hold them all.\p"
	.string "The SKARMORY are fighting\n"
	.string "with newcomers for roosting\l"
	.string "space. I hear them clashing\l"
	.string "all night.$"

@ C320: postgame callback to Winona's Honchkrow, now Sidney's (C314 Fortree -> League bird thread)
FortreeCity_EventScript_MigrationBirdKeeper::
	lock
	faceplayer
	goto_if_set FLAG_SYS_GAME_CLEAR, FortreeCity_EventScript_MigrationBirdKeeperHonchkrow
	msgbox FortreeCity_Text_MigrationBirdKeeper, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_MigrationBirdKeeperHonchkrow::
	msgbox FortreeCity_Text_MigrationBirdKeeperHonchkrow, MSGBOX_DEFAULT
	release
	end

FortreeCity_Text_MigrationBirdKeeper:
	.string "Twenty years I've kept birds in\n"
	.string "this canopy. Never seen anything\l"
	.string "like what's happening now.\p"
	.string "TAILLOW and SWELLOW are losing\n"
	.string "their nesting sites to foreign\l"
	.string "species moving in from outside.\p"
	.string "Even WINONA's rethinking her\n"
	.string "gym strategy. The skies over\l"
	.string "HOENN aren't what they used to be.$"

FortreeCity_Text_MigrationBirdKeeperHonchkrow:
	.string "Last night I heard wings over\n"
	.string "the treehouses before I saw it.\p"
	.string "A HONCHKROW. Wore its crest like\n"
	.string "it owned the place.\p"
	.string "Not hunting. Just circling.\n"
	.string "Like it was visiting home.$"

FortreeCity_Text_WomanBeastSighting:
	.string "My POKeMON have been restless\n"
	.string "for days now. Pacing, whimpering,\l"
	.string "staring off toward the routes.\p"
	.string "The wild POKeMON feel it too.\n"
	.string "The SWABLU will not even land in\l"
	.string "the trees anymore.\p"
	.string "Something powerful is moving\n"
	.string "through Hoenn. I can feel it\l"
	.string "in my bones.$"

@ =============================================
@ v7.0 Sky Guardian -- Atmospheric flavor
@ =============================================

FortreeCity_Text_SkyDisturbance:
	.string "The winds have changed.\p"
	.string "My POKeMON will not stop looking\n"
	.string "at the sky.\p"
	.string "Something is happening up there.\n"
	.string "I can feel it.$"

@ =============================================
@ v7.0 Sky Guardian Act 3 -- Fortree reaction
@ =============================================

FortreeCity_EventScript_ManSkyGuardianDone::
	lock
	faceplayer
	msgbox FortreeCity_Text_ManSkyGuardianDone, MSGBOX_DEFAULT
	release
	end

FortreeCity_Text_ManSkyGuardianDone:
	.string "Have you noticed? The winds have\n"
	.string "changed since you climbed the\l"
	.string "tower.\p"
	.string "They blow gently now. Steady and\n"
	.string "warm. The birds are singing again.\p"
	.string "Whatever you did up there on\n"
	.string "SKY PILLAR... HOENN thanks you.$"

@ =============================================
@ Echo Dialogue — Changed Trainer (C232)
@ =============================================

FortreeCity_EventScript_ChangedTrainer::
	msgbox FortreeCity_Text_ChangedTrainer, MSGBOX_NPC
	end

FortreeCity_Text_ChangedTrainer:
	.string "Hm? Your outfit…\n"
	.string "It's not the usual trainer look.\p"
	.string "There's something about you that\n"
	.string "reminds me of the sea. Or the sky.\p"
	.string "Maybe HOENN changes everyone who\n"
	.string "walks through it. Not just POKéMON.$"

@ =============================================
@ Migration Acknowledgment — Ninetales_Hoenn (C267)
@ =============================================

FortreeCity_EventScript_NinetalesElder::
	msgbox FortreeCity_Text_NinetalesElder, MSGBOX_NPC
	end

FortreeCity_Text_NinetalesElder:
	.string "My grandmother's NINETALES had\n"
	.string "golden fur. Nine tails like\l"
	.string "candle flames.\p"
	.string "This one remembers water.\n"
	.string "Its tails move like currents,\l"
	.string "not fire.\p"
	.string "HOENN is rewriting what we\n"
	.string "thought we knew.$"

@ =============================================
@ v3.5 Taken North Beats 1-2: storm charms + the charm-keeper (C375)
@ C378: the _TURNED twin's defeat text carries the unease line;
@ re-talk gives the shared pride line.
@ =============================================

FortreeCity_EventScript_CharmKeeper::
	trainerbattle_single TRAINER_FORTREE_CHARM_KEEPER, FortreeCity_Text_CharmKeeperIntro, FortreeCity_Text_CharmKeeperDefeat
	msgbox FortreeCity_Text_CharmKeeperPost, MSGBOX_AUTOCLOSE
	end

FortreeCity_EventScript_CharmKeeperTurned::
	trainerbattle_single TRAINER_FORTREE_CHARM_KEEPER, FortreeCity_Text_CharmKeeperIntroTurned, FortreeCity_Text_CharmKeeperDefeatTurned
	goto_if_set FLAG_BADGE06_GET, FortreeCity_EventScript_CharmKeeperEmptyPeg
	msgbox FortreeCity_Text_CharmKeeperDefeat, MSGBOX_AUTOCLOSE
	end

FortreeCity_EventScript_CharmKeeperEmptyPeg:
	goto_if_set FLAG_MOSSDEEP_WREN_GAVE_CHARM, FortreeCity_EventScript_CharmKeeperPegStaysEmpty
	msgbox FortreeCity_Text_CharmKeeperEmptyPeg, MSGBOX_AUTOCLOSE
	end

@ C404 v3.14: after Mossdeep, the doll is not coming back.
FortreeCity_EventScript_CharmKeeperPegStaysEmpty:
	msgbox FortreeCity_Text_CharmKeeperPegStaysEmpty, MSGBOX_AUTOCLOSE
	end

FortreeCity_EventScript_LotadDoll::
	msgbox FortreeCity_Text_LotadDoll, MSGBOX_SIGN
	end

FortreeCity_Text_CharmKeeperIntroTurned:
	.string "You walked right past the\n"
	.string "charms! The storms will come!$"

FortreeCity_Text_CharmKeeperIntro:
	.string "Stop! Nobody climbs to FORTREE\n"
	.string "without a battle in the wind!$"

FortreeCity_Text_CharmKeeperDefeat:
	.string "Charms still face the storm.\n"
	.string "That counts for something.$"

FortreeCity_Text_CharmKeeperDefeatTurned:
	.string "LOTAD don't mind lightning.\n"
	.string "So they keep it off. Right?$"

FortreeCity_Text_CharmKeeperEmptyPeg:
	.string "One of them went into the storm.\n"
	.string "I'll set it out again tomorrow.$"

FortreeCity_Text_CharmKeeperPegStaysEmpty:
	.string "That peg stays empty now.$"

FortreeCity_Text_CharmKeeperPost:
	.string "The wind's calm today.\n"
	.string "Lucky you.$"

FortreeCity_Text_LotadDoll:
	.string "It's a LOTAD DOLL, set out\n"
	.string "facing the storms.$"
