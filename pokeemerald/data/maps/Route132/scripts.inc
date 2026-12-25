Route132_MapScripts::
	.byte 0

Route132_EventScript_Gilbert::
	trainerbattle_single TRAINER_GILBERT, Route132_Text_GilbertIntro, Route132_Text_GilbertDefeat
	msgbox Route132_Text_GilbertPostBattle, MSGBOX_AUTOCLOSE
	end

Route132_EventScript_Dana::
	trainerbattle_single TRAINER_DANA, Route132_Text_DanaIntro, Route132_Text_DanaDefeat
	msgbox Route132_Text_DanaPostBattle, MSGBOX_AUTOCLOSE
	end

Route132_EventScript_Ronald::
	trainerbattle_single TRAINER_RONALD, Route132_Text_RonaldIntro, Route132_Text_RonaldDefeat
	msgbox Route132_Text_RonaldPostBattle, MSGBOX_AUTOCLOSE
	end

Route132_EventScript_Kiyo::
	trainerbattle_single TRAINER_KIYO, Route132_Text_KiyoIntro, Route132_Text_KiyoDefeat
	msgbox Route132_Text_KiyoPostBattle, MSGBOX_AUTOCLOSE
	end

Route132_EventScript_Paxton::
	trainerbattle_single TRAINER_PAXTON, Route132_Text_PaxtonIntro, Route132_Text_PaxtonDefeat
	msgbox Route132_Text_PaxtonPostBattle, MSGBOX_AUTOCLOSE
	end

Route132_EventScript_Darcy::
	trainerbattle_single TRAINER_DARCY, Route132_Text_DarcyIntro, Route132_Text_DarcyDefeat
	msgbox Route132_Text_DarcyPostBattle, MSGBOX_AUTOCLOSE
	end

Route132_EventScript_Jonathan::
	trainerbattle_single TRAINER_JONATHAN, Route132_Text_JonathanIntro, Route132_Text_JonathanDefeat
	msgbox Route132_Text_JonathanPostBattle, MSGBOX_AUTOCLOSE
	end

Route132_EventScript_Makayla::
	trainerbattle_single TRAINER_MAKAYLA, Route132_Text_MakaylaIntro, Route132_Text_MakaylaDefeat
	msgbox Route132_Text_MakaylaPostBattle, MSGBOX_AUTOCLOSE
	end

@ =============================================
@ v1.8 Quest 1: The Elder's Current - Dive Spot
@ =============================================

Route132_EventScript_DiveSpotTrigger::
	lock
	goto_if_set FLAG_QUEST_ELDER_INVESTIGATED, Route132_EventScript_DiveSpotDone
	goto_if_set FLAG_QUEST_ELDER_STARTED, Route132_EventScript_DiveSequence
	@ C421: VAR_TEMP_1 stops the coord trigger re-firing on every step onto its tile; map load re-arms it.
	setvar VAR_TEMP_1, 1
	release
	end

Route132_EventScript_DiveSpotDone::
	setvar VAR_TEMP_1, 1
	release
	end

Route132_EventScript_DiveSequence::
	@ C449: the current sets the player down, the music fades, and the sea is still before one box.
	@ playbgm uses FALSE: TRUE would save the song and replay it after every battle on this map.
	fadeoutbgm 1
	delay 60
	playbgm MUS_ABNORMAL_WEATHER, FALSE
	delay 40
	msgbox Route132_Text_DiveSpot, MSGBOX_DEFAULT
	closemessage
	setflag FLAG_QUEST_ELDER_INVESTIGATED
	setvar VAR_TEMP_1, 1
	fadeoutbgm 1
	playbgm MUS_SURF, FALSE
	release
	end

Route132_Text_DiveSpot:
	.string "The coral below is stone.\n"
	.string "Something in it moved.$"
