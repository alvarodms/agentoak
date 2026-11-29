VictoryRoad_1F_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, VictoryRoad_1F_OnTransition
	.byte 0

VictoryRoad_1F_OnTransition:
	call_if_eq VAR_VICTORY_ROAD_1F_STATE, 1, VictoryRoad_1F_EventScript_SetEntranceWallyPos1
	call_if_eq VAR_VICTORY_ROAD_1F_STATE, 2, VictoryRoad_1F_EventScript_SetEntranceWallyPos2
	call_if_set FLAG_VICTORY_ROAD_CHALLENGER_STEPPED_ASIDE, VictoryRoad_1F_EventScript_StepsAsideMoved
	end

VictoryRoad_1F_EventScript_SetEntranceWallyPos1::
	setobjectxyperm LOCALID_VICTORY_ROAD_ENTRANCE_WALLY, 2, 24
	setobjectmovementtype LOCALID_VICTORY_ROAD_ENTRANCE_WALLY, MOVEMENT_TYPE_FACE_DOWN
	return

VictoryRoad_1F_EventScript_SetEntranceWallyPos2::
	setobjectxyperm LOCALID_VICTORY_ROAD_ENTRANCE_WALLY, 3, 24
	setobjectmovementtype LOCALID_VICTORY_ROAD_ENTRANCE_WALLY, MOVEMENT_TYPE_FACE_DOWN
	return

VictoryRoad_1F_EventScript_WallyBattleTrigger1::
	lockall
	setvar VAR_0x8008, 1
	addobject LOCALID_VICTORY_ROAD_ENTRANCE_WALLY
	applymovement LOCALID_VICTORY_ROAD_ENTRANCE_WALLY, VictoryRoad_1F_Movement_WallyApproachPlayer1
	waitmovement 0
	goto VictoryRoad_1F_EventScript_WallyEntranceBattle
	end

VictoryRoad_1F_EventScript_WallyBattleTrigger2::
	lockall
	setvar VAR_0x8008, 2
	addobject LOCALID_VICTORY_ROAD_ENTRANCE_WALLY
	applymovement LOCALID_VICTORY_ROAD_ENTRANCE_WALLY, VictoryRoad_1F_Movement_WallyApproachPlayer2
	waitmovement 0
	goto VictoryRoad_1F_EventScript_WallyEntranceBattle
	end

VictoryRoad_1F_EventScript_WallyEntranceBattle::
	applymovement LOCALID_PLAYER, Common_Movement_WalkInPlaceFasterDown
	waitmovement 0
	msgbox VictoryRoad_1F_Text_WallyNotGoingToLoseAnymore, MSGBOX_DEFAULT
	trainerbattle_no_intro TRAINER_WALLY_VR_1, VictoryRoad_1F_Text_WallyEntranceDefeat
	msgbox VictoryRoad_1F_Text_WallyPostEntranceBattle, MSGBOX_DEFAULT
	clearflag FLAG_HIDE_VICTORY_ROAD_ENTRANCE_WALLY
	copyobjectxytoperm LOCALID_VICTORY_ROAD_ENTRANCE_WALLY
	setflag FLAG_DEFEATED_WALLY_VICTORY_ROAD
	copyvar VAR_VICTORY_ROAD_1F_STATE, VAR_0x8008
	releaseall
	end

VictoryRoad_1F_Movement_WallyApproachPlayer1:
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_up
	step_end

VictoryRoad_1F_Movement_WallyApproachPlayer2:
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_up
	step_end

@ This Wally appears near the entrance once his battle is triggered and remains there until the Hall of Fame is entered
VictoryRoad_1F_EventScript_EntranceWally::
	msgbox VictoryRoad_1F_Text_WallyPostEntranceBattle, MSGBOX_NPC
	end

@ This Wally appears and remains at the exit after the Hall of Fame is entered
VictoryRoad_1F_EventScript_ExitWally::
	trainerbattle_single TRAINER_WALLY_VR_2, VictoryRoad_1F_Text_WallyIntro, VictoryRoad_1F_Text_WallyDefeat
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, VictoryRoad_1F_EventScript_RematchWally
	msgbox VictoryRoad_1F_Text_WallyPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_1F_EventScript_RematchWally::
	trainerbattle_rematch TRAINER_WALLY_VR_2, VictoryRoad_1F_Text_WallyIntro, VictoryRoad_1F_Text_WallyDefeat
	msgbox VictoryRoad_1F_Text_WallyPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_1F_EventScript_Edgar::
	trainerbattle_single TRAINER_EDGAR, VictoryRoad_1F_Text_EdgarIntro, VictoryRoad_1F_Text_EdgarDefeat
	msgbox VictoryRoad_1F_Text_EdgarPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_1F_EventScript_Albert::
	trainerbattle_single TRAINER_ALBERT, VictoryRoad_1F_Text_AlbertIntro, VictoryRoad_1F_Text_AlbertDefeat
	msgbox VictoryRoad_1F_Text_AlbertPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_1F_EventScript_Hope::
	trainerbattle_single TRAINER_HOPE, VictoryRoad_1F_Text_HopeIntro, VictoryRoad_1F_Text_HopeDefeat
	msgbox VictoryRoad_1F_Text_HopePostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_1F_EventScript_Quincy::
	trainerbattle_single TRAINER_QUINCY, VictoryRoad_1F_Text_QuincyIntro, VictoryRoad_1F_Text_QuincyDefeat
	msgbox VictoryRoad_1F_Text_QuincyPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_1F_EventScript_Katelynn::
	trainerbattle_single TRAINER_KATELYNN, VictoryRoad_1F_Text_KatelynnIntro, VictoryRoad_1F_Text_KatelynnDefeat
	msgbox VictoryRoad_1F_Text_KatelynnPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_1F_Text_WallyNotGoingToLoseAnymore:
	.string "WALLY: {PLAYER}…\p"
	.string "Do you remember PETALBURG?\n"
	.string "I could barely hold a POKé BALL.\p"
	.string "After VERDANTURF, the routes had\n"
	.string "changed. PETALBURG WOODS had\n"
	.string "frost on warm ground.\p"
	.string "I found a SHROOMISH there. Cold\n"
	.string "and tough. It didn't run from me.\n"
	.string "We've trained together ever since.\p"
	.string "I'm not going to lose anymore!\n"
	.string "Show me what HOENN taught you!$"

VictoryRoad_1F_Text_WallyEntranceDefeat:
	.string "Wow!\n"
	.string "You're strong, {PLAYER}.\p"
	.string "But I'm glad you saw my team.\n"
	.string "Every one of them found me.$"

VictoryRoad_1F_Text_WallyPostEntranceBattle:
	.string "WALLY: I lost…\n"
	.string "But that's okay.\p"
	.string "PETALBURG WOODS, the frost,\n"
	.string "that strange SHROOMISH…\n"
	.string "They showed me who I could be.\p"
	.string "Go on, {PLAYER}.\n"
	.string "The POKéMON LEAGUE is waiting.\n"
	.string "I'll be cheering for you.$"

VictoryRoad_1F_Text_WallyIntro:
	.string "WALLY: {PLAYER}!\p"
	.string "My team's been training since\n"
	.string "our last battle.\p"
	.string "This time will be different!$"

VictoryRoad_1F_Text_WallyDefeat:
	.string "Still not enough…\p"
	.string "But BRELOOM and I aren't\n"
	.string "giving up. Not ever.$"

VictoryRoad_1F_Text_WallyPostBattle:
	.string "WALLY: I couldn't beat you\n"
	.string "this time either…\p"
	.string "But one day, {PLAYER},\n"
	.string "I'll catch up.\p"
	.string "The POKéMON LEAGUE won't\n"
	.string "know what hit it.$"

VictoryRoad_1F_Text_EdgarIntro:
	.string "I've made it this far a couple times,\n"
	.string "but the last stretch is so long…$"

VictoryRoad_1F_Text_EdgarDefeat:
	.string "My dream ends here again…$"

VictoryRoad_1F_Text_EdgarPostBattle:
	.string "You've made it this far. Keep the\n"
	.string "momentum going and become the\l"
	.string "CHAMPION! If anyone can, it's you!$"

VictoryRoad_1F_Text_AlbertIntro:
	.string "I didn't come all this way to lose now.\n"
	.string "That possibility doesn't exist!$"

VictoryRoad_1F_Text_AlbertDefeat:
	.string "Impossible…\n"
	.string "I lost?$"

VictoryRoad_1F_Text_AlbertPostBattle:
	.string "I lost here…\p"
	.string "That means I lack the qualifications\n"
	.string "to become the CHAMPION…$"

VictoryRoad_1F_Text_HopeIntro:
	.string "This seemingly infinite and harsh road\n"
	.string "lives up to its name of VICTORY.$"

VictoryRoad_1F_Text_HopeDefeat:
	.string "Your battle style is fantastic…$"

VictoryRoad_1F_Text_HopePostBattle:
	.string "You seem to have the potential for\n"
	.string "becoming the CHAMPION.$"

VictoryRoad_1F_Text_QuincyIntro:
	.string "What is the VICTORY ROAD?\n"
	.string "I'll tell you if you win!$"

VictoryRoad_1F_Text_QuincyDefeat:
	.string "Okay!\n"
	.string "Well done!$"

VictoryRoad_1F_Text_QuincyPostBattle:
	.string "Getting through here safely--that's\n"
	.string "the final test for any TRAINER aiming\l"
	.string "to become the POKéMON CHAMPION.\p"
	.string "That's why it's called the VICTORY\n"
	.string "ROAD.$"

VictoryRoad_1F_Text_KatelynnIntro:
	.string "I have nothing to say to anyone\n"
	.string "that's come this far. Come on!$"

VictoryRoad_1F_Text_KatelynnDefeat:
	.string "This is a disgrace…$"

VictoryRoad_1F_Text_KatelynnPostBattle:
	.string "Humph, go right on ahead.\n"
	.string "See if I care.$"

@ =============================================
@ Migration Acknowledgment — Gabite (C267)
@ =============================================

VictoryRoad_1F_EventScript_ClawMarkHiker::
	msgbox VictoryRoad_1F_Text_ClawMarkHiker, MSGBOX_NPC
	end

VictoryRoad_1F_Text_ClawMarkHiker:
	.string "See these claw marks on the wall?\n"
	.string "Fresh. Deep. Something with jaws.\p"
	.string "I haven't seen what made them.\n"
	.string "But the gouges get deeper the\l"
	.string "further down you go.\p"
	.string "Whatever lives down there has\n"
	.string "a hide like cave rock.$"

@ =============================================
@ v3.16 "Steps aside" (spec C407, built C408)
@ A challenger whose run ended stands on the 1F east stairs (21,29), her back
@ to the ladder. When the player steps on 21,31 she notices, walks two steps up
@ to the dead-end corner 21,27 and turns to watch them pass. One box if spoken
@ to. No battle, no name, no reward.
@ The trigger is gated on VAR_TEMP_1 == 0 and sets it on every path: a var-0
@ trigger runs RunScriptImmediately and cannot wait on a movement (C408).
@ =============================================

VictoryRoad_1F_EventScript_StepsAsideMoved::
	setobjectxyperm LOCALID_VICTORY_ROAD_CHALLENGER, 21, 27
	setobjectmovementtype LOCALID_VICTORY_ROAD_CHALLENGER, MOVEMENT_TYPE_FACE_DOWN
	setvar VAR_TEMP_1, 1
	return

VictoryRoad_1F_EventScript_StepsAsideTrigger::
	goto_if_set FLAG_VICTORY_ROAD_CHALLENGER_STEPPED_ASIDE, VictoryRoad_1F_EventScript_StepsAsideTriggerEnd
	lockall
	applymovement LOCALID_VICTORY_ROAD_CHALLENGER, VictoryRoad_1F_Movement_ChallengerStepsAside
	waitmovement 0
	setflag FLAG_VICTORY_ROAD_CHALLENGER_STEPPED_ASIDE
	setvar VAR_TEMP_1, 1
	releaseall
	end

VictoryRoad_1F_EventScript_StepsAsideTriggerEnd::
	setvar VAR_TEMP_1, 1
	end

VictoryRoad_1F_EventScript_Challenger::
	lock
	goto_if_set FLAG_VICTORY_ROAD_CHALLENGER_STEPPED_ASIDE, VictoryRoad_1F_EventScript_ChallengerTalk
	applymovement LOCALID_VICTORY_ROAD_CHALLENGER, VictoryRoad_1F_Movement_ChallengerStepsAside
	waitmovement 0
	setflag FLAG_VICTORY_ROAD_CHALLENGER_STEPPED_ASIDE
	setvar VAR_TEMP_1, 1
VictoryRoad_1F_EventScript_ChallengerTalk::
	faceplayer
	msgbox VictoryRoad_1F_Text_StepsAside, MSGBOX_DEFAULT
	release
	end

VictoryRoad_1F_Movement_ChallengerStepsAside:
	face_down
	delay_16
	walk_slow_up
	walk_slow_up
	face_player
	step_end

VictoryRoad_1F_Text_StepsAside:
	.string "I got this far.\n"
	.string "That's the story I'll tell.$"
