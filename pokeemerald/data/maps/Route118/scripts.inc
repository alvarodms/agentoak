Route118_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, Route118_OnTransition
	map_script MAP_SCRIPT_ON_LOAD, Route118_OnLoad
	map_script MAP_SCRIPT_ON_FRAME_TABLE, Route118_OnFrame
	.byte 0

Route118_OnTransition:
	call GabbyAndTy_EventScript_UpdateLocation
	call_if_eq VAR_SHOULD_END_ABNORMAL_WEATHER, 1, AbnormalWeather_EventScript_HideMapNamePopup
	call_if_eq VAR_ABNORMAL_WEATHER_LOCATION, ABNORMAL_WEATHER_ROUTE_118_EAST, AbnormalWeather_StartGroudonWeather
	call_if_eq VAR_ABNORMAL_WEATHER_LOCATION, ABNORMAL_WEATHER_ROUTE_118_WEST, AbnormalWeather_StartGroudonWeather
	end

Route118_OnLoad:
	call_if_eq VAR_ABNORMAL_WEATHER_LOCATION, ABNORMAL_WEATHER_ROUTE_118_EAST, AbnormalWeather_EventScript_PlaceTilesRoute118East
	call_if_eq VAR_ABNORMAL_WEATHER_LOCATION, ABNORMAL_WEATHER_ROUTE_118_WEST, AbnormalWeather_EventScript_PlaceTilesRoute118West
	end

Route118_OnFrame:
	map_script_2 VAR_SHOULD_END_ABNORMAL_WEATHER, 1, AbnormalWeather_EventScript_EndEventAndCleanup_1
	map_script_2 VAR_ROUTE118_STATE, 1, Route118_EventScript_BirchSecondWaveCall
	.2byte 0

Route118_EventScript_BirchSecondWaveCall::
	goto_if_set FLAG_SECOND_WAVE_BIRCH_CALL, Route118_EventScript_BirchCallEnd
	lockall
	playse SE_POKENAV_ON
	delay 20
	msgbox Route118_Text_BirchSecondWaveCall, MSGBOX_DEFAULT
	setflag FLAG_SECOND_WAVE_BIRCH_CALL
	setvar VAR_ROUTE118_STATE, 2
	releaseall
	end

@ C419 #226: an ON_FRAME row re-runs every frame while VAR_ROUTE118_STATE == 1,
@ so the early-out must advance the var too (frees saves stuck in var 1).
Route118_EventScript_BirchCallEnd::
	setvar VAR_ROUTE118_STATE, 2
	end

Route118_EventScript_GoodRodFisherman::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_GOOD_ROD, Route118_EventScript_ReceivedGoodRod
	msgbox Route118_Text_YouAgreeGoodRodIsGood, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, Route118_EventScript_ReceiveGoodRod
	goto_if_eq VAR_RESULT, NO, Route118_EventScript_DeclineGoodRod
	end

Route118_EventScript_ReceiveGoodRod::
	msgbox Route118_Text_IdenticalMindsTakeThis, MSGBOX_DEFAULT
	giveitem ITEM_GOOD_ROD
	setflag FLAG_RECEIVED_GOOD_ROD
	msgbox Route118_Text_TryYourLuckFishing, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_DeclineGoodRod::
	msgbox Route118_Text_DontYouLikeToFish, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_ReceivedGoodRod::
	special IsRoamerActive
	goto_if_eq VAR_RESULT, TRUE, Route118_EventScript_FishermanBeastSighting
	msgbox Route118_Text_TryCatchingMonWithGoodRod, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_FishermanBeastSighting::
	msgbox Route118_Text_FishermanBeastSighting, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_Girl::
	lock
	faceplayer
	goto_if_set FLAG_SECOND_WAVE, Route118_EventScript_Girl_Post
	msgbox Route118_Text_CanCrossRiversWithSurf, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_Girl_Post::
	msgbox Route118_Text_Girl_PostWave, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_RouteSignMauville::
	msgbox Route118_Text_RouteSignMauville, MSGBOX_SIGN
	end

Route118_EventScript_RouteSign119::
	msgbox Route118_Text_RouteSign119, MSGBOX_SIGN
	end

Route118_EventScript_StevenTrigger0::
	lockall
	setvar VAR_0x8008, 0
	applymovement LOCALID_PLAYER, Common_Movement_FaceUp
	waitmovement 0
	applymovement LOCALID_ROUTE118_STEVEN, Route118_Movement_StevenApproachLedge0
	waitmovement 0
	goto Route118_EventScript_StevenTrigger
	end

Route118_EventScript_StevenTrigger1::
	lockall
	setvar VAR_0x8008, 1
	applymovement LOCALID_PLAYER, Common_Movement_FaceUp
	waitmovement 0
	goto Route118_EventScript_StevenTrigger
	end

Route118_EventScript_StevenTrigger2::
	lockall
	setvar VAR_0x8008, 2
	applymovement LOCALID_PLAYER, Common_Movement_FaceUp
	waitmovement 0
	applymovement LOCALID_ROUTE118_STEVEN, Route118_Movement_StevenApproachLedge2
	waitmovement 0
	goto Route118_EventScript_StevenTrigger
	end

Route118_EventScript_StevenTrigger::
	playse SE_LEDGE
	applymovement LOCALID_ROUTE118_STEVEN, Route118_Movement_StevenJumpLedge
	waitmovement 0
	delay 30
	msgbox Route118_Text_StevenQuestions, MSGBOX_DEFAULT
	closemessage
	call_if_eq VAR_0x8008, 0, Route118_EventScript_StevenExit0
	call_if_eq VAR_0x8008, 1, Route118_EventScript_StevenExit1
	call_if_eq VAR_0x8008, 2, Route118_EventScript_StevenExit2
	setvar VAR_ROUTE118_STATE, 1
	setflag FLAG_SECOND_WAVE
	removeobject LOCALID_ROUTE118_STEVEN
	releaseall
	end

Route118_EventScript_StevenExit0::
	applymovement LOCALID_PLAYER, Route118_Movement_PlayerWatchStevenExit
	applymovement LOCALID_ROUTE118_STEVEN, Route118_Movement_StevenExit0
	waitmovement 0
	return

Route118_EventScript_StevenExit1::
	applymovement LOCALID_PLAYER, Route118_Movement_PlayerWatchStevenExit
	applymovement LOCALID_ROUTE118_STEVEN, Route118_Movement_StevenExit1
	waitmovement 0
	return

Route118_EventScript_StevenExit2::
	applymovement LOCALID_PLAYER, Route118_Movement_PlayerWatchStevenExit
	applymovement LOCALID_ROUTE118_STEVEN, Route118_Movement_StevenExit2
	waitmovement 0
	return

Route118_Movement_PlayerWatchStevenExit:
	delay_16
	walk_in_place_faster_right
	step_end

Route118_Movement_StevenApproachLedge0:
	walk_left
	step_end

Route118_Movement_StevenApproachLedge2:
	walk_right
	step_end

Route118_Movement_StevenJumpLedge:
	jump_2_down
	delay_16
	walk_down
	step_end

Route118_Movement_StevenExit0:
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

Route118_Movement_StevenExit1:
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

Route118_Movement_StevenExit2:
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

Route118_EventScript_Rose::
	trainerbattle_single TRAINER_ROSE_1, Route118_Text_RoseIntro, Route118_Text_RoseDefeat, Route118_EventScript_RegisterRose
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route118_EventScript_RematchRose
	msgbox Route118_Text_RosePostBattle, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_RegisterRose::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox Route118_Text_RoseRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_ROSE_1
	release
	end

Route118_EventScript_RematchRose::
	trainerbattle_rematch TRAINER_ROSE_1, Route118_Text_RoseRematchIntro, Route118_Text_RoseRematchDefeat
	msgbox Route118_Text_RosePostRematch, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Barny::
	trainerbattle_single TRAINER_BARNY, Route118_Text_BarnyIntro, Route118_Text_BarnyDefeat
	msgbox Route118_Text_BarnyPostBattle, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Wade::
	trainerbattle_single TRAINER_WADE, Route118_Text_WadeIntro, Route118_Text_WadeDefeat
	msgbox Route118_Text_WadePostBattle, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Dalton::
	trainerbattle_single TRAINER_DALTON_1, Route118_Text_DaltonIntro, Route118_Text_DaltonDefeat, Route118_EventScript_RegisterDalton
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, Route118_EventScript_RematchDalton
	msgbox Route118_Text_DaltonPostBattle, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_RegisterDalton::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox Route118_Text_DaltonRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_DALTON_1
	release
	end

Route118_EventScript_RematchDalton::
	trainerbattle_rematch TRAINER_DALTON_1, Route118_Text_DaltonRematchIntro, Route118_Text_DaltonRematchDefeat
	msgbox Route118_Text_DaltonPostRematch, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Perry::
	trainerbattle_single TRAINER_PERRY, Route118_Text_PerryIntro, Route118_Text_PerryDefeat
	msgbox Route118_Text_PerryPostBattle, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Chester::
	trainerbattle_single TRAINER_CHESTER, Route118_Text_ChesterIntro, Route118_Text_ChesterDefeat
	msgbox Route118_Text_ChesterPostBattle, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Deandre::
	trainerbattle_single TRAINER_DEANDRE, Route118_Text_DeandreIntro, Route118_Text_DeandreDefeat
	msgbox Route118_Text_DeandrePostBattle, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Miles::
	trainerbattle_double TRAINER_MILES_AND_SIERRA, Route118_Text_MilesAndSierraIntro, Route118_Text_MilesAndSierraDefeat, Route118_Text_MilesAndSierraNotEnoughMons
	msgbox Route118_Text_MilesAndSierraPostBattle, MSGBOX_AUTOCLOSE
	end

Route118_EventScript_Sierra::
	trainerbattle_double TRAINER_MILES_AND_SIERRA, Route118_Text_MilesAndSierraIntro, Route118_Text_MilesAndSierraDefeat, Route118_Text_MilesAndSierraNotEnoughMons
	msgbox Route118_Text_MilesAndSierraPostBattle, MSGBOX_AUTOCLOSE
	end

Route118_Text_StevenQuestions:
	.string "STEVEN: Hi, {PLAYER}{KUN}!\p"
	.string "It's me, STEVEN!\n"
	.string "We met in the cave near DEWFORD.\p"
	.string "Have you met many kinds of POKéMON\n"
	.string "since I last saw you?\p"
	.string "There are many, many kinds of POKéMON\n"
	.string "in this wide world of ours.\p"
	.string "If you wanted to raise only your\n"
	.string "favorites, that's fine.\p"
	.string "Perhaps you find it more fun to raise\n"
	.string "all sorts of POKéMON.\p"
	.string "As a TRAINER of POKéMON,\n"
	.string "what do you think?\p"
	.string "Of course, it's not any of my business.\p"
	.string "It would be nice if we were to meet\n"
	.string "again somewhere.$"

Route118_Text_YouAgreeGoodRodIsGood:
	.string "Hmm!\n"
	.string "A GOOD ROD is really good!\p"
	.string "Wouldn't you agree?$"

Route118_Text_IdenticalMindsTakeThis:
	.string "Hmm!\n"
	.string "We're of identical minds!\p"
	.string "Hmm!\n"
	.string "Take this GOOD ROD!$"

Route118_Text_TryYourLuckFishing:
	.string "Wherever there's water, try your luck\n"
	.string "at fishing.$"

Route118_Text_DontYouLikeToFish:
	.string "Don't you like to fish?$"

Route118_Text_TryCatchingMonWithGoodRod:
	.string "Try catching all sorts of POKéMON\n"
	.string "with your GOOD ROD.$"

Route118_Text_CanCrossRiversWithSurf:
	.string "Even if there isn't a boat, you can\n"
	.string "cross rivers and the sea if you have\l"
	.string "a POKéMON that knows SURF.\p"
	.string "POKéMON can be counted on to do so\n"
	.string "much!$"

Route118_Text_RouteSignMauville:
	.string "ROUTE 118\n"
	.string "{LEFT_ARROW} MAUVILLE CITY$"

Route118_Text_RouteSign119:
	.string "ROUTE 118\n"
	.string "{UP_ARROW} ROUTE 119$"

Route118_EventScript_SecondWaveNPC::
	lock
	faceplayer
	goto_if_set FLAG_SECOND_WAVE, Route118_EventScript_SecondWaveNPC_Post
	msgbox Route118_Text_SecondWaveNPC_PreWave, MSGBOX_DEFAULT
	release
	end

Route118_EventScript_SecondWaveNPC_Post::
	msgbox Route118_Text_SecondWaveNPC_PostWave, MSGBOX_DEFAULT
	release
	end

Route118_Text_SecondWaveNPC_PreWave:
	.string "I fish here every morning.\n"
	.string "Lately the catches have been\l"
	.string "different. Species I have never\l"
	.string "hooked before.\p"
	.string "PROF. BIRCH says it is part\n"
	.string "of some big migration event.\p"
	.string "I just hope the fishing\n"
	.string "stays good.$"

Route118_Text_SecondWaveNPC_PostWave:
	.string "I was fishing here last week and\n"
	.string "the water was calm. Normal.\p"
	.string "Then yesterday - schools of\n"
	.string "species I have never seen before.\l"
	.string "Not just one or two. Dozens.\p"
	.string "The first migration was strange\n"
	.string "enough. But this second wave\l"
	.string "feels different. More urgent.\p"
	.string "Whatever is happening out there,\n"
	.string "it is sending everything our way.$"

Route118_Text_BirchSecondWaveCall:
	.string "... ... ... ... ... ...\p"
	.string "PROF. BIRCH: {PLAYER}!\n"
	.string "You are on ROUTE 118?\p"
	.string "Listen, my sensors are going\n"
	.string "haywire. The data from the\l"
	.string "eastern routes is unlike\l"
	.string "anything we have recorded.\p"
	.string "The migration has not slowed.\n"
	.string "It is ACCELERATING.\p"
	.string "Evolved forms are appearing\n"
	.string "where we only saw juveniles\l"
	.string "before. New species entirely.\p"
	.string "I need you to keep your eyes\n"
	.string "open out there. Document\l"
	.string "everything you encounter.\p"
	.string "This is no longer just an\n"
	.string "interesting phenomenon.\l"
	.string "This is a Second Wave.$"

Route118_Text_Girl_PostWave:
	.string "I used to see ELECTRIKE and\n"
	.string "not much else on this route.\p"
	.string "Now there are POKeMON I have\n"
	.string "never seen in any book.\l"
	.string "Some are enormous.\p"
	.string "My little brother wants to\n"
	.string "catch one. I told him to wait\l"
	.string "until he is stronger.$"

Route118_Text_FishermanBeastSighting:
	.string "Strangest thing happened yesterday.\n"
	.string "I was fishing right here, clear sky,\l"
	.string "not a cloud in sight.\p"
	.string "Then I heard thunder. LOUD thunder.\n"
	.string "Rolled across the water like\l"
	.string "something was running on the waves.\p"
	.string "My POKeMON would not come out of\n"
	.string "their POKe BALLS for an hour after.\l"
	.string "Never seen anything like it.$"

Route118_Text_MilesAndSierraIntro:
	.string "MILES: SIERRA and I have been\n"
	.string "studying the migrating POKeMON\l"
	.string "crossing this river!\p"
	.string "SIERRA: A METANG from across\n"
	.string "the sea, a DRATINI from who\l"
	.string "knows where!\p"
	.string "MILES: Battle us and see how\n"
	.string "strong the newcomers are!$"

Route118_Text_MilesAndSierraDefeat:
	.string "MILES: Whoa! Your team is\n"
	.string "incredible!\p"
	.string "SIERRA: Even METANG could not\n"
	.string "hold the line.$"

Route118_Text_MilesAndSierraPostBattle:
	.string "SIERRA: The migration brought\n"
	.string "so many strong POKeMON here.\p"
	.string "MILES: We catch them, train\n"
	.string "them, learn from them. That is\l"
	.string "what TRAINERS do.$"

Route118_Text_MilesAndSierraNotEnoughMons:
	.string "MILES: Hey, we battle as a\n"
	.string "pair! You will need at least\l"
	.string "two POKeMON to face us.$"

