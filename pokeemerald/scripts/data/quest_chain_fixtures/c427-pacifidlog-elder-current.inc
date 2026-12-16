@ fixture: {"expect":"pass","step":{"step":"pacifidlog-elder-sky-legend","gate":"FLAG_SPOKE_PACIFIDLOG_ELDER","entry":"PacifidlogTown PacifidlogTown_EventScript_TideElder","state":{"set":["FLAG_SYS_GAME_CLEAR","FLAG_PRIMAL_STIRRING_STARTED","FLAG_PRIMAL_CRISIS_RESOLVED","FLAG_SKY_GUARDIAN_QUEST_ACTIVE"],"unset":["FLAG_SPOKE_PACIFIDLOG_ELDER","FLAG_CAUGHT_RAYQUAZA_GUARDIAN","FLAG_DEFEATED_RAYQUAZA_GUARDIAN"]}}}
@ The same dispatch after the C427 fix (copied from data/maps/PacifidlogTown/scripts.inc, C428): the sky legend is told
@ first while SKY_GUARDIAN_QUEST_ACTIVE and not yet SPOKE/CAUGHT/DEFEATED, then TideElderDispatch as before. Must PASS Q1b.
PacifidlogTown_EventScript_TideElder::
	lock
	faceplayer
	@ C427: Birch sends the player here for the sky legend; tell it once even if the elder quest has been touched
	goto_if_unset FLAG_SKY_GUARDIAN_QUEST_ACTIVE, PacifidlogTown_EventScript_TideElderDispatch
	goto_if_set FLAG_SPOKE_PACIFIDLOG_ELDER, PacifidlogTown_EventScript_TideElderDispatch
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, PacifidlogTown_EventScript_TideElderDispatch
	goto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, PacifidlogTown_EventScript_TideElderDispatch
	goto PacifidlogTown_EventScript_DraconidLegend

PacifidlogTown_EventScript_TideElderDispatch::
	@ v1.8 Quest states (highest priority)
	goto_if_set FLAG_QUEST_ELDER_COMPLETE, PacifidlogTown_EventScript_ElderQuestDone
	goto_if_set FLAG_QUEST_ELDER_INVESTIGATED, PacifidlogTown_EventScript_ElderQuestReturn
	goto_if_set FLAG_QUEST_ELDER_STARTED, PacifidlogTown_EventScript_ElderQuestReminder
	@ Existing saga checks
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, PacifidlogTown_EventScript_ElderSkyGuardianDone
	goto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, PacifidlogTown_EventScript_ElderSkyGuardianDone
	goto_if_set FLAG_SPOKE_PACIFIDLOG_ELDER, PacifidlogTown_EventScript_DraconidReminder
	goto_if_set FLAG_SKY_GUARDIAN_QUEST_ACTIVE, PacifidlogTown_EventScript_DraconidLegend
	goto_if_set FLAG_PRIMAL_CRISIS_RESOLVED, PacifidlogTown_EventScript_TideElderResolved
	goto_if_set FLAG_PRIMAL_STIRRING_STARTED, PacifidlogTown_EventScript_ElderReport
	@ v1.8 Quest offer (post-E4)
	goto_if_set FLAG_SYS_GAME_CLEAR, PacifidlogTown_EventScript_ElderQuestOffer
	msgbox PacifidlogTown_Text_ElderNormal, MSGBOX_DEFAULT
	release
	end

PacifidlogTown_EventScript_DraconidLegend::
	msgbox PacifidlogTown_Text_DraconidLegend, MSGBOX_DEFAULT
	setflag FLAG_SPOKE_PACIFIDLOG_ELDER
	release
	end

PacifidlogTown_EventScript_DraconidReminder::
	msgbox PacifidlogTown_Text_DraconidReminder, MSGBOX_DEFAULT
	release
	end

PacifidlogTown_EventScript_ElderReport::
	msgbox PacifidlogTown_Text_ElderReport, MSGBOX_DEFAULT
	release
	end

PacifidlogTown_EventScript_TideElderResolved::
	msgbox PacifidlogTown_Text_TideElderResolved, MSGBOX_NPC
	end

PacifidlogTown_EventScript_ElderSkyGuardianDone::
	lock
	faceplayer
	msgbox PacifidlogTown_Text_ElderSkyGuardianDone, MSGBOX_DEFAULT
	release
	end

PacifidlogTown_EventScript_ElderQuestOffer::
	lock
	faceplayer
	msgbox PacifidlogTown_Text_ElderQuestOffer, MSGBOX_DEFAULT
	setflag FLAG_QUEST_ELDER_STARTED
	release
	end

PacifidlogTown_EventScript_ElderQuestReminder::
	lock
	faceplayer
	msgbox PacifidlogTown_Text_ElderQuestReminder, MSGBOX_DEFAULT
	release
	end

PacifidlogTown_EventScript_ElderQuestReturn::
	lock
	faceplayer
	msgbox PacifidlogTown_Text_ElderQuestReturn, MSGBOX_DEFAULT
	msgbox PacifidlogTown_Text_ElderSomethingFollowed, MSGBOX_DEFAULT
	playse SE_M_NIGHTMARE
	waitse
	delay 30
	msgbox PacifidlogTown_Text_CoralStirs, MSGBOX_DEFAULT
	setwildbattle SPECIES_CORSOLA_HOENN, 45
	dowildbattle
	waitstate
	msgbox PacifidlogTown_Text_ElderCorsolaReaction, MSGBOX_DEFAULT
	giveitem ITEM_MYSTIC_WATER
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull
	setflag FLAG_QUEST_ELDER_COMPLETE
	release
	end

PacifidlogTown_EventScript_ElderQuestDone::
	lock
	faceplayer
	msgbox PacifidlogTown_Text_ElderQuestDone, MSGBOX_DEFAULT
	release
	end
