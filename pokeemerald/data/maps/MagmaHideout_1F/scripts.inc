MagmaHideout_1F_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, MagmaHideout_1F_OnTransition
	.byte 0

MagmaHideout_1F_OnTransition:
	setvar VAR_JAGGED_PASS_ASH_WEATHER, 0
	call MagmaHideout_1F_EventScript_LatecomerSetup
	end

@ C446: v3.25 "Everybody out". The grunt who is always late to roll call (Grunt1 below) is late for the
@ evacuation too. His one box is the only text in the whole beat.
@ VAR_MAGMA_HIDEOUT_EVACUATION: 1 or 2 (came by the ordinary stairs, or missed a scene) counts as 3, armed;
@ 0 from the first command of the scene, for good. Walking in by the front door (10,34) also sets 0: a player
@ who left by ESCAPE ROPE or died outside has missed it, and nobody is late for something long over.
MagmaHideout_1F_EventScript_LatecomerSetup::
	setflag FLAG_TEMP_1
	getplayerxy VAR_0x8004, VAR_0x8005
	goto_if_ne VAR_0x8004, 10, MagmaHideout_1F_EventScript_CameFromInside
	goto_if_lt VAR_0x8005, 33, MagmaHideout_1F_EventScript_CameFromInside
	setvar VAR_MAGMA_HIDEOUT_EVACUATION, 0
	return

MagmaHideout_1F_EventScript_CameFromInside::
	call_if_eq VAR_MAGMA_HIDEOUT_EVACUATION, 1, MagmaHideout_1F_EventScript_LatecomerArm
	call_if_eq VAR_MAGMA_HIDEOUT_EVACUATION, 2, MagmaHideout_1F_EventScript_LatecomerArm
	return

MagmaHideout_1F_EventScript_LatecomerArm::
	setvar VAR_MAGMA_HIDEOUT_EVACUATION, 3
	return

@ The triggers are 10,29 and 11,29, where the only corridor (columns 10-11) opens into the entrance room;
@ 9,29 cannot be reached before one of them. He comes down the corridor from 10,23, just above the screen,
@ stops right behind the player, and goes around by the free column.
MagmaHideout_1F_EventScript_Latecomer::
	setvar VAR_MAGMA_HIDEOUT_EVACUATION, 0
	lockall
	setvar VAR_0x8004, 1  @ vertical pan
	setvar VAR_0x8005, 1  @ horizontal pan
	setvar VAR_0x8006, 8  @ num shakes
	setvar VAR_0x8007, 5  @ shake delay
	special ShakeCamera
	waitstate
	getplayerxy VAR_0x8004, VAR_0x8005
	addobject LOCALID_MAGMA_HIDEOUT_1F_LATECOMER
	call_if_eq VAR_0x8004, 10, MagmaHideout_1F_EventScript_LatecomerArrivesWest
	call_if_eq VAR_0x8004, 11, MagmaHideout_1F_EventScript_LatecomerArrivesEast
	applymovement LOCALID_PLAYER, Common_Movement_WalkInPlaceFasterUp
	waitmovement LOCALID_PLAYER
	delay 20
	msgbox MagmaHideout_1F_Text_LatecomerAlwaysLate, MSGBOX_DEFAULT
	closemessage
	call_if_eq VAR_0x8004, 10, MagmaHideout_1F_EventScript_LatecomerLeavesEast
	call_if_eq VAR_0x8004, 11, MagmaHideout_1F_EventScript_LatecomerLeavesWest
	playse SE_EXIT
	removeobject LOCALID_MAGMA_HIDEOUT_1F_LATECOMER
	releaseall
	end

MagmaHideout_1F_EventScript_LatecomerArrivesWest::
	applymovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER, MagmaHideout_1F_Movement_LatecomerArrivesWest
	waitmovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER
	return

MagmaHideout_1F_EventScript_LatecomerArrivesEast::
	applymovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER, MagmaHideout_1F_Movement_LatecomerArrivesEast
	waitmovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER
	return

MagmaHideout_1F_EventScript_LatecomerLeavesEast::
	applymovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER, MagmaHideout_1F_Movement_LatecomerLeavesEast
	waitmovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER
	return

MagmaHideout_1F_EventScript_LatecomerLeavesWest::
	applymovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER, MagmaHideout_1F_Movement_LatecomerLeavesWest
	waitmovement LOCALID_MAGMA_HIDEOUT_1F_LATECOMER
	return

@ Player on 10,29: 10,23 down to 10,28.
MagmaHideout_1F_Movement_LatecomerArrivesWest:
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_down
	step_end

@ Player on 11,29: 10,23 down to 11,28.
MagmaHideout_1F_Movement_LatecomerArrivesEast:
	walk_faster_down
	walk_faster_down
	walk_faster_right
	walk_faster_down
	walk_faster_down
	walk_faster_down
	step_end

@ Player on 10,29: 10,28 around by column 11 to the exit at 10,34.
MagmaHideout_1F_Movement_LatecomerLeavesEast:
	walk_faster_right
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_left
	walk_faster_down
	walk_faster_down
	walk_faster_down
	step_end

@ Player on 11,29: 11,28 around by column 10 to the exit at 10,34.
MagmaHideout_1F_Movement_LatecomerLeavesWest:
	walk_faster_left
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_down
	step_end

MagmaHideout_1F_EventScript_Grunt1::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_1, MagmaHideout_1F_Text_Grunt1Intro, MagmaHideout_1F_Text_Grunt1Defeat
	msgbox MagmaHideout_1F_Text_Grunt1PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_1F_EventScript_Grunt2::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_2, MagmaHideout_1F_Text_Grunt2Intro, MagmaHideout_1F_Text_Grunt2Defeat
	msgbox MagmaHideout_1F_Text_Grunt2PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_1F_Text_LatecomerAlwaysLate:
	.string "Did everybody leave already?\n"
	.string "I'm always late!$"

MagmaHideout_1F_Text_Grunt1Intro:
	.string "When TEAM MAGMA has roll call, we get\n"
	.string "important guarding assignments in\l"
	.string "the order that we line up.\p"
	.string "That's why I'm stuck off in this corner.\n"
	.string "I'm always late to roll call!$"

MagmaHideout_1F_Text_Grunt1Defeat:
	.string "I'm always late for training sessions,\n"
	.string "too!\p"
	.string "I hate to say it, but I'm wimpy…$"

MagmaHideout_1F_Text_Grunt1PostBattle:
	.string "Okay, I'll try to put a little more\n"
	.string "effort into things from now on…$"

MagmaHideout_1F_Text_Grunt2Intro:
	.string "Our leader told us to dig into\n"
	.string "MT. CHIMNEY, so we dug and dug.\p"
	.string "And in the course of digging, we came\n"
	.string "across something that blew our minds!\p"
	.string "What did we find?\p"
	.string "Fuhahaha!\n"
	.string "I'll tell you if you beat me!$"

MagmaHideout_1F_Text_Grunt2Defeat:
	.string "Arrgh!\n"
	.string "Taken down!$"

MagmaHideout_1F_Text_Grunt2PostBattle:
	.string "I won't tell you after all.\n"
	.string "You'll find out when you get there!\p"
	.string "It'd be better if you saved surprises\n"
	.string "to the end, don't you think?$"

