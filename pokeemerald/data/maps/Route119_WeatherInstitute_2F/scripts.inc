Route119_WeatherInstitute_2F_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, Route119_WeatherInstitute_2F_OnTransition
	.byte 0

Route119_WeatherInstitute_2F_OnTransition:
	call_if_eq VAR_WEATHER_INSTITUTE_STATE, 0, Route119_WeatherInstitute_2F_EventScript_StormMachinesOn
	call_if_eq VAR_WEATHER_INSTITUTE_STATE, 0, Route119_WeatherInstitute_2F_EventScript_SetScientistPosAquaHere
	call_if_eq VAR_WEATHER_INSTITUTE_STATE, 1, Route119_WeatherInstitute_2F_EventScript_SetScientistPosAquaGone
	call_if_set FLAG_SYS_GAME_CLEAR, Route119_WeatherInstitute_2F_EventScript_SetScientistPosGameClear
	end

@ v3.7 Rain indoors (C381): Aqua's storm machines rain on 2F until Shelly falls
Route119_WeatherInstitute_2F_EventScript_StormMachinesOn::
	setweather WEATHER_RAIN
	return

Route119_WeatherInstitute_2F_EventScript_SetScientistPosAquaHere::
	setobjectxyperm LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST, 1, 6
	setobjectmovementtype LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST, MOVEMENT_TYPE_FACE_RIGHT
	return

Route119_WeatherInstitute_2F_EventScript_SetScientistPosAquaGone::
	setobjectxyperm LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST, 4, 6
	setobjectmovementtype LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST, MOVEMENT_TYPE_FACE_RIGHT
	return

Route119_WeatherInstitute_2F_EventScript_SetScientistPosGameClear::
	setobjectxyperm LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST, 2, 2
	setobjectmovementtype LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST, MOVEMENT_TYPE_FACE_UP
	return

Route119_WeatherInstitute_2F_EventScript_Grunt5::
	trainerbattle_single TRAINER_GRUNT_WEATHER_INST_5, Route119_WeatherInstitute_2F_Text_Grunt5Intro, Route119_WeatherInstitute_2F_Text_Grunt5Defeat
	msgbox Route119_WeatherInstitute_2F_Text_Grunt5PostBattle, MSGBOX_AUTOCLOSE
	end

Route119_WeatherInstitute_2F_EventScript_Grunt2::
	trainerbattle_single TRAINER_GRUNT_WEATHER_INST_2, Route119_WeatherInstitute_2F_Text_Grunt2Intro, Route119_WeatherInstitute_2F_Text_Grunt2Defeat
	msgbox Route119_WeatherInstitute_2F_Text_Grunt2PostBattle, MSGBOX_AUTOCLOSE
	end

Route119_WeatherInstitute_2F_EventScript_Grunt3::
	trainerbattle_single TRAINER_GRUNT_WEATHER_INST_3, Route119_WeatherInstitute_2F_Text_Grunt3Intro, Route119_WeatherInstitute_2F_Text_Grunt3Defeat
	msgbox Route119_WeatherInstitute_2F_Text_Grunt3PostBattle, MSGBOX_AUTOCLOSE
	end

Route119_WeatherInstitute_2F_EventScript_Shelly::
	trainerbattle_single TRAINER_SHELLY_WEATHER_INSTITUTE, Route119_WeatherInstitute_2F_Text_ShellyIntro, Route119_WeatherInstitute_2F_Text_ShellyDefeat, Route119_WeatherInstitute_2F_EventScript_ShellyDefeated
	msgbox Route119_WeatherInstitute_2F_Text_ShellyPostBattle, MSGBOX_AUTOCLOSE
	end

Route119_WeatherInstitute_2F_EventScript_ShellyDefeated::
	playse SE_PC_OFF
	waitse
	setweather WEATHER_NONE
	doweather
	delay 90
	msgbox Route119_WeatherInstitute_2F_Text_ShellyPostBattle, MSGBOX_DEFAULT
	closemessage
	addobject LOCALID_WEATHER_INSTITUTE_2F_GRUNT_3
	applymovement LOCALID_WEATHER_INSTITUTE_2F_GRUNT_3, Route119_WeatherInstitute_2F_Movement_GruntApproachShelly
	applymovement LOCALID_PLAYER, Route119_WeatherInstitute_2F_Movement_ShovePlayerOutOfWay
	waitmovement 0
	msgbox Route119_WeatherInstitute_2F_Text_TeamMagmaJustPassedBy, MSGBOX_DEFAULT
	closemessage
	playse SE_PIN
	applymovement LOCALID_WEATHER_INSTITUTE_2F_SHELLY, Common_Movement_ExclamationMark
	waitmovement 0
	applymovement LOCALID_WEATHER_INSTITUTE_2F_SHELLY, Common_Movement_Delay48
	waitmovement 0
	msgbox Route119_WeatherInstitute_2F_Text_WeHaveToHurryToMtPyre, MSGBOX_DEFAULT
	closemessage
	setvar VAR_WEATHER_INSTITUTE_STATE, 1
	clearflag FLAG_HIDE_WEATHER_INSTITUTE_2F_WORKERS
	fadedefaultbgm
	fadescreen FADE_TO_BLACK
	setflag FLAG_HIDE_ROUTE_119_TEAM_AQUA
	setflag FLAG_HIDE_WEATHER_INSTITUTE_2F_AQUA_GRUNT_M
	removeobject LOCALID_WEATHER_INSTITUTE_2F_GRUNT_1
	removeobject LOCALID_WEATHER_INSTITUTE_2F_GRUNT_2
	removeobject LOCALID_WEATHER_INSTITUTE_2F_SHELLY
	removeobject LOCALID_WEATHER_INSTITUTE_2F_GRUNT_4
	removeobject LOCALID_WEATHER_INSTITUTE_2F_GRUNT_3
	applymovement LOCALID_PLAYER, Route119_WeatherInstitute_2F_Movement_PlayerReturnToPosition
	waitmovement 0
	fadescreen FADE_FROM_BLACK
	applymovement LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST, Route119_WeatherInstitute_2F_Movement_ScientistApproachPlayer
	waitmovement 0
	copyobjectxytoperm LOCALID_WEATHER_INSTITUTE_2F_SCIENTIST
	goto Route119_WeatherInstitute_2F_EventScript_ReceiveCastform
	end

Route119_WeatherInstitute_2F_EventScript_ReceiveCastform::
	msgbox Route119_WeatherInstitute_2F_Text_ThanksPleaseTakePokemon, MSGBOX_DEFAULT
	setvar VAR_TEMP_TRANSFERRED_SPECIES, SPECIES_CASTFORM
	givemon SPECIES_CASTFORM, 25, ITEM_MYSTIC_WATER
	goto_if_eq VAR_RESULT, MON_GIVEN_TO_PARTY, Route119_WeatherInstitute_2F_EventScript_ReceiveCastformParty
	goto_if_eq VAR_RESULT, MON_GIVEN_TO_PC, Route119_WeatherInstitute_2F_EventScript_ReceiveCastformPC
	goto Common_EventScript_NoMoreRoomForPokemon
	end

Route119_WeatherInstitute_2F_EventScript_ReceiveCastformParty::
	call Route119_WeatherInstitute_2F_EventScript_ReceivedCastformFanfare
	msgbox gText_NicknameThisPokemon, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Route119_WeatherInstitute_2F_EventScript_ExplainCastform
	call Common_EventScript_GetGiftMonPartySlot
	call Common_EventScript_NameReceivedPartyMon
	goto Route119_WeatherInstitute_2F_EventScript_ExplainCastform
	end

Route119_WeatherInstitute_2F_EventScript_ReceiveCastformPC::
	call Route119_WeatherInstitute_2F_EventScript_ReceivedCastformFanfare
	msgbox gText_NicknameThisPokemon, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Route119_WeatherInstitute_2F_EventScript_SendCastformToPC
	call Common_EventScript_NameReceivedBoxMon
	goto Route119_WeatherInstitute_2F_EventScript_SendCastformToPC
	end

Route119_WeatherInstitute_2F_EventScript_SendCastformToPC::
	call Common_EventScript_TransferredToPC
	goto Route119_WeatherInstitute_2F_EventScript_ExplainCastform
	end

Route119_WeatherInstitute_2F_EventScript_ReceivedCastformFanfare::
	playfanfare MUS_OBTAIN_ITEM
	message Route119_WeatherInstitute_2F_Text_PlayerReceivedCastform
	waitmessage
	waitfanfare
	bufferspeciesname STR_VAR_1, SPECIES_CASTFORM
	return

Route119_WeatherInstitute_2F_EventScript_ExplainCastform::
	msgbox Route119_WeatherInstitute_2F_Text_PokemonChangesWithWeather, MSGBOX_DEFAULT
	setflag FLAG_RECEIVED_CASTFORM
	release
	end

Route119_WeatherInstitute_2F_EventScript_ScientistMentionWeather::
	goto_if_set FLAG_SYS_GAME_CLEAR, Route119_WeatherInstitute_2F_EventScript_TryStartAbnormalWeather
	msgbox Route119_WeatherInstitute_2F_Text_ChangingWeatherRidiculous, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_EventScript_TryStartAbnormalWeather::
	setvar VAR_0x8004, 0
	call_if_set FLAG_DEFEATED_KYOGRE, Route119_WeatherInstitute_2F_EventScript_LegendaryDefeated
	call_if_set FLAG_DEFEATED_GROUDON, Route119_WeatherInstitute_2F_EventScript_LegendaryDefeated
	goto_if_eq VAR_0x8004, 2, Route119_WeatherInstitute_2F_EventScript_NoAbnormalWeather  @ Both defeated
	call_if_unset FLAG_TEMP_2, Route119_WeatherInstitute_2F_EventScript_CreateAbnormalWeather
	specialvar VAR_RESULT, GetAbnormalWeatherMapNameAndType
	goto_if_eq VAR_RESULT, 1, Route119_WeatherInstitute_2F_EventScript_KyogreWeather
	msgbox Route119_WeatherInstitute_2F_Text_GroudonWeather, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_EventScript_KyogreWeather::
	msgbox Route119_WeatherInstitute_2F_Text_KyogreWeather, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_EventScript_CreateAbnormalWeather::
	special CreateAbnormalWeatherEvent
	setflag FLAG_TEMP_2
	return

Route119_WeatherInstitute_2F_EventScript_LegendaryDefeated::
	addvar VAR_0x8004, 1
	return

Route119_WeatherInstitute_2F_EventScript_NoAbnormalWeather::
	msgbox Route119_WeatherInstitute_2F_Text_NoAbnormalWeather, MSGBOX_DEFAULT
	release
	end

@ C425 saga: once Birch sends the player to TERRA CAVE, always open a Terra site, whatever the vanilla
@ Groudon/Kyogre state is. Falls back to the normal talk once Primal Groudon is caught or beaten.
Route119_WeatherInstitute_2F_EventScript_TryPrimalTerraWeather::
	goto_if_set FLAG_CAUGHT_PRIMAL_GROUDON, Common_EventScript_NopReturn
	goto_if_set FLAG_DEFEATED_PRIMAL_GROUDON, Common_EventScript_NopReturn
	goto Route119_WeatherInstitute_2F_EventScript_PrimalTerraWeather

Route119_WeatherInstitute_2F_EventScript_PrimalTerraWeather::
	goto_if_eq VAR_ABNORMAL_WEATHER_LOCATION, ABNORMAL_WEATHER_NONE, Route119_WeatherInstitute_2F_EventScript_SetPrimalTerraSite
	goto_if_ge VAR_ABNORMAL_WEATHER_LOCATION, MARINE_CAVE_LOCATIONS_START, Route119_WeatherInstitute_2F_EventScript_SetPrimalTerraSite
	goto Route119_WeatherInstitute_2F_EventScript_PrimalTerraMessage

@ ROUTE 114 SOUTH (mouth 6,46): reached on foot from FALLARBOR (77 steps, map_reach); 114 NORTH (7,4) is not
Route119_WeatherInstitute_2F_EventScript_SetPrimalTerraSite::
	setvar VAR_ABNORMAL_WEATHER_LOCATION, ABNORMAL_WEATHER_ROUTE_114_SOUTH
	setvar VAR_ABNORMAL_WEATHER_STEP_COUNTER, 0
	setvar VAR_SHOULD_END_ABNORMAL_WEATHER, 0
Route119_WeatherInstitute_2F_EventScript_PrimalTerraMessage::
	specialvar VAR_RESULT, GetAbnormalWeatherMapNameAndType
	msgbox Route119_WeatherInstitute_2F_Text_GroudonWeather, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_Movement_GruntApproachShelly:
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	walk_fast_left
	step_end

Route119_WeatherInstitute_2F_Movement_ShovePlayerOutOfWay:
	delay_16
	delay_16
	delay_16
	delay_16
	delay_16
	ride_water_current_up
	walk_in_place_faster_down
	step_end

Route119_WeatherInstitute_2F_Movement_PlayerReturnToPosition:
	slide_down
	walk_in_place_faster_left
	step_end

Route119_WeatherInstitute_2F_Movement_ScientistApproachPlayer:
	walk_right
	walk_right
	walk_right
	step_end

Route119_WeatherInstitute_2F_EventScript_WeatherScientist::
	lock
	faceplayer
	@ C425 saga: once Birch sends the player to TERRA CAVE, this scientist names its site (ahead of the quests,
	@ which all end the script first, so the vanilla TryStartAbnormalWeather is never reached after the credits)
	call_if_set FLAG_ALL_SIGNS_REPORTED, Route119_WeatherInstitute_2F_EventScript_TryPrimalTerraWeather
	@ v1.8 Quest states (highest priority after the C425 saga gate)
	goto_if_set FLAG_QUEST_HARTLEY_COMPLETE, Route119_WeatherInstitute_2F_EventScript_HartleyQuestDone
	goto_if_set FLAG_QUEST_HARTLEY_STARTED, Route119_WeatherInstitute_2F_EventScript_HartleyQuestReminder
	@ Existing saga checks
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, WeatherInstitute_EventScript_ScientistSkyGuardianDone
	goto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, WeatherInstitute_EventScript_ScientistSkyGuardianDone
	goto_if_set FLAG_SKY_GUARDIAN_QUEST_ACTIVE, Route119_WeatherInstitute_2F_EventScript_ScientistSkyAnomaly
	goto_if_set FLAG_BIRCH_QUEST_WEATHER, Route119_WeatherInstitute_2F_EventScript_ScientistPostQuest
	goto_if_set FLAG_BIRCH_QUEST_STARTED, Route119_WeatherInstitute_2F_EventScript_ScientistQuestActive
	@ v1.8 Quest offer (post-E4)
	goto_if_set FLAG_SYS_GAME_CLEAR, Route119_WeatherInstitute_2F_EventScript_HartleyQuestOffer
	goto_if_set FLAG_RECEIVED_CASTFORM, Route119_WeatherInstitute_2F_EventScript_ScientistMentionWeather
	goto Route119_WeatherInstitute_2F_EventScript_ReceiveCastform
	end

Route119_WeatherInstitute_2F_Text_Grunt2Intro:
	.string "The INSTITUTE created a type of\n"
	.string "POKéMON that has something to do with\l"
	.string "the weather. We're here to take them!$"

Route119_WeatherInstitute_2F_Text_Grunt2Defeat:
	.string "Our plan's being spoiled by a kid?$"

Route119_WeatherInstitute_2F_Text_Grunt2PostBattle:
	.string "If the POKéMON they made here can\n"
	.string "control the weather freely, then we of\l"
	.string "TEAM AQUA definitely need it!$"

Route119_WeatherInstitute_2F_Text_Grunt3Intro:
	.string "We're TEAM AQUA!\n"
	.string "We appear wherever anything rare is\l"
	.string "found!$"

Route119_WeatherInstitute_2F_Text_Grunt3Defeat:
	.string "You got me!$"

Route119_WeatherInstitute_2F_Text_Grunt3PostBattle:
	.string "You don't have any idea what we of\n"
	.string "TEAM AQUA are working towards!\l"
	.string "You stay out of our way!$"

Route119_WeatherInstitute_2F_Text_Grunt5Intro:
	.string "Don't tell me you're looking for that\n"
	.string "weather POKéMON, too?\p"
	.string "That's a no-no!\n"
	.string "We were here to get it first!$"

Route119_WeatherInstitute_2F_Text_Grunt5Defeat:
	.string "Oh, will you look at my POKéMON?$"

Route119_WeatherInstitute_2F_Text_Grunt5PostBattle:
	.string "Humph, so what?\n"
	.string "What we want…\p"
	.string "What we really want isn't here…\n"
	.string "Ihihihihi…$"

Route119_WeatherInstitute_2F_Text_ShellyIntro:
	.string "Ahahahaha!\p"
	.string "You're going to meddle in TEAM AQUA's\n"
	.string "affairs?\p"
	.string "You're either absolutely fearless,\n"
	.string "simply ignorant, or both!\p"
	.string "You're so cute, you're disgusting!\n"
	.string "I'll put you down, kiddy!\p"
	.string "Like the rain in here?\n"
	.string "It's on our side, not yours.$"

Route119_WeatherInstitute_2F_Text_ShellyDefeat:
	.string "Ahahahaha!\n"
	.string "You're disgustingly strong!$"

Route119_WeatherInstitute_2F_Text_ShellyPostBattle:
	.string "It's bad enough to have TEAM MAGMA\n"
	.string "blunder about, but now there's you!\p"
	.string "What makes you want to sniff around\n"
	.string "in our business, anyway?$"

Route119_WeatherInstitute_2F_Text_TeamMagmaJustPassedBy:
	.string "We have a situation here!\p"
	.string "A TEAM MAGMA mob just passed\n"
	.string "the WEATHER INSTITUTE.\p"
	.string "They appear to be headed for\n"
	.string "MT. PYRE!$"

Route119_WeatherInstitute_2F_Text_WeHaveToHurryToMtPyre:
	.string "What?!\p"
	.string "We can't waste any more time here!\n"
	.string "We have to hurry to MT. PYRE, too!\p"
	.string "Ahahahaha!\n"
	.string "TEAM MAGMA, just you wait!$"

Route119_WeatherInstitute_2F_Text_ThanksPleaseTakePokemon:
	.string "Thanks!\n"
	.string "Thanks to you, we're safe!\p"
	.string "It might be an odd way of thanking you,\n"
	.string "but take this POKéMON.$"

@ Unused
Route119_WeatherInstitute_2F_Text_NoRoomForPokemon:
	.string "Hm? You don't seem to have any room\n"
	.string "for this POKéMON.$"

Route119_WeatherInstitute_2F_Text_PlayerReceivedCastform:
	.string "{PLAYER} received CASTFORM!$"

Route119_WeatherInstitute_2F_Text_PokemonChangesWithWeather:
	.string "That POKéMON changes shape according\n"
	.string "to the weather conditions.\p"
	.string "There're plenty of them in the\n"
	.string "INSTITUTE--go ahead and take it.$"

Route119_WeatherInstitute_2F_Text_ChangingWeatherRidiculous:
	.string "I've been researching rain for many\n"
	.string "years, but it's ridiculous to think that\l"
	.string "humans can freely change the weather.$"

Route119_WeatherInstitute_2F_Text_GroudonWeather:
	.string "I track weather patterns over\n"
	.string "the HOENN region.\p"
	.string "Presently, a drought has been recorded\n"
	.string "in {STR_VAR_1}.\p"
	.string "Could that mean, somewhere near\n"
	.string "{STR_VAR_1}…$"

Route119_WeatherInstitute_2F_Text_KyogreWeather:
	.string "I track weather patterns over\n"
	.string "the HOENN region.\p"
	.string "Presently, heavy rainfall has been\n"
	.string "recorded over {STR_VAR_1}.\p"
	.string "Could that mean, somewhere near\n"
	.string "{STR_VAR_1}…$"

Route119_WeatherInstitute_2F_Text_NoAbnormalWeather:
	.string "Abnormal weather conditions are\n"
	.string "no longer being reported.\p"
	.string "The occasional rainfall is a blessing,\n"
	.string "really.$"

@ Pokemon Migration Research Quest
Route119_WeatherInstitute_2F_EventScript_ScientistQuestActive::
	msgbox Route119_WeatherInstitute_2F_Text_ScientistQuestActive, MSGBOX_DEFAULT
	giveitem ITEM_LEFTOVERS
	setflag FLAG_BIRCH_QUEST_WEATHER
	release
	end

Route119_WeatherInstitute_2F_EventScript_ScientistPostQuest::
	msgbox Route119_WeatherInstitute_2F_Text_ScientistPostQuest, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_Text_ScientistQuestActive:
	.string "Oh! You are working with\n"
	.string "PROF. BIRCH on the migration?\p"
	.string "Our atmospheric sensors\n"
	.string "detected something strange.\p"
	.string "An electromagnetic pulse\n"
	.string "from deep underground.\l"
	.string "Very low frequency.\p"
	.string "It correlates with the\n"
	.string "migration waves. Each pulse\l"
	.string "draws more species toward\l"
	.string "HOENN.\p"
	.string "The signal is strongest\n"
	.string "toward the northwest.\l"
	.string "Near METEOR FALLS.\p"
	.string "Here, take this data for\n"
	.string "the PROFESSOR.\p"
	.string "A POKeMON left this in the\n"
	.string "instrument room during the\l"
	.string "Second Wave. You should\l"
	.string "have it.$"

Route119_WeatherInstitute_2F_Text_ScientistPostQuest:
	.string "The electromagnetic pulses\n"
	.string "are still coming. Regular\l"
	.string "intervals, like a heartbeat.\p"
	.string "Whatever is generating them\n"
	.string "has been at it for a very\l"
	.string "long time.$"

@ =============================================
@ v7.0 Sky Guardian -- Atmospheric flavor
@ =============================================

Route119_WeatherInstitute_2F_EventScript_ScientistSkyAnomaly::
	msgbox Route119_WeatherInstitute_2F_Text_SkyAnomaly, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_Text_SkyAnomaly:
	.string "Our weather satellites are\n"
	.string "picking up anomalous readings\l"
	.string "in the upper atmosphere.\p"
	.string "The patterns do not match\n"
	.string "anything in our database.\p"
	.string "It is as if something massive\n"
	.string "is generating its own weather\l"
	.string "system...$"

@ =============================================
@ v7.0 Sky Guardian Act 3 -- Weather Institute
@ =============================================

WeatherInstitute_EventScript_ScientistSkyGuardianDone::
	lock
	faceplayer
	msgbox WeatherInstitute_Text_ScientistSkyGuardianDone, MSGBOX_DEFAULT
	release
	end

WeatherInstitute_Text_ScientistSkyGuardianDone:
	.string "Our instruments are reading the\n"
	.string "clearest data in years!\p"
	.string "The pressure, wind patterns,\n"
	.string "humidity... everything has\l"
	.string "stabilized beautifully.\p"
	.string "We owe you a debt of gratitude.\n"
	.string "The skies of HOENN are at peace.$"

@ =============================================
@ v1.8 Quest 2: Hartley's Field Report (C192)
@ =============================================

Route119_WeatherInstitute_2F_EventScript_HartleyQuestOffer::
	lock
	faceplayer
	msgbox Route119_WeatherInstitute_2F_Text_HartleyQuestOffer, MSGBOX_DEFAULT
	setflag FLAG_QUEST_HARTLEY_STARTED
	release
	end

Route119_WeatherInstitute_2F_EventScript_HartleyQuestReminder::
	lock
	faceplayer
	goto_if_unset FLAG_QUEST_HARTLEY_SITE1, Route119_WeatherInstitute_2F_EventScript_HartleyStillWorking
	goto_if_unset FLAG_QUEST_HARTLEY_SITE2, Route119_WeatherInstitute_2F_EventScript_HartleyStillWorking
	goto_if_unset FLAG_QUEST_HARTLEY_SITE3, Route119_WeatherInstitute_2F_EventScript_HartleyStillWorking
	goto Route119_WeatherInstitute_2F_EventScript_HartleyReturn
	end

Route119_WeatherInstitute_2F_EventScript_HartleyStillWorking::
	msgbox Route119_WeatherInstitute_2F_Text_HartleyQuestReminder, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_EventScript_HartleyReturn::
	msgbox Route119_WeatherInstitute_2F_Text_HartleyReturn, MSGBOX_DEFAULT
	msgbox Route119_WeatherInstitute_2F_Text_HartleyEncounterSetup, MSGBOX_DEFAULT
	closemessage
	playse SE_PIN
	waitse
	setwildbattle SPECIES_GROWLITHE_HOENN, 40, ITEM_NEVER_MELT_ICE
	special BattleSetup_StartLegendaryBattle
	waitstate
	setflag FLAG_QUEST_HARTLEY_COMPLETE
	msgbox Route119_WeatherInstitute_2F_Text_HartleyReturnClose, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_EventScript_HartleyQuestDone::
	lock
	faceplayer
	@ C426 (425b): after Hartley's report the scientist goes back to vanilla abnormal-weather tracking (lost since C192),
	@ except while the PRIMAL STIRRING still waits on KYOGRE: no MARINE CAVE (a second KYOGRE) until it is settled
	goto_if_unset FLAG_ALL_SIGNS_REPORTED, Route119_WeatherInstitute_2F_EventScript_TryStartAbnormalWeather
	goto_if_set FLAG_CAUGHT_PRIMAL_KYOGRE, Route119_WeatherInstitute_2F_EventScript_TryStartAbnormalWeather
	goto_if_set FLAG_DEFEATED_PRIMAL_KYOGRE, Route119_WeatherInstitute_2F_EventScript_TryStartAbnormalWeather
	msgbox Route119_WeatherInstitute_2F_Text_HartleyQuestDone, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_2F_Text_HartleyQuestOffer:
	.string "Oh! The Champion. Good.\n"
	.string "Good. I need someone who'll\l"
	.string "actually listen.\p"
	.string "My colleagues think the\n"
	.string "weather anomalies resolved\l"
	.string "when the PRIMAL STIRRING\l"
	.string "ended. They're wrong.\p"
	.string "ROUTES 111, 119, 125…\n"
	.string "the weather patterns that\l"
	.string "formed during the migration\l"
	.string "are still there. Permanent.\p"
	.string "I filed a report. They called\n"
	.string "it 'instrument drift.'\l"
	.string "DRIFT!\l"
	.string "I calibrated those instruments\l"
	.string "myself!\p"
	.string "I heard the PACIFIDLOG ELDER\n"
	.string "is seeing strange changes in\l"
	.string "the ocean too. It's not just\l"
	.string "weather -- it's everything.\p"
	.string "I need ground-truth readings\n"
	.string "from three sites. Would you\l"
	.string "visit them and confirm what\l"
	.string "I already know?$"

Route119_WeatherInstitute_2F_Text_HartleyQuestReminder:
	.string "Three sites: ROUTE 111's\n"
	.string "sandstorm, ROUTE 119's rain,\l"
	.string "and ROUTE 125's hail.\p"
	.string "Talk to the researchers I\n"
	.string "posted at each one. They'll\l"
	.string "have readings for you.$"

Route119_WeatherInstitute_2F_Text_HartleyQuestDone:
	.string "The field report is published.\n"
	.string "Three divergent ecosystems.\p"
	.string "No one believed it at first.\n"
	.string "But the data doesn't lie.\p"
	.string "HOENN is becoming something new.$"

Route119_WeatherInstitute_2F_Text_HartleyReturn:
	.string "You're back! All three sites?\n"
	.string "Let me see those readings...\p"
	.string "...\p"
	.string "This can't be right.\p"
	.string "The sandstorm stabilized.\n"
	.string "The rain intensified.\l"
	.string "The hail is pulsing.\p"
	.string "Three sites, three completely\n"
	.string "different trajectories.\p"
	.string "This isn't residual energy from\n"
	.string "the migration. These weather\l"
	.string "systems are diverging.\p"
	.string "I thought the weather would\n"
	.string "revert. I was wrong.\p"
	.string "HOENN isn't recovering.\n"
	.string "It's adapting.\p"
	.string "And if the weather adapted...\n"
	.string "what about the POKéMON in it?$"

Route119_WeatherInstitute_2F_Text_HartleyEncounterSetup:
	.string "Wait. Do you hear that?\n"
	.string "Outside, in the rain...\p"
	.string "That bark. I have never heard\n"
	.string "anything like it on this route.\p"
	.string "Go. Go now. If a POKeMON\n"
	.string "really did adapt to the rain,\l"
	.string "this is your chance to prove it.$"

Route119_WeatherInstitute_2F_Text_HartleyReturnClose:
	.string "You caught it! A GROWLITHE\n"
	.string "adapted to the rain!\p"
	.string "Champion, I need to think about\n"
	.string "what this means. But thank you.\l"
	.string "This changes everything.$"

