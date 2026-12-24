MagmaHideout_3F_3R_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, MagmaHideout_3F_3R_OnTransition
	.byte 0

MagmaHideout_3F_3R_OnTransition:
	setflag FLAG_TEMP_1
	setflag FLAG_TEMP_2
	end

@ C446: v3.25 "Everybody out". MAXIE is beaten and the mountain shakes; his grunts run for the exit
@ and never spare the player a look. No battle, no text: the point is that nobody stops.
@ VAR_MAGMA_HIDEOUT_EVACUATION: 1 armed by MAXIE on 4F; 2 from the first command here, which arms 2F_3R.
@ Row 18 is only two tiles wide (15,18 and 16,18), so both are triggers and the runners take the other one.
@ Both come in over the stairs (16,21) and leave up column 16, the only way out.
MagmaHideout_3F_3R_EventScript_RunnersPass::
	setvar VAR_MAGMA_HIDEOUT_EVACUATION, 2
	lockall
	setvar VAR_0x8004, 1  @ vertical pan
	setvar VAR_0x8005, 1  @ horizontal pan
	setvar VAR_0x8006, 8  @ num shakes
	setvar VAR_0x8007, 5  @ shake delay
	special ShakeCamera
	waitstate
	getplayerxy VAR_0x8004, VAR_0x8005
	goto_if_eq VAR_0x8004, 15, MagmaHideout_3F_3R_EventScript_RunnersPassEast
	addobject LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_1
	applymovement LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_1, MagmaHideout_3F_3R_Movement_RunPastWest
	delay 16
	addobject LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_2
	applymovement LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_2, MagmaHideout_3F_3R_Movement_RunPastWest
	goto MagmaHideout_3F_3R_EventScript_RunnersGone
	end

MagmaHideout_3F_3R_EventScript_RunnersPassEast::
	addobject LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_1
	applymovement LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_1, MagmaHideout_3F_3R_Movement_RunPastEast
	delay 16
	addobject LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_2
	applymovement LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_2, MagmaHideout_3F_3R_Movement_RunPastEast
	goto MagmaHideout_3F_3R_EventScript_RunnersGone
	end

MagmaHideout_3F_3R_EventScript_RunnersGone::
	waitmovement LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_1
	waitmovement LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_2
	removeobject LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_1
	removeobject LOCALID_MAGMA_HIDEOUT_3F_3R_RUNNER_2
	releaseall
	end

@ Player on 16,18: up column 15, back onto 16 two tiles ahead of the player, on to 16,11 (off screen).
MagmaHideout_3F_3R_Movement_RunPastWest:
	walk_faster_up
	walk_faster_left
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_right
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	step_end

@ Player on 15,18: straight up column 16 to 16,11.
MagmaHideout_3F_3R_Movement_RunPastEast:
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	step_end

