Route117_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, Route117_OnTransition
	.byte 0

Route117_OnTransition:
	call Route117_EventScript_TryMoveDayCareMan
	call Route117_EventScript_SkittySetup
	end

Route117_EventScript_TryMoveDayCareMan::
	goto_if_unset FLAG_PENDING_DAYCARE_EGG, Route117_EventScript_StopMoveDayCareMan
	setobjectxyperm LOCALID_DAYCARE_MAN, 47, 6
Route117_EventScript_StopMoveDayCareMan::
	return

@ C442, restaged C443: v3.22 "Catch me". Skitty waits on the main road and leads the player down past the sign.
@ The first bolt takes control on the main road once ever (FLAG_ROUTE117_SKITTY_SEEN); on every later visit,
@ from any entrance, Skitty already waits by the sign. Before that it is only there when the player walks in
@ from Mauville (pos.x is 60 during that connection load, 59 after; from Verdanturf it is -1, read as 65535).
@ VAR_TEMP_1: 0 waiting at 52,8; 1-3 bolts done (50,12 / 48,15 / 46,17); 4 no chase.
@ Every free tile next to Skitty at 50,12 and 48,15 is a trigger, and talking to it plays the next bolt
@ (a trainer battle can use up the step that should have fired a trigger): no approach gets a dead response.
Route117_EventScript_SkittySetup::
	goto_if_set FLAG_ROUTE117_SKITTY_TAGGED, Route117_EventScript_SkittyAway
	goto_if_set FLAG_ROUTE117_SKITTY_SEEN, Route117_EventScript_SkittyBySign
	getplayerxy VAR_0x8004, VAR_0x8005
	goto_if_lt VAR_0x8004, 57, Route117_EventScript_SkittyAway
	goto_if_gt VAR_0x8004, 60, Route117_EventScript_SkittyAway
	return

Route117_EventScript_SkittyBySign::
	setobjectxyperm LOCALID_ROUTE117_SKITTY, 50, 12
	setvar VAR_TEMP_1, 1
	return

Route117_EventScript_SkittyAway::
	setflag FLAG_TEMP_1
	setvar VAR_TEMP_1, 4
	return

Route117_EventScript_SkittyBolt1::
	setvar VAR_TEMP_1, 1
	setflag FLAG_ROUTE117_SKITTY_SEEN
	lockall
	playmoncry SPECIES_SKITTY, CRY_MODE_NORMAL
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyBolt1
	waitmovement 0
	waitmoncry
	copyobjectxytoperm LOCALID_ROUTE117_SKITTY
	releaseall
	end

@ A player standing in its path (50,13 / 48,16) is leapt over.
Route117_EventScript_SkittyBolt2::
	setvar VAR_TEMP_1, 2
	lockall
	getplayerxy VAR_0x8004, VAR_0x8005
	goto_if_ne VAR_0x8004, 50, Route117_EventScript_SkittyBolt2Run
	goto_if_ne VAR_0x8005, 13, Route117_EventScript_SkittyBolt2Run
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyBolt2Leap
	waitmovement 0
	copyobjectxytoperm LOCALID_ROUTE117_SKITTY
	releaseall
	end

Route117_EventScript_SkittyBolt2Run::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyBolt2
	waitmovement 0
	copyobjectxytoperm LOCALID_ROUTE117_SKITTY
	releaseall
	end

Route117_EventScript_SkittyBolt3::
	setvar VAR_TEMP_1, 3
	lockall
	getplayerxy VAR_0x8004, VAR_0x8005
	goto_if_ne VAR_0x8004, 48, Route117_EventScript_SkittyBolt3Run
	goto_if_ne VAR_0x8005, 16, Route117_EventScript_SkittyBolt3Run
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyBolt3Leap
	waitmovement 0
	copyobjectxytoperm LOCALID_ROUTE117_SKITTY
	releaseall
	end

Route117_EventScript_SkittyBolt3Run::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyBolt3
	waitmovement 0
	copyobjectxytoperm LOCALID_ROUTE117_SKITTY
	releaseall
	end

Route117_EventScript_Skitty::
	lockall
	faceplayer
	goto_if_eq VAR_TEMP_1, 0, Route117_EventScript_SkittyBolt1
	goto_if_eq VAR_TEMP_1, 1, Route117_EventScript_SkittyBolt2
	goto_if_eq VAR_TEMP_1, 2, Route117_EventScript_SkittyBolt3
	playmoncry SPECIES_SKITTY, CRY_MODE_NORMAL
	call_if_eq VAR_FACING, DIR_WEST, Route117_EventScript_SkittyNudgeRight
	call_if_eq VAR_FACING, DIR_EAST, Route117_EventScript_SkittyNudgeLeft
	call_if_eq VAR_FACING, DIR_NORTH, Route117_EventScript_SkittyNudgeDown
	call_if_eq VAR_FACING, DIR_SOUTH, Route117_EventScript_SkittyNudgeUp
	waitmoncry
	call_if_eq VAR_FACING, DIR_EAST, Route117_EventScript_SkittyEscapeOver
	call_if_ne VAR_FACING, DIR_EAST, Route117_EventScript_SkittyEscape
	removeobject LOCALID_ROUTE117_SKITTY
	setflag FLAG_ROUTE117_SKITTY_TAGGED
	setvar VAR_TEMP_1, 4
	releaseall
	end

Route117_EventScript_SkittyNudgeRight::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyNudgeRight
	waitmovement 0
	return

Route117_EventScript_SkittyNudgeLeft::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyNudgeLeft
	waitmovement 0
	return

Route117_EventScript_SkittyNudgeDown::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyNudgeDown
	waitmovement 0
	return

Route117_EventScript_SkittyNudgeUp::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyNudgeUp
	waitmovement 0
	return

Route117_EventScript_SkittyEscape::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyEscape
	waitmovement 0
	return

@ The player stands on Skitty's west side (45,17), so it leaps over them.
Route117_EventScript_SkittyEscapeOver::
	applymovement LOCALID_ROUTE117_SKITTY, Route117_Movement_SkittyEscapeOver
	waitmovement 0
	return

@ 52,8 to 50,12
Route117_Movement_SkittyBolt1:
	emote_exclamation_mark
	delay_16
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_left
	walk_faster_left
	delay_16
	face_right
	delay_16
	step_end

@ 50,12 to 48,15. The long look back is the joke: never shorten it (both versions).
Route117_Movement_SkittyBolt2:
	walk_faster_down
	walk_faster_down
	walk_faster_down
	walk_faster_left
	walk_faster_left
	delay_16
	delay_16
	face_right
	delay_16
	delay_16
	step_end

Route117_Movement_SkittyBolt2Leap:
	jump_2_down
	walk_faster_down
	walk_faster_left
	walk_faster_left
	delay_16
	delay_16
	face_right
	delay_16
	delay_16
	step_end

@ 48,15 to 46,17
Route117_Movement_SkittyBolt3:
	walk_faster_down
	walk_faster_down
	walk_faster_left
	walk_faster_left
	delay_16
	face_right
	jump_in_place_right
	jump_in_place_right
	step_end

Route117_Movement_SkittyBolt3Leap:
	jump_2_down
	walk_faster_left
	walk_faster_left
	delay_16
	face_right
	jump_in_place_right
	jump_in_place_right
	step_end

Route117_Movement_SkittyNudgeRight:
	jump_in_place_right
	jump_in_place_right
	emote_heart
	delay_16
	delay_16
	walk_in_place_faster_right
	walk_in_place_faster_right
	delay_16
	step_end

Route117_Movement_SkittyNudgeLeft:
	jump_in_place_left
	jump_in_place_left
	emote_heart
	delay_16
	delay_16
	walk_in_place_faster_left
	walk_in_place_faster_left
	delay_16
	step_end

Route117_Movement_SkittyNudgeDown:
	jump_in_place_down
	jump_in_place_down
	emote_heart
	delay_16
	delay_16
	walk_in_place_faster_down
	walk_in_place_faster_down
	delay_16
	step_end

Route117_Movement_SkittyNudgeUp:
	jump_in_place_up
	jump_in_place_up
	emote_heart
	delay_16
	delay_16
	walk_in_place_faster_up
	walk_in_place_faster_up
	delay_16
	step_end

@ 46,17 to 37,17, off the screen
Route117_Movement_SkittyEscape:
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	delay_8
	step_end

@ 46,17 to 37,17, over the player at 45,17
Route117_Movement_SkittyEscapeOver:
	jump_2_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	walk_faster_left
	delay_8
	step_end

Route117_EventScript_Woman::
	msgbox Route117_Text_ArentTheseFlowersPretty, MSGBOX_NPC
	end

Route117_EventScript_LittleBoy::
	msgbox Route117_Text_AirIsTastyHere, MSGBOX_NPC
	end

Route117_EventScript_Girl::
	msgbox Route117_Text_DayCarePokemonHadNewMove, MSGBOX_NPC
	end

Route117_EventScript_RouteSignVerdanturf::
	msgbox Route117_Text_RouteSignVerdanturf, MSGBOX_SIGN
	end

Route117_EventScript_RouteSignMauville::
	msgbox Route117_Text_RouteSignMauville, MSGBOX_SIGN
	end

Route117_EventScript_DayCareSign::
	msgbox Route117_Text_DayCareSign, MSGBOX_SIGN
	end

Route117_EventScript_Isaac::
	trainerbattle_single TRAINER_ISAAC_1, Route117_Text_IsaacIntro, Route117_Text_IsaacDefeat, Route117_EventScript_RegisterIsaac
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route117_EventScript_RematchIsaac
	msgbox Route117_Text_IsaacPostBattle, MSGBOX_DEFAULT
	release
	end

Route117_EventScript_RegisterIsaac::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox Route117_Text_IsaacRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_ISAAC_1
	release
	end

Route117_EventScript_RematchIsaac::
	trainerbattle_rematch TRAINER_ISAAC_1, Route117_Text_IsaacRematchIntro, Route117_Text_IsaacRematchDefeat
	msgbox Route117_Text_IsaacPostRematch, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Lydia::
	trainerbattle_single TRAINER_LYDIA_1, Route117_Text_LydiaIntro, Route117_Text_LydiaDefeat, Route117_EventScript_RegisterLydia
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route117_EventScript_RematchLydia
	msgbox Route117_Text_LydiaPostBattle, MSGBOX_DEFAULT
	release
	end

Route117_EventScript_RegisterLydia::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox Route117_Text_LydiaRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_LYDIA_1
	release
	end

Route117_EventScript_RematchLydia::
	trainerbattle_rematch TRAINER_LYDIA_1, Route117_Text_LydiaRematchIntro, Route117_Text_LydiaRematchDefeat
	msgbox Route117_Text_LydiaPostRematch, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Dylan::
	trainerbattle_single TRAINER_DYLAN_1, Route117_Text_DylanIntro, Route117_Text_DylanDefeat, Route117_EventScript_RegisterDylan
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route117_EventScript_RematchDylan
	msgbox Route117_Text_DylanPostBattle, MSGBOX_DEFAULT
	release
	end

Route117_EventScript_RegisterDylan::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox Route117_Text_DylanRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_DYLAN_1
	release
	end

Route117_EventScript_RematchDylan::
	trainerbattle_rematch TRAINER_DYLAN_1, Route117_Text_DylanRematchIntro, Route117_Text_DylanRematchDefeat
	msgbox Route117_Text_DylanPostRematch, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Maria::
	trainerbattle_single TRAINER_MARIA_1, Route117_Text_MariaIntro, Route117_Text_MariaDefeat, Route117_EventScript_RegisterMaria
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route117_EventScript_RematchMaria
	msgbox Route117_Text_MariaPostBattle, MSGBOX_DEFAULT
	release
	end

Route117_EventScript_RegisterMaria::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox Route117_Text_MariaRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_MARIA_1
	release
	end

Route117_EventScript_RematchMaria::
	trainerbattle_rematch TRAINER_MARIA_1, Route117_Text_MariaRematchIntro, Route117_Text_MariaRematchDefeat
	msgbox Route117_Text_MariaPostRematch, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Derek::
	trainerbattle_single TRAINER_DEREK, Route117_Text_DerekIntro, Route117_Text_DerekDefeat
	msgbox Route117_Text_DerekPostBattle, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Anna::
	trainerbattle_double TRAINER_ANNA_AND_MEG_1, Route117_Text_AnnaIntro, Route117_Text_AnnaDefeat, Route117_Text_AnnaNotEnoughMons, Route117_EventScript_RegisterAnna
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route117_EventScript_RematchAnna
	msgbox Route117_Text_AnnaPostBattle, MSGBOX_DEFAULT
	release
	end

Route117_EventScript_RegisterAnna::
	msgbox Route117_Text_AnnaAndMegRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_ANNA_AND_MEG_1
	release
	end

Route117_EventScript_RematchAnna::
	trainerbattle_rematch_double TRAINER_ANNA_AND_MEG_1, Route117_Text_AnnaRematchIntro, Route117_Text_AnnaRematchDefeat, Route117_Text_AnnaRematchNotEnoughMons
	msgbox Route117_Text_AnnaPostRematch, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Meg::
	trainerbattle_double TRAINER_ANNA_AND_MEG_1, Route117_Text_MegIntro, Route117_Text_MegDefeat, Route117_Text_MegNotEnoughMons, Route117_EventScript_RegisterMeg
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route117_EventScript_RematchMeg
	msgbox Route117_Text_MegPostBattle, MSGBOX_DEFAULT
	release
	end

Route117_EventScript_RegisterMeg::
	msgbox Route117_Text_AnnaAndMegRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_ANNA_AND_MEG_1
	release
	end

Route117_EventScript_RematchMeg::
	trainerbattle_rematch_double TRAINER_ANNA_AND_MEG_1, Route117_Text_MegRematchIntro, Route117_Text_MegRematchDefeat, Route117_Text_MegRematchNotEnoughMons
	msgbox Route117_Text_MegPostRematch, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Melina::
	trainerbattle_single TRAINER_MELINA, Route117_Text_MelinaIntro, Route117_Text_MelinaDefeat
	msgbox Route117_Text_MelinaPostBattle, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Brandi::
	trainerbattle_single TRAINER_BRANDI, Route117_Text_BrandiIntro, Route117_Text_BrandiDefeat
	msgbox Route117_Text_BrandiPostBattle, MSGBOX_AUTOCLOSE
	end

Route117_EventScript_Aisha::
	trainerbattle_single TRAINER_AISHA, Route117_Text_AishaIntro, Route117_Text_AishaDefeat
	msgbox Route117_Text_AishaPostBattle, MSGBOX_AUTOCLOSE
	end

Route117_Text_DayCarePokemonHadNewMove:
	.string "I left my POKéMON at the DAY CARE.\p"
	.string "When I got it back, it had a new move\n"
	.string "that I didn't teach it.\l"
	.string "I was really, really surprised.$"

Route117_Text_ArentTheseFlowersPretty:
	.string "What do you think?\n"
	.string "Aren't these flowers pretty?\p"
	.string "I planted them all!$"

Route117_Text_AirIsTastyHere:
	.string "I walk this route every morning.\n"
	.string "Used to be Marill and Oddish.\p"
	.string "Now there are Larvitar in the eastern\n"
	.string "rocks. They look disoriented.\p"
	.string "Like they walked a very long way\n"
	.string "and forgot why they started.$"

Route117_Text_RouteSignVerdanturf:
	.string "ROUTE 117\n"
	.string "{LEFT_ARROW} VERDANTURF TOWN$"

Route117_Text_RouteSignMauville:
	.string "ROUTE 117\n"
	.string "{RIGHT_ARROW} MAUVILLE CITY$"

Route117_Text_DayCareSign:
	.string "POKéMON DAY CARE\n"
	.string "“Let us raise your POKéMON.”$"

