MagmaHideout_2F_3R_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, MagmaHideout_2F_3R_OnTransition
	.byte 0

MagmaHideout_2F_3R_OnTransition:
	call MagmaHideout_2F_3R_EventScript_RunnerSetup
	end

@ C446: v3.25 "Everybody out". One grunt is still on the way up. He runs, looks back, sees who it is,
@ and runs faster: the "!" that always means a battle means the opposite here. No text, no battle.
@ VAR_MAGMA_HIDEOUT_EVACUATION: 1 (3F_3R was missed) counts as 2, he is waiting; 3 from the first command
@ of the scene, which arms 1F. In every other state he is not there.
MagmaHideout_2F_3R_EventScript_RunnerSetup::
	call_if_eq VAR_MAGMA_HIDEOUT_EVACUATION, 1, MagmaHideout_2F_3R_EventScript_RunnerArm
	goto_if_eq VAR_MAGMA_HIDEOUT_EVACUATION, 2, MagmaHideout_2F_3R_EventScript_RunnerWaits
	setflag FLAG_TEMP_1
	return

MagmaHideout_2F_3R_EventScript_RunnerArm::
	setvar VAR_MAGMA_HIDEOUT_EVACUATION, 2
	return

MagmaHideout_2F_3R_EventScript_RunnerWaits::
	return

@ The triggers are the three tiles next to the stairs (15,13 16,12 17,13). He stops at 16,7, where the top of
@ the screen would cut off the "!", so the camera goes up to 10 with him and comes back as he leaves.
MagmaHideout_2F_3R_EventScript_RunnerLooksBack::
	setvar VAR_MAGMA_HIDEOUT_EVACUATION, 3
	lockall
	getplayerxy VAR_0x8004, VAR_0x8005
	special SpawnCameraObject
	applymovement LOCALID_MAGMA_HIDEOUT_2F_3R_RUNNER, MagmaHideout_2F_3R_Movement_RunnerRunAndTurn
	call_if_eq VAR_0x8005, 12, MagmaHideout_2F_3R_EventScript_CameraUp2
	call_if_eq VAR_0x8005, 13, MagmaHideout_2F_3R_EventScript_CameraUp3
	waitmovement LOCALID_CAMERA
	waitmovement LOCALID_MAGMA_HIDEOUT_2F_3R_RUNNER
	playse SE_PIN
	applymovement LOCALID_MAGMA_HIDEOUT_2F_3R_RUNNER, MagmaHideout_2F_3R_Movement_RunnerSeesPlayer
	waitmovement LOCALID_MAGMA_HIDEOUT_2F_3R_RUNNER
	applymovement LOCALID_MAGMA_HIDEOUT_2F_3R_RUNNER, MagmaHideout_2F_3R_Movement_RunnerBolts
	waitmovement LOCALID_MAGMA_HIDEOUT_2F_3R_RUNNER
	removeobject LOCALID_MAGMA_HIDEOUT_2F_3R_RUNNER
	call_if_eq VAR_0x8005, 12, MagmaHideout_2F_3R_EventScript_CameraDown2
	call_if_eq VAR_0x8005, 13, MagmaHideout_2F_3R_EventScript_CameraDown3
	waitmovement LOCALID_CAMERA
	special RemoveCameraObject
	releaseall
	end

MagmaHideout_2F_3R_EventScript_CameraUp2::
	applymovement LOCALID_CAMERA, MagmaHideout_2F_3R_Movement_CameraUp2
	return

MagmaHideout_2F_3R_EventScript_CameraUp3::
	applymovement LOCALID_CAMERA, MagmaHideout_2F_3R_Movement_CameraUp3
	return

MagmaHideout_2F_3R_EventScript_CameraDown2::
	applymovement LOCALID_CAMERA, MagmaHideout_2F_3R_Movement_CameraDown2
	return

MagmaHideout_2F_3R_EventScript_CameraDown3::
	applymovement LOCALID_CAMERA, MagmaHideout_2F_3R_Movement_CameraDown3
	return

MagmaHideout_2F_3R_Movement_RunnerRunAndTurn:
	walk_faster_up
	walk_faster_up
	face_down
	step_end

MagmaHideout_2F_3R_Movement_RunnerSeesPlayer:
	emote_exclamation_mark
	delay_16
	delay_16
	step_end

@ 16,7 to 16,3, off the top of the screen.
MagmaHideout_2F_3R_Movement_RunnerBolts:
	walk_faster_up
	walk_faster_up
	walk_faster_up
	walk_faster_up
	step_end

MagmaHideout_2F_3R_Movement_CameraUp3:
	walk_fast_up
MagmaHideout_2F_3R_Movement_CameraUp2:
	walk_fast_up
	walk_fast_up
	step_end

MagmaHideout_2F_3R_Movement_CameraDown3:
	walk_fast_down
MagmaHideout_2F_3R_Movement_CameraDown2:
	walk_fast_down
	walk_fast_down
	step_end

