@ fixture: {"rule":"Q2c","expect":"pass","step":"birch-all-signs","entry":"BirchLab_EventScript_MigrationComplete","case":{"note":"hof-respawn, then caught","set":["FLAG_CAUGHT_HO_OH"],"unset":["FLAG_DEFEATED_HO_OH"]}}
@ C432 Q2c (journey: beat HO-OH, Hall of Fame, catch the returned HO-OH). The Hall of Fame clears FLAG_DEFEATED_HO_OH
@ (hall_of_fame.inc) so HO-OH returns; this player then caught it mid-saga. The current dispatch (copied from
@ data/maps/LittlerootTown_ProfessorBirchsLab/scripts.inc, C432) must still send them on: STIRRING is read first,
@ never HoOhCaught again. Must PASS Q1 under that state. Code labels only; entry is the called label.
BirchLab_EventScript_MigrationComplete::
	lock
	faceplayer
	@ C429: a beaten HO-OH counts too. Once the Primal saga has started Birch never falls back to the
	@ HO-OH reminder (the Hall of Fame clears FLAG_DEFEATED_HO_OH so HO-OH can return)
	goto_if_set FLAG_PRIMAL_STIRRING_STARTED, BirchLab_EventScript_PrimalProgress
	goto_if_set FLAG_CAUGHT_HO_OH, BirchLab_EventScript_HoOhCaught
	goto_if_set FLAG_DEFEATED_HO_OH, BirchLab_EventScript_HoOhDefeated
	goto_if_set FLAG_LEGENDS_AWAKENED, BirchLab_EventScript_ClimaxReminder
	goto_if_set FLAG_BEAST_SUICUNE_DONE, BirchLab_EventScript_AllBeastsDone
	special IsRoamerActive
	goto_if_eq VAR_RESULT, TRUE, BirchLab_EventScript_BeastActive
	goto_if_set FLAG_BEAST_RAIKOU_DONE, BirchLab_EventScript_NextBeastArrived
	@ First trigger - cinematic scene
	msgbox BirchLab_Text_BeastTrigger1, MSGBOX_DEFAULT
	setvar VAR_0x8004, 1
	setvar VAR_0x8005, 2
	setvar VAR_0x8006, 6
	setvar VAR_0x8007, 4
	special ShakeCamera
	waitstate
	msgbox BirchLab_Text_BeastTrigger2, MSGBOX_DEFAULT
	msgbox BirchLab_Text_BeastTrigger3, MSGBOX_DEFAULT
	special InitNextBeast
	playmoncry SPECIES_RAIKOU, CRY_MODE_ENCOUNTER
	waitmoncry
	msgbox BirchLab_Text_BeastTrigger4, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_NextBeastArrived::
	msgbox BirchLab_Text_NextBeast, MSGBOX_DEFAULT
	special InitNextBeast
	msgbox BirchLab_Text_NextBeastGo, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_BeastActive::
	msgbox BirchLab_Text_BeastStillOut, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_AllBeastsDone::
	msgbox BirchLab_Text_AllBeastsDoneIntro, MSGBOX_DEFAULT
	setvar VAR_0x8004, 1
	setvar VAR_0x8005, 2
	setvar VAR_0x8006, 6
	setvar VAR_0x8007, 4
	special ShakeCamera
	waitstate
	playse SE_M_EXPLOSION
	waitse
	delay 40
	msgbox BirchLab_Text_BirchRevelation1, MSGBOX_DEFAULT
	playmoncry SPECIES_HO_OH, CRY_MODE_ENCOUNTER
	waitmoncry
	delay 20
	msgbox BirchLab_Text_BirchRevelation2, MSGBOX_DEFAULT
	setflag FLAG_LEGENDS_AWAKENED
	msgbox BirchLab_Text_BirchRevelation3, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_ClimaxReminder::
	msgbox BirchLab_Text_ClimaxReminder, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_HoOhCaught::
	goto_if_set FLAG_PRIMAL_STIRRING_STARTED, BirchLab_EventScript_PrimalProgress
	@ First visit after Ho-Oh caught — full reaction + primal trigger
	msgbox BirchLab_Text_HoOhCaught, MSGBOX_DEFAULT
	goto BirchLab_EventScript_PrimalStirring

BirchLab_EventScript_HoOhDefeated::
	msgbox BirchLab_Text_HoOhDefeated, MSGBOX_DEFAULT
	goto BirchLab_EventScript_PrimalStirring

BirchLab_EventScript_PrimalStirring::
	@ Dramatic pause, then instruments spike
	delay 30
	setvar VAR_0x8004, 2
	setvar VAR_0x8005, 3
	setvar VAR_0x8006, 8
	setvar VAR_0x8007, 5
	special ShakeCamera
	waitstate
	playse SE_M_EXPLOSION
	waitse
	delay 20
	msgbox BirchLab_Text_PrimalStirring1, MSGBOX_DEFAULT
	msgbox BirchLab_Text_PrimalStirring2, MSGBOX_DEFAULT
	msgbox BirchLab_Text_PrimalStirring3, MSGBOX_DEFAULT
	setflag FLAG_PRIMAL_STIRRING_STARTED
	release
	end

BirchLab_EventScript_PrimalProgress::
	goto_if_set FLAG_ALL_SIGNS_REPORTED, BirchLab_EventScript_PrimalNextPhase
	goto_if_unset FLAG_TREMORS_INVESTIGATED, BirchLab_EventScript_PrimalRemindTremors
	goto_if_unset FLAG_TIDES_INVESTIGATED, BirchLab_EventScript_PrimalRemindTides
	@ Both flags set - player has investigated both sites
	msgbox BirchLab_Text_AllSignsIntro, MSGBOX_DEFAULT
	playse SE_PIN
	waitse
	delay 20
	msgbox BirchLab_Text_AllSignsReveal, MSGBOX_DEFAULT
	msgbox BirchLab_Text_AllSignsDirective, MSGBOX_DEFAULT
	msgbox BirchLab_Text_PrimalInvestigateCaves, MSGBOX_DEFAULT
	setflag FLAG_ALL_SIGNS_REPORTED
	release
	end

BirchLab_EventScript_PrimalRemindTremors::
	msgbox BirchLab_Text_PrimalReminder, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_PrimalRemindTides::
	msgbox BirchLab_Text_RemindTidesOnly, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_PrimalNextPhase::
	goto_if_set FLAG_PRIMAL_CRISIS_RESOLVED, BirchLab_EventScript_PrimalResolved
	goto_if_unset FLAG_TERRA_CAVE_INVESTIGATED, BirchLab_EventScript_PrimalInvestigateCaves
	goto_if_unset FLAG_SEAFLOOR_CAVERN_INVESTIGATED, BirchLab_EventScript_PrimalInvestigateCaves
	@ Check Groudon dealt with (caught OR defeated)
	goto_if_set FLAG_CAUGHT_PRIMAL_GROUDON, BirchLab_EventScript_CheckKyogre
	goto_if_set FLAG_DEFEATED_PRIMAL_GROUDON, BirchLab_EventScript_CheckKyogre
	@ Groudon not dealt with yet -- repeat where the caves are
	goto BirchLab_EventScript_PrimalInvestigateCaves

BirchLab_EventScript_CheckKyogre::
	@ Check Kyogre dealt with (caught OR defeated)
	goto_if_set FLAG_CAUGHT_PRIMAL_KYOGRE, BirchLab_EventScript_PrimalDebrief
	goto_if_set FLAG_DEFEATED_PRIMAL_KYOGRE, BirchLab_EventScript_PrimalDebrief
	@ Kyogre not dealt with yet -- repeat where the caves are
	goto BirchLab_EventScript_PrimalInvestigateCaves

BirchLab_EventScript_PrimalInvestigateCaves::
	msgbox BirchLab_Text_PrimalInvestigateCaves, MSGBOX_DEFAULT
	release
	end


BirchLab_EventScript_PrimalDebrief::
	lock
	faceplayer
	@ C426: a quiet admission, no fanfare (no SE_PIN, no quake): the sky turn waits for the next talk
	msgbox BirchLab_Text_PrimalDebrief1, MSGBOX_DEFAULT
	closemessage
	delay 30
	msgbox BirchLab_Text_PrimalDebrief2, MSGBOX_DEFAULT
	setflag FLAG_PRIMAL_CRISIS_RESOLVED
	release
	end

BirchLab_EventScript_PrimalResolved::
	lock
	faceplayer
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, BirchLab_EventScript_SkyGuardianComplete
	goto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, BirchLab_EventScript_SkyGuardianComplete
	goto_if_unset FLAG_SKY_GUARDIAN_QUEST_ACTIVE, BirchLab_EventScript_SkyGuardianTrigger
	msgbox BirchLab_Text_PrimalResolved, MSGBOX_DEFAULT
	release
	end

BirchLab_EventScript_SkyGuardianTrigger::
	applymovement OBJ_EVENT_ID_PLAYER, Common_Movement_WalkInPlaceFasterUp
	waitmovement 0
	msgbox BirchLab_Text_SkyGuardianAlert, MSGBOX_DEFAULT
	setflag FLAG_SKY_GUARDIAN_QUEST_ACTIVE
	release
	end

BirchLab_EventScript_SkyGuardianComplete::
	lock
	faceplayer
	msgbox BirchLab_Text_SkyGuardianComplete, MSGBOX_DEFAULT
	release
	end

