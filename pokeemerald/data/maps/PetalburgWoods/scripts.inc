PetalburgWoods_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, PetalburgWoods_OnTransition
	map_script MAP_SCRIPT_ON_RESUME, PetalburgWoods_OnResume
	map_script MAP_SCRIPT_ON_FRAME_TABLE, PetalburgWoods_OnFrame
	.byte 0

@ C361 v3.3 First Ink / C396 pen sound: page 2 ink cue on return to the field with SHROOMISH_HOENN caught
PetalburgWoods_OnResume:
	setvar VAR_0x8004, 2
	specialvar VAR_TEMP_7, GetFieldNotesInkCue
	end

PetalburgWoods_OnFrame:
	map_script_2 VAR_TEMP_7, 1, PetalburgWoods_EventScript_FirstInk
	map_script_2 VAR_TEMP_7, 2, PetalburgWoods_EventScript_PenScratch
	.2byte 0

PetalburgWoods_EventScript_FirstInk::
	setvar VAR_0x8004, 2
	goto FieldNotes_EventScript_FirstInk

PetalburgWoods_EventScript_PenScratch::
	setvar VAR_0x8004, 2
	goto FieldNotes_EventScript_PenScratch

PetalburgWoods_OnTransition::
	setflag FLAG_HIDE_MIGRATION_PIKACHU_WOODS
	@ C328/C363 Red Ink page 2: she waits in the warm south clearing (faces the entrance light)
	@ until the player shows her SHROOMISH_HOENN in person (ForagerCorrected walks her out, C363).
	@ After that she stands in the cold patch by the frost bug catcher, facing the dark.
	call_if_set FLAG_PETALBURG_WOODS_FORAGER_MOVED, PetalburgWoods_EventScript_ForagerInColdPatch
	end

PetalburgWoods_EventScript_ForagerInColdPatch::
	setobjectxyperm LOCALID_PETALBURG_WOODS_FORAGER, 11, 24
	setobjectmovementtype LOCALID_PETALBURG_WOODS_FORAGER, MOVEMENT_TYPE_FACE_UP
	return

PetalburgWoods_EventScript_DevonResearcherLeft::
	lockall
	call PetalburgWoods_EventScript_DevonResearcherIntro
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherApproachPlayerLeft
	waitmovement 0
	msgbox PetalburgWoods_Text_HaveYouSeenShroomish, MSGBOX_DEFAULT
	closemessage
	playbgm MUS_ENCOUNTER_AQUA, FALSE
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaEntrance
	waitmovement 0
	msgbox PetalburgWoods_Text_IWasGoingToAmbushYou, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaApproachResearcherLeft
	waitmovement 0
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, Common_Movement_WalkInPlaceFasterUp
	waitmovement 0
	msgbox PetalburgWoods_Text_HandOverThosePapers, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherFleeToPlayerLeft
	waitmovement 0
	msgbox PetalburgWoods_Text_YouHaveToHelpMe, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaApproachPlayer
	waitmovement 0
	msgbox PetalburgWoods_Text_NoOneCrossesTeamAqua, MSGBOX_DEFAULT
	trainerbattle_no_intro TRAINER_GRUNT_PETALBURG_WOODS, PetalburgWoods_Text_YoureKiddingMe
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaBackOff
	waitmovement 0
	call PetalburgWoods_EventScript_DevonResearcherPostBattle
	applymovement LOCALID_PLAYER, PetalburgWoods_Movement_WatchResearcherLeave
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherExitLeft
	waitmovement 0
	goto PetalburgWoods_EventScript_RemoveDevonResearcher
	end

PetalburgWoods_EventScript_DevonResearcherRight::
	lockall
	call PetalburgWoods_EventScript_DevonResearcherIntro
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherApproachPlayerRight
	waitmovement 0
	applymovement LOCALID_PLAYER, Common_Movement_WalkInPlaceFasterLeft
	waitmovement 0
	msgbox PetalburgWoods_Text_HaveYouSeenShroomish, MSGBOX_DEFAULT
	closemessage
	playbgm MUS_ENCOUNTER_AQUA, FALSE
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaEntrance
	waitmovement 0
	msgbox PetalburgWoods_Text_IWasGoingToAmbushYou, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaApproachResearcherRight
	waitmovement 0
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, Common_Movement_WalkInPlaceFasterUp
	waitmovement 0
	msgbox PetalburgWoods_Text_HandOverThosePapers, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherFleeToPlayerRight
	waitmovement 0
	msgbox PetalburgWoods_Text_YouHaveToHelpMe, MSGBOX_DEFAULT
	applymovement LOCALID_PLAYER, Common_Movement_WalkInPlaceFasterUp
	waitmovement 0
	msgbox PetalburgWoods_Text_NoOneCrossesTeamAqua, MSGBOX_DEFAULT
	trainerbattle_no_intro TRAINER_GRUNT_PETALBURG_WOODS, PetalburgWoods_Text_YoureKiddingMe
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaBackOff
	waitmovement 0
	call PetalburgWoods_EventScript_DevonResearcherPostBattle
	applymovement LOCALID_PLAYER, PetalburgWoods_Movement_WatchResearcherLeave
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherExitRight
	waitmovement 0
	goto PetalburgWoods_EventScript_RemoveDevonResearcher
	end

PetalburgWoods_EventScript_DevonResearcherIntro::
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherLookAround
	waitmovement 0
	msgbox PetalburgWoods_Text_NotAOneToBeFound, MSGBOX_DEFAULT
	closemessage
	return

PetalburgWoods_EventScript_DevonResearcherPostBattle::
	msgbox PetalburgWoods_Text_YouveGotSomeNerve, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_PETALBURG_WOODS_GRUNT, PetalburgWoods_Movement_AquaRunAway
	waitmovement 0
	removeobject LOCALID_PETALBURG_WOODS_GRUNT
	applymovement LOCALID_PLAYER, Common_Movement_WalkInPlaceFasterDown
	waitmovement 0
	msgbox PetalburgWoods_Text_ThatWasAwfullyClose, MSGBOX_DEFAULT
	giveitem ITEM_GREAT_BALL
	goto_if_eq VAR_RESULT, FALSE, PetalburgWoods_EventScript_BagFull
	goto PetalburgWoods_EventScript_DevonResearcherFinish
	end

PetalburgWoods_EventScript_BagFull::
	msgbox PetalburgWoods_Text_YoureLoadedWithItems, MSGBOX_DEFAULT
	goto PetalburgWoods_EventScript_DevonResearcherFinish
	end

PetalburgWoods_EventScript_DevonResearcherFinish::
	msgbox PetalburgWoods_Text_TeamAquaAfterSomethingInRustboro, MSGBOX_DEFAULT
	applymovement LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE, PetalburgWoods_Movement_DevonResearcherStartExit
	waitmovement 0
	msgbox PetalburgWoods_Text_ICantBeWastingTime, MSGBOX_DEFAULT
	closemessage
	return

PetalburgWoods_EventScript_RemoveDevonResearcher::
	removeobject LOCALID_PETALBURG_WOODS_DEVON_EMPLOYEE
	setvar VAR_PETALBURG_WOODS_STATE, 1
	releaseall
	end

PetalburgWoods_Movement_DevonResearcherLookAround:
	face_up
	delay_16
	delay_4
	face_right
	delay_16
	delay_8
	face_left
	delay_16
	delay_8
	face_down
	delay_16
	face_right
	delay_16
	delay_8
	face_up
	delay_16
	step_end

PetalburgWoods_Movement_DevonResearcherExitLeft:
	walk_fast_right
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	step_end

PetalburgWoods_Movement_DevonResearcherApproachPlayerLeft:
	delay_16
	face_player
	walk_down
	walk_down
	step_end

PetalburgWoods_Movement_DevonResearcherApproachPlayerRight:
	delay_16
	face_player
	walk_down
	walk_down
	walk_down
	walk_in_place_faster_right
	step_end

PetalburgWoods_Movement_DevonResearcherExitRight:
	walk_fast_left
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	step_end

PetalburgWoods_Movement_WatchResearcherLeave:
	delay_16
	delay_16
	walk_in_place_faster_up
	step_end

PetalburgWoods_Movement_DevonResearcherFleeToPlayerLeft:
	walk_fast_right
	walk_fast_down
	walk_fast_down
	walk_fast_left
	walk_in_place_faster_up
	step_end

PetalburgWoods_Movement_DevonResearcherFleeToPlayerRight:
	walk_fast_down
	walk_fast_right
	walk_in_place_faster_up
	step_end

PetalburgWoods_Movement_DevonResearcherStartExit:
	walk_in_place_faster_down
	delay_16
	delay_16
	delay_16
	delay_16
	delay_16
	face_up
	step_end

PetalburgWoods_Movement_AquaApproachResearcherLeft:
	walk_fast_down
	walk_fast_down
	step_end

PetalburgWoods_Movement_AquaBackOff:
	lock_facing_direction
	walk_up
	unlock_facing_direction
	step_end

PetalburgWoods_Movement_AquaRunAway:
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	walk_fast_up
	delay_16
	delay_16
	step_end

PetalburgWoods_Movement_AquaApproachResearcherRight:
	walk_fast_down
	walk_fast_down
	walk_fast_down
	step_end

PetalburgWoods_Movement_AquaEntrance:
	walk_down
	walk_down
	delay_16
	delay_16
	step_end

PetalburgWoods_Movement_AquaApproachPlayer:
	walk_down
	step_end

PetalburgWoods_EventScript_Boy1::
	msgbox PetalburgWoods_Text_StayOutOfTallGrass, MSGBOX_NPC
	end

PetalburgWoods_EventScript_Boy2::
	msgbox PetalburgWoods_Text_HiddenItemsExplanation, MSGBOX_NPC
	end

PetalburgWoods_EventScript_Girl::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_MIRACLE_SEED, PetalburgWoods_EventScript_ExplainMiracleSeed
	msgbox PetalburgWoods_Text_TryUsingThisItem, MSGBOX_DEFAULT
	giveitem ITEM_MIRACLE_SEED
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull
	setflag FLAG_RECEIVED_MIRACLE_SEED
	release
	end

PetalburgWoods_EventScript_ExplainMiracleSeed::
	msgbox PetalburgWoods_Text_MiracleSeedExplanation, MSGBOX_DEFAULT
	release
	end

PetalburgWoods_EventScript_Sign1::
	msgbox PetalburgWoods_Text_TrainerTipsExperience, MSGBOX_SIGN
	end

PetalburgWoods_EventScript_Sign2::
	msgbox PetalburgWoods_Text_TrainerTipsPP, MSGBOX_SIGN
	end

PetalburgWoods_EventScript_Lyle::
	trainerbattle_single TRAINER_LYLE, PetalburgWoods_Text_GoBugPokemonTeam, PetalburgWoods_Text_ICouldntWin
	msgbox PetalburgWoods_Text_ImOutOfPokeBalls, MSGBOX_AUTOCLOSE
	end

PetalburgWoods_EventScript_James::
	trainerbattle_single TRAINER_JAMES_1, PetalburgWoods_Text_InstantlyPopularWithBugPokemon, PetalburgWoods_Text_CantBePopularIfILose, PetalburgWoods_EventScript_TryRegisterJames
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, PetalburgWoods_EventScript_JamesRematch
	setvar VAR_0x8004, TRAINER_JAMES_1
	specialvar VAR_RESULT, IsTrainerRegistered
	goto_if_eq VAR_RESULT, FALSE, PetalburgWoods_EventScript_TryRegisterJames2
	msgbox PetalburgWoods_Text_PeopleRespectYou, MSGBOX_DEFAULT
	release
	end

PetalburgWoods_EventScript_TryRegisterJames::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	goto_if_set FLAG_HAS_MATCH_CALL, PetalburgWoods_EventScript_RegisterJames
	release
	end

PetalburgWoods_EventScript_RegisterJames::
	msgbox PetalburgWoods_Text_IWantRematch1, MSGBOX_DEFAULT
	register_matchcall TRAINER_JAMES_1
	release
	end

PetalburgWoods_EventScript_TryRegisterJames2::
	goto_if_set FLAG_HAS_MATCH_CALL, PetalburgWoods_EventScript_RegisterJames2
	msgbox PetalburgWoods_Text_PeopleRespectYou, MSGBOX_DEFAULT
	release
	end

PetalburgWoods_EventScript_RegisterJames2::
	msgbox PetalburgWoods_Text_IWantRematch2, MSGBOX_DEFAULT
	register_matchcall TRAINER_JAMES_1
	release
	end

PetalburgWoods_EventScript_JamesRematch::
	trainerbattle_rematch TRAINER_JAMES_1, PetalburgWoods_Text_MyPokemonHaveGrown, PetalburgWoods_Text_CantBePopularIfLose
	msgbox PetalburgWoods_Text_IveBeenTrainingHard, MSGBOX_AUTOCLOSE
	end

PetalburgWoods_Text_NotAOneToBeFound:
	.string "Hmmm…\n"
	.string "Not a one to be found…$"

PetalburgWoods_Text_HaveYouSeenShroomish:
	.string "Hello, have you seen any POKéMON\n"
	.string "called SHROOMISH around here?\p"
	.string "I really love that POKéMON.$"

PetalburgWoods_Text_IWasGoingToAmbushYou:
	.string "I was going to ambush you, but you\n"
	.string "had to dawdle in PETALBURG WOODS\l"
	.string "forever, didn't you?\p"
	.string "I got sick of waiting, so here I am!$"

PetalburgWoods_Text_HandOverThosePapers:
	.string "You! DEVON RESEARCHER!\p"
	.string "Hand over those papers!$"

PetalburgWoods_Text_YouHaveToHelpMe:
	.string "Aiyeeeh!\p"
	.string "You're a POKéMON TRAINER, aren't you?\n"
	.string "You've got to help me, please!$"

PetalburgWoods_Text_NoOneCrossesTeamAqua:
	.string "Hunh? What do you think you're doing?\n"
	.string "What, you're going to protect him?\p"
	.string "No one who crosses TEAM AQUA\n"
	.string "gets any mercy, not even a kid!\p"
	.string "Come on and battle me!$"

PetalburgWoods_Text_YoureKiddingMe:
	.string "You're kidding me! You're tough!$"

PetalburgWoods_Text_YouveGotSomeNerve:
	.string "Grrr… You've got some nerve\n"
	.string "meddling with TEAM AQUA!\l"
	.string "Come on and battle me again!\p"
	.string "I wish I could say that, but I'm out of\n"
	.string "POKéMON…\p"
	.string "And, hey, we of TEAM AQUA are also\n"
	.string "after something in RUSTBORO.\p"
	.string "I'll let you go today!$"

PetalburgWoods_Text_ThatWasAwfullyClose:
	.string "Whew…\n"
	.string "That was awfully close!\p"
	.string "Thanks to you, he didn't rob me of\n"
	.string "these important papers.\p"
	.string "I know, I'll give you a GREAT BALL as\n"
	.string "my thanks!$"

PetalburgWoods_Text_TeamAquaAfterSomethingInRustboro:
	.string "Didn't that TEAM AQUA thug say\n"
	.string "they were after something in\l"
	.string "RUSTBORO, too?$"

PetalburgWoods_Text_ICantBeWastingTime:
	.string "Uh-oh! It's a crisis!\n"
	.string "I can't be wasting time!$"

PetalburgWoods_Text_YoureLoadedWithItems:
	.string "You're loaded with items.\n"
	.string "I can't give you this GREAT BALL.$"

PetalburgWoods_Text_GoBugPokemonTeam:
	.string "I caught a whole bunch of POKéMON!\p"
	.string "Go, go, go!\n"
	.string "My BUG POKéMON team!$"

PetalburgWoods_Text_ICouldntWin:
	.string "I have all these POKéMON,\n"
	.string "but I couldn't win…$"

PetalburgWoods_Text_ImOutOfPokeBalls:
	.string "I caught a bunch of POKéMON.\n"
	.string "Now I'm out of POKé BALLS.$"

PetalburgWoods_Text_InstantlyPopularWithBugPokemon:
	.string "I found a SHROOMISH that is\n"
	.string "ice-cold to the touch!\p"
	.string "Wanna see? Let's battle!$"

PetalburgWoods_Text_CantBePopularIfILose:
	.string "Even the frost spores\n"
	.string "couldn't slow you down...$"

PetalburgWoods_Text_PeopleRespectYou:
	.string "That SHROOMISH gives me chills\n"
	.string "when I hold it. It's purple and\l"
	.string "cold, not green like the rest.$"

PetalburgWoods_Text_IWantRematch1:
	.string "I want a rematch when my BUG\n"
	.string "POKéMON grow up!\p"
	.string "I'm registering you in my POKéNAV!$"

PetalburgWoods_Text_IWantRematch2:
	.string "I want a rematch when my BUG \n"
	.string "POKéMON grow up!\p"
	.string "I'm registering you in my POKéNAV!$"

PetalburgWoods_Text_MyPokemonHaveGrown:
	.string "My BUG POKéMON have grown.\n"
	.string "I'll be popular again.$"

PetalburgWoods_Text_CantBePopularIfLose:
	.string "I can't be popular if I lose.$"

PetalburgWoods_Text_IveBeenTrainingHard:
	.string "You get to be popular if you have\n"
	.string "strong POKéMON, right?\l"
	.string "So, I've been training hard.$"

PetalburgWoods_Text_StayOutOfTallGrass:
	.string "I've walked these woods for years\n"
	.string "and I know every Pokemon here.\p"
	.string "But lately I keep finding species\n"
	.string "with no business in this forest.\p"
	.string "A Larvitar was asleep right under\n"
	.string "that fern. A Larvitar! In a\l"
	.string "rainforest! The world has gone\n"
	.string "strange on us.$"

PetalburgWoods_Text_HiddenItemsExplanation:
	.string "Sometimes, there are things on the\n"
	.string "ground even if you can't see them.\p"
	.string "That's why I always check where I'm\n"
	.string "walking.$"

PetalburgWoods_Text_TryUsingThisItem:
	.string "Oh, neat!\n"
	.string "That's the BADGE from RUSTBORO GYM!\p"
	.string "You must be a TRAINER.\n"
	.string "You should try using this item.$"

PetalburgWoods_Text_MiracleSeedExplanation:
	.string "It's a MIRACLE SEED.\n"
	.string "If a POKéMON holds that item, its\l"
	.string "GRASS-type moves become stronger.\p"
	.string "Besides MIRACLE SEED, I think there are\n"
	.string "other convenient items for POKéMON\l"
	.string "to hold.$"

PetalburgWoods_Text_TrainerTipsExperience:
	.string "TRAINER TIPS\p"
	.string "Any POKéMON that appears even once\n"
	.string "in a battle is awarded EXP Points.\p"
	.string "To raise a weak POKéMON, put it at the\n"
	.string "left of the team list.\p"
	.string "As soon as a battle starts, switch it\n"
	.string "out. It will earn EXP Points without\l"
	.string "being exposed to any harm.$"

PetalburgWoods_Text_TrainerTipsPP:
	.string "TRAINER TIPS\p"
	.string "In addition to Hit Points (HP), POKéMON\n"
	.string "have Power Points (PP) that are used to\l"
	.string "make moves during battle.\p"
	.string "If a POKéMON runs out of PP, it must be\n"
	.string "taken to a POKéMON CENTER.$"

@ =============================================
@ Migration Sighting Event - "The First Sighting"
@ A Pikachu dashes across the path, startling the player
@ =============================================

@ C422: gated on VAR_TEMP_2 == 0 (was VAR_PETALBURG_WOODS_STATE 0, which no path advanced: the tile re-fired every step)
PetalburgWoods_EventScript_MigrationSighting::
	goto_if_ne VAR_PETALBURG_WOODS_STATE, 0, PetalburgWoods_EventScript_MigrationSighting_End
	goto_if_set FLAG_MIGRATION_PETALBURG_WOODS, PetalburgWoods_EventScript_MigrationSighting_End
	goto_if_unset FLAG_ADVENTURE_STARTED, PetalburgWoods_EventScript_MigrationSighting_End
	lockall
	@ Brief pause - something rustles
	delay 15
	applymovement OBJ_EVENT_ID_PLAYER, Common_Movement_ExclamationMark
	waitmovement 0
	delay 10
	@ Play an unfamiliar cry
	playmoncry SPECIES_PIKACHU, CRY_MODE_ENCOUNTER
	delay 30
	waitmoncry
	@ Reveal the Pikachu sprite and dash it across the screen
	clearflag FLAG_HIDE_MIGRATION_PIKACHU_WOODS
	addobject LOCALID_PETALBURG_WOODS_MIGRATION_MON
	applymovement LOCALID_PETALBURG_WOODS_MIGRATION_MON, PetalburgWoods_Movement_MigrationDash
	waitmovement 0
	@ Hide the sprite
	removeobject LOCALID_PETALBURG_WOODS_MIGRATION_MON
	setflag FLAG_HIDE_MIGRATION_PIKACHU_WOODS
	@ Player reacts
	delay 10
	msgbox PetalburgWoods_Text_MigrationSighting1, MSGBOX_DEFAULT
	msgbox PetalburgWoods_Text_MigrationSighting2, MSGBOX_DEFAULT
	@ Mark event complete
	setflag FLAG_MIGRATION_PETALBURG_WOODS
	releaseall
PetalburgWoods_EventScript_MigrationSighting_End::
	setvar VAR_TEMP_2, 1
	end

PetalburgWoods_Movement_MigrationDash:
	walk_fast_right
	walk_fast_right
	walk_fast_right
	walk_fast_right
	walk_fast_right
	walk_fast_right
	step_end

PetalburgWoods_Text_MigrationSighting1:
	.string "A small yellow creature just bolted\n"
	.string "across the path!\p"
	.string "It was gone before you could get\n"
	.string "a good look at it...$"

PetalburgWoods_Text_MigrationSighting2:
	.string "Whatever it was, it didn't look\n"
	.string "like anything native to HOENN.\p"
	.string "The forest feels different somehow.\n"
	.string "Like the world is shifting.$"

PetalburgWoods_EventScript_FrostBugCatcher::
	msgbox PetalburgWoods_Text_FrostBugCatcher, MSGBOX_NPC
	end

PetalburgWoods_Text_FrostBugCatcher:
	.string "The bugs won't go near those\n"
	.string "purple ones.\p"
	.string "I touched one and my hands\n"
	.string "went numb. It's cold here.$"

PetalburgWoods_EventScript_ShroomishForager::
	lock
	faceplayer
	setvar VAR_0x8004, SPECIES_SHROOMISH_HOENN
	specialvar VAR_RESULT, ScriptCheckPokedexCaught
	goto_if_eq VAR_RESULT, TRUE, PetalburgWoods_EventScript_ForagerCorrected
	msgbox PetalburgWoods_Text_ForagerBelief, MSGBOX_DEFAULT
	@ C363: news of the boy travels only once he has turned in front of the player (C362).
	goto_if_set FLAG_ROUTE104_SKEPTIC_TURNED, PetalburgWoods_EventScript_ForagerBoyStopped
	msgbox PetalburgWoods_Text_ForagerBoyReads, MSGBOX_DEFAULT
	release
	end

PetalburgWoods_EventScript_ForagerBoyStopped::
	msgbox PetalburgWoods_Text_ForagerBoyStopped, MSGBOX_DEFAULT
	release
	end

@ C363 v3.3: the first time she sees the frost SHROOMISH she goes quiet, looks back at the
@ entrance light and walks off toward the cold patch in front of the player. No emote: grief, not surprise.
PetalburgWoods_EventScript_ForagerCorrected::
	goto_if_set FLAG_PETALBURG_WOODS_FORAGER_MOVED, PetalburgWoods_EventScript_ForagerColdPatch
	msgbox PetalburgWoods_Text_ForagerCorrected, MSGBOX_DEFAULT
	call_if_set FLAG_ROUTE104_SKEPTIC_TURNED, PetalburgWoods_EventScript_ForagerWhatElse
	closemessage
	delay 48
	getplayerxy VAR_TEMP_0, VAR_TEMP_1
	goto_if_ne VAR_TEMP_0, 18, PetalburgWoods_EventScript_ForagerLeaves
	goto_if_ne VAR_TEMP_1, 33, PetalburgWoods_EventScript_ForagerLeaves
	applymovement LOCALID_PETALBURG_WOODS_FORAGER, PetalburgWoods_Movement_ForagerLeavesAroundPlayer
	goto PetalburgWoods_EventScript_ForagerGone

PetalburgWoods_EventScript_ForagerLeaves::
	applymovement LOCALID_PETALBURG_WOODS_FORAGER, PetalburgWoods_Movement_ForagerLeaves
PetalburgWoods_EventScript_ForagerGone::
	waitmovement 0
	setflag FLAG_PETALBURG_WOODS_FORAGER_MOVED
	@ She is off-screen when placed: 9,33/9,34 is 8+ tiles west of every talk tile (17,34 18,33
	@ 18,35 19,34), and 11,24 is 9+ rows north of them, so the jump is never seen.
	setobjectxy LOCALID_PETALBURG_WOODS_FORAGER, 11, 24
	setobjectxyperm LOCALID_PETALBURG_WOODS_FORAGER, 11, 24
	setobjectmovementtype LOCALID_PETALBURG_WOODS_FORAGER, MOVEMENT_TYPE_FACE_UP
	turnobject LOCALID_PETALBURG_WOODS_FORAGER, DIR_NORTH
	release
	end

PetalburgWoods_EventScript_ForagerColdPatch::
	msgbox PetalburgWoods_Text_ForagerColdPatch, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_PETALBURG_WOODS_FORAGER, Common_Movement_FaceUp
	waitmovement 0
	release
	end

PetalburgWoods_EventScript_ForagerWhatElse::
	msgbox PetalburgWoods_Text_ForagerWhatElse, MSGBOX_DEFAULT
	return

PetalburgWoods_Text_ForagerBelief:
	.string "PROF. BIRCH wrote it plain.\n"
	.string "SHROOMISH never grow cold.\p"
	.string "Warm, damp shade only. So I\n"
	.string "stand here, where it's warm.\p"
	.string "Twelve springs now. They'll\n"
	.string "come. I just need patience.$"

PetalburgWoods_Text_ForagerBoyReads:
	.string "There's a boy by the sea who\n"
	.string "reads BIRCH's notes out loud.\p"
	.string "Good lad.$"

PetalburgWoods_Text_ForagerBoyStopped:
	.string "That boy by the sea stopped\n"
	.string "reading BIRCH's notes aloud.\p"
	.string "Says someone wrote over his\n"
	.string "page in red. Odd thing to do.$"

PetalburgWoods_Text_ForagerCorrected:
	.string "You caught a SHROOMISH?\n"
	.string "Let me see it.\p"
	.string "...Frost. On the cap.\n"
	.string "In these woods.\p"
	.string "Twelve springs I stood in the\n"
	.string "sun, waiting for them.\p"
	.string "...I'll need a warmer coat.$"

PetalburgWoods_Text_ForagerColdPatch:
	.string "Cold out here.\p"
	.string "They came.\n"
	.string "Just not where I stood.$"

PetalburgWoods_Text_ForagerWhatElse:
	.string "That boy stopped reading his\n"
	.string "page too.\p"
	.string "What else did BIRCH get wrong?$"

@ C363 forager exit (map_scan C363): the straight walk north is blocked: row 30, columns 16-21,
@ is a south ledge (MB_JUMP_SOUTH, collision 1), and the only way north from the warm clearing is
@ the tall grass at columns 5-9 (rows 26-33 walkable, no coord or warp events). So she steps up
@ and walks west out of view toward that path; ForagerCorrected then places her at 11,24.
@ Rows 33 and 34, columns 9-17, are walkable with no coord or warp events.
@ Main path: 18,34 -> 18,33 -> west to 9,33 (talk tiles 18,35 / 17,34 / 19,34).
PetalburgWoods_Movement_ForagerLeaves:
	face_down
	delay_16
	delay_16
	delay_16
	face_up
	delay_8
	walk_slow_up
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	step_end

@ North approach (player on 18,33 blocks the step up): 18,34 -> west along row 34 to 9,34.
PetalburgWoods_Movement_ForagerLeavesAroundPlayer:
	face_down
	delay_16
	delay_16
	delay_16
	face_left
	delay_8
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	walk_slow_left
	step_end
