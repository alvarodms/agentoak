NewMauville_Inside_MapScripts::
	map_script MAP_SCRIPT_ON_RESUME, NewMauville_Inside_OnResume
	map_script MAP_SCRIPT_ON_TRANSITION, NewMauville_Inside_OnTransition
	map_script MAP_SCRIPT_ON_LOAD, NewMauville_Inside_OnLoad
	map_script MAP_SCRIPT_ON_FRAME_TABLE, NewMauville_Inside_OnFrame
	.byte 0

NewMauville_Inside_OnResume:
	call_if_eq VAR_TEMP_1, 1, NewMauville_Inside_EventScript_SetBarrierStateBlueButton
	call_if_eq VAR_TEMP_2, 1, NewMauville_Inside_EventScript_SetBarrierStateGreenButton
	call_if_set FLAG_SYS_CTRL_OBJ_DELETE, NewMauville_Inside_EventScript_TryRemoveVoltorb
	end

NewMauville_Inside_EventScript_TryRemoveVoltorb::
	specialvar VAR_RESULT, GetBattleOutcome
	goto_if_ne VAR_RESULT, B_OUTCOME_CAUGHT, Common_EventScript_NopReturn
	removeobject VAR_LAST_TALKED
	return

NewMauville_Inside_OnTransition:
	setvar VAR_TEMP_1, 0
	setvar VAR_TEMP_2, 0
	call NewMauville_Inside_EventScript_BlackoutSetup
	call_if_unset FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE, NewMauville_Inside_EventScript_ShowVoltorb1
	call_if_unset FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE, NewMauville_Inside_EventScript_ShowVoltorb2
	call_if_unset FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE, NewMauville_Inside_EventScript_ShowVoltorb3
	end

NewMauville_Inside_EventScript_ShowVoltorb1::
	clearflag FLAG_HIDE_NEW_MAUVILLE_VOLTORB_1
	return

NewMauville_Inside_EventScript_ShowVoltorb2::
	clearflag FLAG_HIDE_NEW_MAUVILLE_VOLTORB_2
	return

NewMauville_Inside_EventScript_ShowVoltorb3::
	clearflag FLAG_HIDE_NEW_MAUVILLE_VOLTORB_3
	return

NewMauville_Inside_OnLoad:
	@ v3.19: while the blackout is armed the generator stays ON and the red switch unpressed
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ENDED, NewMauville_Inside_EventScript_OnLoadVanilla
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ARMED, NewMauville_Inside_EventScript_OnLoadGeneratorOn
NewMauville_Inside_EventScript_OnLoadVanilla:
	call_if_eq VAR_NEW_MAUVILLE_STATE, 2, NewMauville_Inside_EventScript_SetGeneratorOffMetatiles
	end

NewMauville_Inside_EventScript_OnLoadGeneratorOn:
	end

NewMauville_Inside_OnFrame:
	map_script_2 VAR_TEMP_7, 0, NewMauville_Inside_EventScript_BlackoutOmen
	.2byte 0

NewMauville_Inside_EventScript_BlueButton::
	lockall
	setvar VAR_TEMP_1, 1
	setvar VAR_TEMP_2, 0
	playse SE_PIN
	call NewMauville_Inside_EventScript_SetBarrierStateBlueButton
	special DrawWholeMapView
	releaseall
	end

NewMauville_Inside_EventScript_GreenButton::
	lockall
	setvar VAR_TEMP_1, 0
	setvar VAR_TEMP_2, 1
	playse SE_PIN
	call NewMauville_Inside_EventScript_SetBarrierStateGreenButton
	special DrawWholeMapView
	releaseall
	end

NewMauville_Inside_EventScript_SetBarrierStateBlueButton::
	setmetatile 23, 34, METATILE_BikeShop_Barrier_Hidden_Top, TRUE
	setmetatile 23, 35, METATILE_BikeShop_Barrier_Hidden_Bottom, TRUE
	setmetatile 23, 36, METATILE_BikeShop_Floor_Shadow_Top, FALSE
	setmetatile 23, 37, METATILE_BikeShop_Wall_Edge_Top, FALSE
	setmetatile 10, 16, METATILE_BikeShop_Barrier_Hidden_Top, TRUE
	setmetatile 10, 17, METATILE_BikeShop_Barrier_Hidden_Bottom, TRUE
	setmetatile 10, 18, METATILE_BikeShop_Floor_Shadow_Top, FALSE
	setmetatile 10, 19, METATILE_BikeShop_Wall_Edge_Top, FALSE
	setmetatile 10, 0, METATILE_BikeShop_Barrier_Hidden_Top, TRUE
	setmetatile 10, 1, METATILE_BikeShop_Barrier_Hidden_Bottom, TRUE
	setmetatile 10, 2, METATILE_BikeShop_Floor_Shadow_Top, FALSE
	setmetatile 10, 3, METATILE_BikeShop_Wall_Edge_Top, FALSE
	setmetatile 37, 33, METATILE_BikeShop_Barrier_Green_Top, TRUE
	setmetatile 37, 34, METATILE_BikeShop_Barrier_Green_TopMid, TRUE
	setmetatile 37, 35, METATILE_BikeShop_Barrier_Green_BottomMid, TRUE
	setmetatile 37, 36, METATILE_BikeShop_Barrier_Green_Bottom, TRUE
	setmetatile 28, 22, METATILE_BikeShop_Barrier_Green_Top, TRUE
	setmetatile 28, 23, METATILE_BikeShop_Barrier_Green_TopMid, TRUE
	setmetatile 28, 24, METATILE_BikeShop_Barrier_Green_BottomMid, TRUE
	setmetatile 28, 25, METATILE_BikeShop_Barrier_Green_Bottom, TRUE
	setmetatile 10, 24, METATILE_BikeShop_Barrier_Green_Top, TRUE
	setmetatile 10, 25, METATILE_BikeShop_Barrier_Green_TopMid, TRUE
	setmetatile 10, 26, METATILE_BikeShop_Barrier_Green_BottomMid, TRUE
	setmetatile 10, 27, METATILE_BikeShop_Barrier_Green_Bottom, TRUE
	setmetatile 21, 2, METATILE_BikeShop_Barrier_Green_Top, TRUE
	setmetatile 21, 3, METATILE_BikeShop_Barrier_Green_TopMid, TRUE
	setmetatile 21, 4, METATILE_BikeShop_Barrier_Green_BottomMid, TRUE
	setmetatile 21, 5, METATILE_BikeShop_Barrier_Green_Bottom, TRUE
	setmetatile 6, 11, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 13, 10, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 16, 22, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 4, 26, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 30, 38, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 2, 11, METATILE_BikeShop_Button_Green, FALSE
	setmetatile 17, 10, METATILE_BikeShop_Button_Green, FALSE
	setmetatile 25, 18, METATILE_BikeShop_Button_Green, FALSE
	setmetatile 18, 36, METATILE_BikeShop_Button_Green, FALSE
	return

NewMauville_Inside_EventScript_SetBarrierStateGreenButton::
	setmetatile 23, 34, METATILE_BikeShop_Barrier_Blue_Top, TRUE
	setmetatile 23, 35, METATILE_BikeShop_Barrier_Blue_TopMid, TRUE
	setmetatile 23, 36, METATILE_BikeShop_Barrier_Blue_BottomMid, TRUE
	setmetatile 23, 37, METATILE_BikeShop_Barrier_Blue_Bottom, TRUE
	setmetatile 10, 16, METATILE_BikeShop_Barrier_Blue_Top, TRUE
	setmetatile 10, 17, METATILE_BikeShop_Barrier_Blue_TopMid, TRUE
	setmetatile 10, 18, METATILE_BikeShop_Barrier_Blue_BottomMid, TRUE
	setmetatile 10, 19, METATILE_BikeShop_Barrier_Blue_Bottom, TRUE
	setmetatile 10, 0, METATILE_BikeShop_Barrier_Blue_Top, TRUE
	setmetatile 10, 1, METATILE_BikeShop_Barrier_Blue_TopMid, TRUE
	setmetatile 10, 2, METATILE_BikeShop_Barrier_Blue_BottomMid, TRUE
	setmetatile 10, 3, METATILE_BikeShop_Barrier_Blue_Bottom, TRUE
	setmetatile 37, 33, METATILE_BikeShop_Barrier_Hidden_Top, TRUE
	setmetatile 37, 34, METATILE_BikeShop_Barrier_Hidden_Bottom, TRUE
	setmetatile 37, 35, METATILE_BikeShop_Floor_Shadow_Top, FALSE
	setmetatile 37, 36, METATILE_BikeShop_Wall_Edge_Top, FALSE
	setmetatile 28, 22, METATILE_BikeShop_Barrier_Hidden_Top, TRUE
	setmetatile 28, 23, METATILE_BikeShop_Barrier_Hidden_Bottom, TRUE
	setmetatile 28, 24, METATILE_BikeShop_Floor_Shadow_Top, FALSE
	setmetatile 28, 25, METATILE_BikeShop_Wall_Edge_Top, FALSE
	setmetatile 10, 24, METATILE_BikeShop_Barrier_Hidden_Top, TRUE
	setmetatile 10, 25, METATILE_BikeShop_Barrier_Hidden_Bottom, TRUE
	setmetatile 10, 26, METATILE_BikeShop_Floor_Shadow_Top, FALSE
	setmetatile 10, 27, METATILE_BikeShop_Wall_Edge_Top, FALSE
	setmetatile 21, 2, METATILE_BikeShop_Barrier_Hidden_Top, TRUE
	setmetatile 21, 3, METATILE_BikeShop_Barrier_Hidden_Bottom, TRUE
	setmetatile 21, 4, METATILE_BikeShop_Floor_Shadow_Top, FALSE
	setmetatile 21, 5, METATILE_BikeShop_Wall_Edge_Top, FALSE
	setmetatile 2, 11, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 17, 10, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 25, 18, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 18, 36, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 6, 11, METATILE_BikeShop_Button_Blue, FALSE
	setmetatile 13, 10, METATILE_BikeShop_Button_Blue, FALSE
	setmetatile 16, 22, METATILE_BikeShop_Button_Blue, FALSE
	setmetatile 4, 26, METATILE_BikeShop_Button_Blue, FALSE
	setmetatile 30, 38, METATILE_BikeShop_Button_Blue, FALSE
	return

NewMauville_Inside_EventScript_RedButton::
	lockall
	msgbox NewMauville_Inside_Text_SteppedOnSwitchGeneratorStopped, MSGBOX_DEFAULT
	call NewMauville_Inside_EventScript_SetGeneratorOffMetatiles
	setvar VAR_NEW_MAUVILLE_STATE, 2
	releaseall
	end

NewMauville_Inside_EventScript_SetGeneratorOffMetatiles::
	setmetatile 33, 6, METATILE_BikeShop_Button_Pressed, FALSE
	setmetatile 32, 2, METATILE_BikeShop_Generator_Off_Tile0, TRUE
	setmetatile 33, 2, METATILE_BikeShop_Generator_Off_Tile1, TRUE
	setmetatile 34, 2, METATILE_BikeShop_Generator_Off_Tile2, TRUE
	setmetatile 35, 2, METATILE_BikeShop_Generator_Off_Tile3, TRUE
	setmetatile 32, 3, METATILE_BikeShop_Generator_Off_Tile4, TRUE
	setmetatile 33, 3, METATILE_BikeShop_Generator_Off_Tile5, TRUE
	setmetatile 34, 3, METATILE_BikeShop_Generator_Off_Tile6, TRUE
	setmetatile 35, 3, METATILE_BikeShop_Generator_Off_Tile7, TRUE
	special DrawWholeMapView
	return

NewMauville_Inside_EventScript_Generator::
	lockall
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ENDED, NewMauville_Inside_EventScript_GeneratorCheckState
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ARMED, NewMauville_Inside_EventScript_GeneratorRadiatingHeat
NewMauville_Inside_EventScript_GeneratorCheckState:
	goto_if_eq VAR_NEW_MAUVILLE_STATE, 2, NewMauville_Inside_EventScript_GeneratorOff
NewMauville_Inside_EventScript_GeneratorRadiatingHeat:
	msgbox NewMauville_Inside_Text_GeneratorRadiatingHeat, MSGBOX_DEFAULT
	releaseall
	end

NewMauville_Inside_EventScript_GeneratorOff::
	msgbox NewMauville_Inside_Text_GeneratorQuietedDown, MSGBOX_DEFAULT
	releaseall
	end

NewMauville_Inside_EventScript_Voltorb1::
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ENDED, NewMauville_Inside_EventScript_Voltorb1Vanilla
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ARMED, NewMauville_Inside_EventScript_TalkSurge1
NewMauville_Inside_EventScript_Voltorb1Vanilla:
	lock
	faceplayer
	setwildbattle SPECIES_VOLTORB, 25
	waitse
	playmoncry SPECIES_VOLTORB, CRY_MODE_ENCOUNTER
	delay 40
	waitmoncry
	setflag FLAG_SYS_CTRL_OBJ_DELETE
	dowildbattle
	clearflag FLAG_SYS_CTRL_OBJ_DELETE
	specialvar VAR_RESULT, GetBattleOutcome
	goto_if_eq VAR_RESULT, B_OUTCOME_WON, NewMauville_Inside_EventScript_DefeatedVoltorb1
	goto_if_eq VAR_RESULT, B_OUTCOME_RAN, NewMauville_Inside_EventScript_DefeatedVoltorb1
	goto_if_eq VAR_RESULT, B_OUTCOME_PLAYER_TELEPORTED, NewMauville_Inside_EventScript_DefeatedVoltorb1
	setflag FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE
	release
	end

NewMauville_Inside_EventScript_DefeatedVoltorb1::
	setflag FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE
	goto Common_EventScript_RemoveStaticPokemon
	end

NewMauville_Inside_EventScript_Voltorb2::
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ENDED, NewMauville_Inside_EventScript_Voltorb2Vanilla
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ARMED, NewMauville_Inside_EventScript_TalkSurge2
NewMauville_Inside_EventScript_Voltorb2Vanilla:
	lock
	faceplayer
	setwildbattle SPECIES_VOLTORB, 25
	waitse
	playmoncry SPECIES_VOLTORB, CRY_MODE_ENCOUNTER
	delay 40
	waitmoncry
	setflag FLAG_SYS_CTRL_OBJ_DELETE
	dowildbattle
	clearflag FLAG_SYS_CTRL_OBJ_DELETE
	specialvar VAR_RESULT, GetBattleOutcome
	goto_if_eq VAR_RESULT, B_OUTCOME_WON, NewMauville_Inside_EventScript_DefeatedVoltorb2
	goto_if_eq VAR_RESULT, B_OUTCOME_RAN, NewMauville_Inside_EventScript_DefeatedVoltorb2
	goto_if_eq VAR_RESULT, B_OUTCOME_PLAYER_TELEPORTED, NewMauville_Inside_EventScript_DefeatedVoltorb2
	setflag FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE
	release
	end

NewMauville_Inside_EventScript_DefeatedVoltorb2::
	setflag FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE
	goto Common_EventScript_RemoveStaticPokemon
	end

NewMauville_Inside_EventScript_Voltorb3::
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ENDED, NewMauville_Inside_EventScript_Voltorb3Vanilla
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ARMED, NewMauville_Inside_EventScript_TalkSurge3
NewMauville_Inside_EventScript_Voltorb3Vanilla:
	lock
	faceplayer
	setwildbattle SPECIES_VOLTORB, 25
	waitse
	playmoncry SPECIES_VOLTORB, CRY_MODE_ENCOUNTER
	delay 40
	waitmoncry
	setflag FLAG_SYS_CTRL_OBJ_DELETE
	dowildbattle
	clearflag FLAG_SYS_CTRL_OBJ_DELETE
	specialvar VAR_RESULT, GetBattleOutcome
	goto_if_eq VAR_RESULT, B_OUTCOME_WON, NewMauville_Inside_EventScript_DefeatedVoltorb3
	goto_if_eq VAR_RESULT, B_OUTCOME_RAN, NewMauville_Inside_EventScript_DefeatedVoltorb3
	goto_if_eq VAR_RESULT, B_OUTCOME_PLAYER_TELEPORTED, NewMauville_Inside_EventScript_DefeatedVoltorb3
	setflag FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE
	release
	end

NewMauville_Inside_EventScript_DefeatedVoltorb3::
	setflag FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE
	goto Common_EventScript_RemoveStaticPokemon
	end

@ ---------------------------------------------------------------------------
@ v3.19 "Blackout" (C418). After the credits the generator surges again: the
@ tunnels go dark (flash 4), the three Voltorb balls re-arm as Lv62 ELECTRODE
@ that know only EXPLOSION, and each surge survived brightens one step.
@ The red switch ends it with the only line of text.
@ ---------------------------------------------------------------------------

NewMauville_Inside_EventScript_BlackoutSetup::
	setvar VAR_TEMP_3, 1
	setvar VAR_TEMP_4, 1
	setvar VAR_TEMP_5, 1
	setvar VAR_TEMP_6, 1
	setvar VAR_TEMP_7, 1
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ENDED, Common_EventScript_NopReturn
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ARMED, NewMauville_Inside_EventScript_BlackoutArmedSetup
	goto_if_unset FLAG_SYS_GAME_CLEAR, Common_EventScript_NopReturn
	goto_if_ne VAR_NEW_MAUVILLE_STATE, 2, Common_EventScript_NopReturn
	goto_if_unset FLAG_GOT_TM_THUNDERBOLT_FROM_WATTSON, Common_EventScript_NopReturn
	setflag FLAG_MAUVILLE_BLACKOUT_ARMED
	clearflag FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE
	clearflag FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE
	clearflag FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE
NewMauville_Inside_EventScript_BlackoutArmedSetup::
	call_if_unset FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE, NewMauville_Inside_EventScript_ArmSurge1
	call_if_unset FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE, NewMauville_Inside_EventScript_ArmSurge2
	call_if_unset FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE, NewMauville_Inside_EventScript_ArmSurge3
	setvar VAR_TEMP_6, 0
	@ 4 = darkest; each surge already survived is one step brighter (3, 2, 1)
	setvar VAR_0x8000, 4
	call_if_set FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE, NewMauville_Inside_EventScript_OneStepBrighter
	call_if_set FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE, NewMauville_Inside_EventScript_OneStepBrighter
	call_if_set FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE, NewMauville_Inside_EventScript_OneStepBrighter
	setflashlevel VAR_0x8000
	@ The omen plays only while at least one ball is still armed
	call_if_ne VAR_0x8000, 1, NewMauville_Inside_EventScript_ArmOmen
	return

NewMauville_Inside_EventScript_ArmSurge1::
	setvar VAR_TEMP_3, 0
	return

NewMauville_Inside_EventScript_ArmSurge2::
	setvar VAR_TEMP_4, 0
	return

NewMauville_Inside_EventScript_ArmSurge3::
	setvar VAR_TEMP_5, 0
	return

NewMauville_Inside_EventScript_OneStepBrighter::
	subvar VAR_0x8000, 1
	return

NewMauville_Inside_EventScript_ArmOmen::
	setvar VAR_TEMP_7, 0
	return

NewMauville_Inside_EventScript_BlackoutOmen::
	setvar VAR_TEMP_7, 1
	lockall
	setvar VAR_0x8004, 1
	setvar VAR_0x8005, 1
	setvar VAR_0x8006, 4
	setvar VAR_0x8007, 3
	special ShakeCamera
	waitstate
	@ ShakeCamera plays SE_M_STRENGTH (priority 4), which would block SE_THUNDER (priority 3)
	waitse
	playse SE_THUNDER
	waitse
	playmoncry SPECIES_ELECTRODE, CRY_MODE_ENCOUNTER
	waitmoncry
	releaseall
	end

@ Trigger rings: each tile two steps from a ball rolls the ball one step toward the player
NewMauville_Inside_EventScript_SurgeB1_25_16::
	setvar VAR_TEMP_3, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_1
	setvar VAR_0x8008, DIR_NORTH
	setvar VAR_0x8009, DIR_SOUTH
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB1_23_18::
	setvar VAR_TEMP_3, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_1
	setvar VAR_0x8008, DIR_WEST
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB1_24_17::
	setvar VAR_TEMP_3, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_1
	setvar VAR_0x8008, DIR_NORTH
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB1_24_19::
	setvar VAR_TEMP_3, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_1
	setvar VAR_0x8008, DIR_SOUTH
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB2_4_11::
	setvar VAR_TEMP_4, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_2
	setvar VAR_0x8008, DIR_WEST
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB2_5_10::
	setvar VAR_TEMP_4, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_2
	setvar VAR_0x8008, DIR_NORTH
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB2_7_10::
	setvar VAR_TEMP_4, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_2
	setvar VAR_0x8008, DIR_NORTH
	setvar VAR_0x8009, DIR_WEST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB2_5_12::
	setvar VAR_TEMP_4, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_2
	setvar VAR_0x8008, DIR_SOUTH
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB2_7_12::
	setvar VAR_TEMP_4, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_2
	setvar VAR_0x8008, DIR_SOUTH
	setvar VAR_0x8009, DIR_WEST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB3_15_10::
	setvar VAR_TEMP_5, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_3
	setvar VAR_0x8008, DIR_EAST
	setvar VAR_0x8009, DIR_WEST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB3_12_9::
	setvar VAR_TEMP_5, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_3
	setvar VAR_0x8008, DIR_NORTH
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB3_14_9::
	setvar VAR_TEMP_5, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_3
	setvar VAR_0x8008, DIR_NORTH
	setvar VAR_0x8009, DIR_WEST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB3_12_11::
	setvar VAR_TEMP_5, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_3
	setvar VAR_0x8008, DIR_SOUTH
	setvar VAR_0x8009, DIR_EAST
	goto NewMauville_Inside_EventScript_Surge

NewMauville_Inside_EventScript_SurgeB3_14_11::
	setvar VAR_TEMP_5, 1
	setvar VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_3
	setvar VAR_0x8008, DIR_SOUTH
	setvar VAR_0x8009, DIR_WEST
	goto NewMauville_Inside_EventScript_Surge

@ VAR_LAST_TALKED = the ball's local id, VAR_0x8008 = roll direction, VAR_0x8009 = player facing
NewMauville_Inside_EventScript_Surge::
	lockall
	goto_if_eq VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_1, NewMauville_Inside_EventScript_SurgeCheck1
	goto_if_eq VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_2, NewMauville_Inside_EventScript_SurgeCheck2
	goto NewMauville_Inside_EventScript_SurgeCheck3

NewMauville_Inside_EventScript_SurgeCheck1::
	goto_if_set FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE, NewMauville_Inside_EventScript_SurgeEnd
	goto NewMauville_Inside_EventScript_SurgeRoll

NewMauville_Inside_EventScript_SurgeCheck2::
	goto_if_set FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE, NewMauville_Inside_EventScript_SurgeEnd
	goto NewMauville_Inside_EventScript_SurgeRoll

NewMauville_Inside_EventScript_SurgeCheck3::
	goto_if_set FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE, NewMauville_Inside_EventScript_SurgeEnd
	goto NewMauville_Inside_EventScript_SurgeRoll

NewMauville_Inside_EventScript_SurgeEnd::
	releaseall
	end

NewMauville_Inside_EventScript_SurgeRoll::
	setvar VAR_0x8004, 2
	setvar VAR_0x8005, 2
	setvar VAR_0x8006, 6
	setvar VAR_0x8007, 3
	special ShakeCamera
	waitstate
	@ ShakeCamera plays SE_M_STRENGTH (priority 4), which would block SE_THUNDER (priority 3)
	waitse
	playse SE_THUNDER
	waitse
	fadescreen FADE_TO_WHITE
	fadescreen FADE_FROM_WHITE
	playmoncry SPECIES_ELECTRODE, CRY_MODE_ENCOUNTER
	waitmoncry
	call_if_eq VAR_0x8008, DIR_NORTH, NewMauville_Inside_EventScript_RollUp
	call_if_eq VAR_0x8008, DIR_SOUTH, NewMauville_Inside_EventScript_RollDown
	call_if_eq VAR_0x8008, DIR_WEST, NewMauville_Inside_EventScript_RollLeft
	call_if_eq VAR_0x8008, DIR_EAST, NewMauville_Inside_EventScript_RollRight
	call_if_eq VAR_0x8009, DIR_NORTH, NewMauville_Inside_EventScript_PlayerFaceUp
	call_if_eq VAR_0x8009, DIR_SOUTH, NewMauville_Inside_EventScript_PlayerFaceDown
	call_if_eq VAR_0x8009, DIR_WEST, NewMauville_Inside_EventScript_PlayerFaceLeft
	call_if_eq VAR_0x8009, DIR_EAST, NewMauville_Inside_EventScript_PlayerFaceRight
	waitmovement 0
	waitmovement VAR_LAST_TALKED
	goto NewMauville_Inside_EventScript_SurgeBattle

NewMauville_Inside_EventScript_RollUp::
	applymovement VAR_LAST_TALKED, NewMauville_Inside_Movement_RollUp
	return

NewMauville_Inside_EventScript_RollDown::
	applymovement VAR_LAST_TALKED, NewMauville_Inside_Movement_RollDown
	return

NewMauville_Inside_EventScript_RollLeft::
	applymovement VAR_LAST_TALKED, NewMauville_Inside_Movement_RollLeft
	return

NewMauville_Inside_EventScript_RollRight::
	applymovement VAR_LAST_TALKED, NewMauville_Inside_Movement_RollRight
	return

NewMauville_Inside_EventScript_PlayerFaceUp::
	applymovement OBJ_EVENT_ID_PLAYER, Common_Movement_FaceUp
	return

NewMauville_Inside_EventScript_PlayerFaceDown::
	applymovement OBJ_EVENT_ID_PLAYER, Common_Movement_FaceDown
	return

NewMauville_Inside_EventScript_PlayerFaceLeft::
	applymovement OBJ_EVENT_ID_PLAYER, Common_Movement_FaceLeft
	return

NewMauville_Inside_EventScript_PlayerFaceRight::
	applymovement OBJ_EVENT_ID_PLAYER, Common_Movement_FaceRight
	return

@ Talking to an armed ball: the same battle, without the shake, thunder or white flash
NewMauville_Inside_EventScript_TalkSurge1::
	setvar VAR_TEMP_3, 1
	goto NewMauville_Inside_EventScript_TalkSurge

NewMauville_Inside_EventScript_TalkSurge2::
	setvar VAR_TEMP_4, 1
	goto NewMauville_Inside_EventScript_TalkSurge

NewMauville_Inside_EventScript_TalkSurge3::
	setvar VAR_TEMP_5, 1
	goto NewMauville_Inside_EventScript_TalkSurge

NewMauville_Inside_EventScript_TalkSurge::
	lockall
	playmoncry SPECIES_ELECTRODE, CRY_MODE_ENCOUNTER
	waitmoncry
	goto NewMauville_Inside_EventScript_SurgeBattle

@ Every outcome that returns here (won, ran, caught, teleported) survives the surge; LOST/DREW white out
NewMauville_Inside_EventScript_SurgeBattle::
	setwildbattle SPECIES_ELECTRODE, 62
	setvar VAR_0x8004, MOVE_EXPLOSION
	setvar VAR_0x8005, MOVE_NONE
	setvar VAR_0x8006, MOVE_NONE
	setvar VAR_0x8007, MOVE_NONE
	special SetWildMonMoves
	dowildbattle
	call_if_eq VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_1, NewMauville_Inside_EventScript_SurvivedSurge1
	call_if_eq VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_2, NewMauville_Inside_EventScript_SurvivedSurge2
	call_if_eq VAR_LAST_TALKED, LOCALID_NEW_MAUVILLE_VOLTORB_3, NewMauville_Inside_EventScript_SurvivedSurge3
	removeobject VAR_LAST_TALKED
	setvar VAR_0x8000, 0
	call_if_set FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE, NewMauville_Inside_EventScript_CountSurvived
	call_if_set FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE, NewMauville_Inside_EventScript_CountSurvived
	call_if_set FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE, NewMauville_Inside_EventScript_CountSurvived
	call_if_eq VAR_0x8000, 1, NewMauville_Inside_EventScript_BrightenToLevel3
	call_if_eq VAR_0x8000, 2, NewMauville_Inside_EventScript_BrightenToLevel2
	call_if_eq VAR_0x8000, 3, NewMauville_Inside_EventScript_BrightenToLevel1
	releaseall
	end

NewMauville_Inside_EventScript_SurvivedSurge1::
	setflag FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE
	return

NewMauville_Inside_EventScript_SurvivedSurge2::
	setflag FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE
	return

NewMauville_Inside_EventScript_SurvivedSurge3::
	setflag FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE
	return

NewMauville_Inside_EventScript_CountSurvived::
	addvar VAR_0x8000, 1
	return

@ A larger animateflash value is a smaller radius; animateflash does not store the level
NewMauville_Inside_EventScript_BrightenToLevel3::
	playse SE_SWITCH
	animateflash 3
	setflashlevel 3
	return

NewMauville_Inside_EventScript_BrightenToLevel2::
	playse SE_SWITCH
	animateflash 2
	setflashlevel 2
	return

NewMauville_Inside_EventScript_BrightenToLevel1::
	playse SE_SWITCH
	animateflash 1
	setflashlevel 1
	setvar VAR_TEMP_6, 0
	return

@ The quiet ending: no shake, the music fades, the lights come up, one line
NewMauville_Inside_EventScript_BlackoutSwitch::
	setvar VAR_TEMP_6, 1
	goto_if_unset FLAG_MAUVILLE_BLACKOUT_ARMED, NewMauville_Inside_EventScript_BlackoutSwitchEnd
	goto_if_set FLAG_MAUVILLE_BLACKOUT_ENDED, NewMauville_Inside_EventScript_BlackoutSwitchEnd
	goto_if_unset FLAG_DEFEATED_VOLTORB_1_NEW_MAUVILLE, NewMauville_Inside_EventScript_BlackoutSwitchEnd
	goto_if_unset FLAG_DEFEATED_VOLTORB_2_NEW_MAUVILLE, NewMauville_Inside_EventScript_BlackoutSwitchEnd
	goto_if_unset FLAG_DEFEATED_VOLTORB_3_NEW_MAUVILLE, NewMauville_Inside_EventScript_BlackoutSwitchEnd
	lockall
	playse SE_SWITCH
	waitse
	fadeoutbgm 1
	animateflash 0
	setflashlevel 0
	call NewMauville_Inside_EventScript_SetGeneratorOffMetatiles
	setflag FLAG_MAUVILLE_BLACKOUT_ENDED
	delay 60
	msgbox NewMauville_Inside_Text_SomeoneLaughed, MSGBOX_DEFAULT
	closemessage
	fadeinbgm 1
	releaseall
	end

NewMauville_Inside_EventScript_BlackoutSwitchEnd::
	end

NewMauville_Inside_Movement_RollUp:
	walk_fast_up
	step_end

NewMauville_Inside_Movement_RollDown:
	walk_fast_down
	step_end

NewMauville_Inside_Movement_RollLeft:
	walk_fast_left
	step_end

NewMauville_Inside_Movement_RollRight:
	walk_fast_right
	step_end

NewMauville_Inside_Text_GeneratorRadiatingHeat:
	.string "The generator is radiating heat that\n"
	.string "can be felt even at a distance.\p"
	.string "It looks like it should be turned off\n"
	.string "as soon as possible.$"

NewMauville_Inside_Text_GeneratorQuietedDown:
	.string "The generator quieted down.$"

NewMauville_Inside_Text_SteppedOnSwitchGeneratorStopped:
	.string "{PLAYER} stepped on the switch.\p"
	.string "Click…\p"
	.string "… … … … … … … …\n"
	.string "… … … … … … … …\p"
	.string "The generator appears to have\n"
	.string "stopped…$"

NewMauville_Inside_Text_SomeoneLaughed:
	.string "Far above, someone laughed.\pWahahahaha!$"
