@ fixture: {"expect":"fail","mentions":"FLAG_DEFEATED_HO_OH","step":{"step":"birch-primal-stirring","gate":"FLAG_PRIMAL_STIRRING_STARTED","entry":"LittlerootTown_ProfessorBirchsLab BirchLab_EventScript_MigrationComplete","state":{"set":["FLAG_SYS_GAME_CLEAR","FLAG_BIRCH_QUEST_COMPLETE","FLAG_MIGRATION_TRACKER_STARTED","FLAG_MIGRATION_TRACKER_STAGE1","FLAG_MIGRATION_TRACKER_STAGE2","FLAG_MIGRATION_TRACKER_STAGE3","FLAG_LEGENDS_AWAKENED"],"unset":["FLAG_PRIMAL_STIRRING_STARTED"]},"cases":[{"set":["FLAG_CAUGHT_HO_OH"],"unset":["FLAG_DEFEATED_HO_OH"]},{"set":["FLAG_DEFEATED_HO_OH"],"unset":["FLAG_CAUGHT_HO_OH"]}]}}
@ C429 finding: BirchLab_EventScript_MigrationComplete before C429 (git de57ac2, the C428 commit). Birch read
@ FLAG_CAUGHT_HO_OH alone; a player who beat HO-OH instead fell through to ClimaxReminder ("HO-OH awaits in the
@ deepest chamber") while the cave hid HO-OH, so the Primal saga never opened until the next Hall of Fame.
@ Must FAIL on case 2 (beaten). Copied: MigrationComplete through PrimalInvestigateCaves, code labels only.
BirchLab_EventScript_MigrationComplete::
	lock
	faceplayer
	goto_if_set FLAG_CAUGHT_HO_OH, BirchLab_EventScript_HoOhCaught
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

@ =============================================================
@ Migration Tracker Quest — Dialogue Text
@ =============================================================
