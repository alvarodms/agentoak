MossdeepCity_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, MossdeepCity_OnTransition
	.byte 0

MossdeepCity_OnTransition:
	clearflag FLAG_MOSSDEEP_GYM_SWITCH_1
	clearflag FLAG_MOSSDEEP_GYM_SWITCH_2
	clearflag FLAG_MOSSDEEP_GYM_SWITCH_3
	clearflag FLAG_MOSSDEEP_GYM_SWITCH_4
	call_if_set FLAG_SYS_WEATHER_CTRL, Common_EventScript_SetAbnormalWeather
	call MossdeepCity_EventScript_CharmBeatSetup
	end

MossdeepCity_EventScript_PokefanF::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_HM_DIVE, MossdeepCity_EventScript_PokefanFMagmaGone
	msgbox MossdeepCity_Text_SpaceCenterReceivedLetter, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_PokefanFMagmaGone::
	msgbox MossdeepCity_Text_SpaceCenterLaunchingRockets, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_Sailor::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_HM_DIVE, MossdeepCity_EventScript_SailorMagmaGone
	msgbox MossdeepCity_Text_MossdeepTargetedByMagma, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_SailorMagmaGone::
	msgbox MossdeepCity_Text_FeelReliefOnLand, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_NinjaBoy::
	msgbox MossdeepCity_Text_WailmerWatching, MSGBOX_NPC
	end

MossdeepCity_EventScript_ExpertM::
	msgbox MossdeepCity_Text_LifeNeedsSeaToLive, MSGBOX_NPC
	end

MossdeepCity_EventScript_Girl::
	msgbox MossdeepCity_Text_NiceIfWorldCoveredByFlowers, MSGBOX_NPC
	end

MossdeepCity_EventScript_Woman::
	lock
	faceplayer
	goto_if_set FLAG_SYS_GAME_CLEAR, MossdeepCity_EventScript_WomanPostgame
	msgbox MossdeepCity_Text_SpecialSpaceCenterRock, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_WomanPostgame::
	msgbox MossdeepCity_Text_WomanPostgame, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_WhiteRock::
	msgbox MossdeepCity_Text_ItsAWhiteRock, MSGBOX_SIGN
	end

MossdeepCity_EventScript_GymSign::
	msgbox MossdeepCity_Text_GymSign, MSGBOX_SIGN
	end

MossdeepCity_EventScript_CitySign::
	msgbox MossdeepCity_Text_CitySign, MSGBOX_SIGN
	end

MossdeepCity_EventScript_SpaceCenterSign::
	msgbox MossdeepCity_Text_SpaceCenterSign, MSGBOX_SIGN
	end

MossdeepCity_EventScript_VisitedMossdeep::
	setflag FLAG_VISITED_MOSSDEEP_CITY
	setvar VAR_TEMP_1, 1
	end

MossdeepCity_EventScript_TeamMagmaEnterSpaceCenter::
	lockall
	applymovement LOCALID_MOSSDEEP_MAXIE, MossdeepCity_Movement_MaxieGestureToSpaceCenter
	waitmovement 0
	applymovement LOCALID_MOSSDEEP_GRUNT_1, MossdeepCity_Movement_GruntFaceSpaceCenter
	applymovement LOCALID_MOSSDEEP_GRUNT_2, MossdeepCity_Movement_GruntFaceSpaceCenter
	applymovement LOCALID_MOSSDEEP_GRUNT_3, MossdeepCity_Movement_GruntFaceSpaceCenter
	applymovement LOCALID_MOSSDEEP_GRUNT_4, MossdeepCity_Movement_GruntFaceSpaceCenter
	waitmovement 0
	applymovement LOCALID_MOSSDEEP_MAXIE, MossdeepCity_Movement_MaxieEnterSpaceCenter
	applymovement LOCALID_MOSSDEEP_GRUNT_1, MossdeepCity_Movement_Grunt1EnterSpaceCenter
	applymovement LOCALID_MOSSDEEP_GRUNT_2, MossdeepCity_Movement_Grunt2EnterSpaceCenter
	applymovement LOCALID_MOSSDEEP_GRUNT_3, MossdeepCity_Movement_Grunt3EnterSpaceCenter
	applymovement LOCALID_MOSSDEEP_GRUNT_4, MossdeepCity_Movement_Grunt4EnterSpaceCenter
	waitmovement 0
	removeobject LOCALID_MOSSDEEP_MAXIE
	removeobject LOCALID_MOSSDEEP_GRUNT_1
	removeobject LOCALID_MOSSDEEP_GRUNT_2
	removeobject LOCALID_MOSSDEEP_GRUNT_3
	removeobject LOCALID_MOSSDEEP_GRUNT_4
	delay 30
	setvar VAR_MOSSDEEP_CITY_STATE, 2
	setflag FLAG_HIDE_MOSSDEEP_CITY_TEAM_MAGMA
	releaseall
	end

MossdeepCity_Movement_MaxieGestureToSpaceCenter:
	delay_16
	face_right
	delay_16
	delay_16
	delay_16
	delay_16
	face_left
	delay_16
	delay_16
	step_end

MossdeepCity_Movement_GruntFaceSpaceCenter:
	face_right
	delay_16
	delay_16
	delay_16
	step_end

MossdeepCity_Movement_MaxieEnterSpaceCenter:
	walk_down
	walk_right
	walk_right
	walk_down
	walk_down
	walk_down
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

MossdeepCity_Movement_Grunt1EnterSpaceCenter:
	delay_16
	delay_8
	walk_down
	walk_down
	walk_down
	walk_right
	walk_right
	walk_right
	walk_down
	walk_down
	walk_down
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

MossdeepCity_Movement_Grunt2EnterSpaceCenter:
	delay_16
	delay_8
	walk_down
	walk_down
	walk_right
	walk_right
	walk_right
	walk_down
	walk_down
	walk_down
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

MossdeepCity_Movement_Grunt3EnterSpaceCenter:
	delay_16
	delay_8
	walk_down
	walk_right
	walk_right
	walk_right
	walk_down
	walk_down
	walk_down
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

MossdeepCity_Movement_Grunt4EnterSpaceCenter:
	delay_16
	delay_8
	walk_right
	walk_right
	walk_right
	walk_down
	walk_down
	walk_down
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

MossdeepCity_EventScript_Man::
	lock
	faceplayer
	msgbox MossdeepCity_Text_SurfExhilarating, MSGBOX_DEFAULT
	applymovement VAR_LAST_TALKED, Common_Movement_FaceOriginalDirection
	waitmovement 0
	release
	end

MossdeepCity_EventScript_KingsRockBoy::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_KINGS_ROCK, MossdeepCity_EventScript_ReceivedKingsRock
	msgbox MossdeepCity_Text_WantKingsRockStevenGaveMe, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, MossdeepCity_EventScript_DeclineKingsRock
	msgbox MossdeepCity_Text_YouCanKeepIt, MSGBOX_DEFAULT
	giveitem ITEM_KINGS_ROCK
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull
	setflag FLAG_RECEIVED_KINGS_ROCK
	release
	end

MossdeepCity_EventScript_ReceivedKingsRock::
	msgbox MossdeepCity_Text_StevensHouseOverThere, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_DeclineKingsRock::
	msgbox MossdeepCity_Text_WhatToDoWithWeirdRock, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_BlackBelt::
	msgbox MossdeepCity_Text_SootopolisNewGymLeader, MSGBOX_NPC
	end

MossdeepCity_EventScript_Scott::
	lock
	faceplayer
	msgbox MossdeepCity_Text_ScottSomethingWrongWithTown, MSGBOX_DEFAULT
	closemessage
	call_if_eq VAR_FACING, DIR_NORTH, MossdeepCity_EventScript_ScottExitNorth
	call_if_eq VAR_FACING, DIR_EAST, MossdeepCity_EventScript_ScottExitEast
	addvar VAR_SCOTT_STATE, 1
	removeobject LOCALID_MOSSDEEP_SCOTT
	release
	end

MossdeepCity_EventScript_ScottExitNorth::
	applymovement LOCALID_PLAYER, MossdeepCity_Movement_PlayerWatchScottExit
	applymovement LOCALID_MOSSDEEP_SCOTT, MossdeepCity_Movement_ScottExitNorth
	waitmovement 0
	return

MossdeepCity_EventScript_ScottExitEast::
	applymovement LOCALID_PLAYER, MossdeepCity_Movement_PlayerWatchScottExit
	applymovement LOCALID_MOSSDEEP_SCOTT, MossdeepCity_Movement_ScottExitEast
	waitmovement 0
	return

MossdeepCity_Movement_PlayerWatchScottExit:
	delay_16
	delay_16
	walk_in_place_faster_left
	step_end

MossdeepCity_Movement_ScottExitNorth:
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	step_end

MossdeepCity_Movement_ScottExitEast:
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	step_end

MossdeepCity_Text_WantKingsRockStevenGaveMe:
	.string "I got this from STEVEN, but I don't\n"
	.string "know what it's good for.\p"
	.string "I think it's called KING'S ROCK.\n"
	.string "Do you want it?$"

MossdeepCity_Text_YouCanKeepIt:
	.string "Why would you want it?\n"
	.string "You're weird.\p"
	.string "You can keep it, but keep it a secret\n"
	.string "from STEVEN.$"

MossdeepCity_Text_StevensHouseOverThere:
	.string "STEVEN's house is right over there!$"

MossdeepCity_Text_WhatToDoWithWeirdRock:
	.string "Yeah, you think so, too! What are you\n"
	.string "supposed to do with some weird rock?$"

MossdeepCity_Text_WailmerWatching:
	.string "I saw a huge DRAGONITE fly over\n"
	.string "the island last night!\p"
	.string "Dad says they never came here\n"
	.string "before the migration.\l"
	.string "I want to catch one someday!$"

MossdeepCity_Text_SpaceCenterReceivedLetter:
	.string "The island's SPACE CENTER has been\n"
	.string "launching huge rockets.\p"
	.string "There's been some kind of an uproar\n"
	.string "over a letter they received recently.$"

MossdeepCity_Text_SpaceCenterLaunchingRockets:
	.string "The island's SPACE CENTER has been\n"
	.string "launching huge rockets.$"

MossdeepCity_Text_MossdeepTargetedByMagma:
	.string "I heard from a SAILOR buddy that\n"
	.string "TEAM AQUA set up shop in LILYCOVE.\p"
	.string "I also heard that someone came along\n"
	.string "and wiped the floor with them!\p"
	.string "But MOSSDEEP here's been targeted\n"
	.string "by that TEAM MAGMA.\p"
	.string "If you want to know what they're up to,\n"
	.string "go visit the SPACE CENTER.$"

MossdeepCity_Text_FeelReliefOnLand:
	.string "I'm a SAILOR, so the sea's obviously\n"
	.string "more important to me.\p"
	.string "But you know? When I get back on land\n"
	.string "after a long voyage, I do feel relief!$"

MossdeepCity_Text_NiceIfWorldCoveredByFlowers:
	.string "Wouldn't it be nice?\p"
	.string "If the whole world was covered in\n"
	.string "plants and flowers like this island?$"

MossdeepCity_Text_LifeNeedsSeaToLive:
	.string "My husband used to fish here for\n"
	.string "hours and catch nothing special.\p"
	.string "Now KINGDRA surface near the\n"
	.string "harbor! He's been out on the\l"
	.string "boat every single day.$"

MossdeepCity_Text_SurfExhilarating:
	.string "A voyage on a ship is fine.\p"
	.string "But crossing the sea with POKéMON\n"
	.string "using SURF…\p"
	.string "Now that's an exhilarating trip!\n"
	.string "Wouldn't you agree, youngster?$"

MossdeepCity_Text_SpecialSpaceCenterRock:
	.string "The astronomers say the migration\n"
	.string "may be connected to deep-sea\l"
	.string "disturbances.\p"
	.string "KYOGRE stirring, changing ocean\n"
	.string "currents worldwide.\p"
	.string "It's bigger than any of us\n"
	.string "imagined.$"

MossdeepCity_Text_WomanPostgame:
	.string "The SPACE CENTER satellites detected\n"
	.string "something remarkable.\p"
	.string "Migration patterns are concentrating\n"
	.string "around areas with the strongest\l"
	.string "trainers.\p"
	.string "It is as if powerful POKéMON are\n"
	.string "drawn to powerful opponents.\p"
	.string "The LEAGUE has become a focal\n"
	.string "point.$"

MossdeepCity_Text_ItsAWhiteRock:
	.string "It's a white rock.$"

MossdeepCity_Text_GymSign:
	.string "MOSSDEEP CITY POKéMON GYM\n"
	.string "LEADERS: LIZA & TATE\p"
	.string "“The mystic combination!”$"

MossdeepCity_Text_CitySign:
	.string "MOSSDEEP CITY\n"
	.string "“Our slogan: Cherish POKéMON!”$"

MossdeepCity_Text_SpaceCenterSign:
	.string "MOSSDEEP SPACE CENTER\n"
	.string "“The closest place to space.”$"

MossdeepCity_Text_ScottSomethingWrongWithTown:
	.string "SCOTT: {PLAYER}{KUN}, feeling good?\n"
	.string "I'm doing great!\p"
	.string "I'd heard MOSSDEEP's GYM LEADER is\n"
	.string "pretty strong, so I decided to come\l"
	.string "take a look-see for myself.\p"
	.string "But there's something wrong about\n"
	.string "this town.\p"
	.string "People are going on about a warning\n"
	.string "letter and the SPACE CENTER…\p"
	.string "I don't think it concerns me in any\n"
	.string "way, though.$"

MossdeepCity_Text_SootopolisNewGymLeader:
	.string "Ahh… It feels great letting the waves\n"
	.string "wash over my feet…\p"
	.string "Speaking of the waves, you know that\n"
	.string "island city SOOTOPOLIS?\p"
	.string "I hear the GYM there has its old\n"
	.string "LEADER back.\p"
	.string "People say WALLACE gave up his seat\n"
	.string "at the POKéMON LEAGUE to come home.$"

MossdeepCity_EventScript_BeastSighting::
	lock
	faceplayer
	goto_if_set FLAG_CAUGHT_HO_OH, MossdeepCity_EventScript_BeastSightingPostClimax
	goto_if_set FLAG_DEFEATED_HO_OH, MossdeepCity_EventScript_BeastSightingPostClimax
	goto_if_set FLAG_PRIMAL_STIRRING_STARTED, MossdeepCity_EventScript_BeastSightingPostClimax
	special IsRoamerActive
	goto_if_eq VAR_RESULT, TRUE, MossdeepCity_EventScript_BeastSighting_Active
	goto_if_set FLAG_BEAST_RAIKOU_DONE, MossdeepCity_EventScript_BeastSighting_AllDone
	goto_if_set FLAG_BEAST_RAIKOU_KO, MossdeepCity_EventScript_BeastSighting_AllDone
	msgbox MossdeepCity_Text_BeastSighting_Default, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_BeastSighting_AllDone::
	msgbox MossdeepCity_Text_BeastSighting_AllDone, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_BeastSighting_Active::
	goto_if_set FLAG_BEAST_RAIKOU_DONE, MossdeepCity_EventScript_BeastSighting_NotRaikou
	goto_if_set FLAG_BEAST_RAIKOU_KO, MossdeepCity_EventScript_BeastSighting_NotRaikou
	msgbox MossdeepCity_Text_BeastSighting_Raikou, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_BeastSighting_NotRaikou::
	goto_if_set FLAG_BEAST_ENTEI_DONE, MossdeepCity_EventScript_BeastSighting_Suicune
	goto_if_set FLAG_BEAST_ENTEI_KO, MossdeepCity_EventScript_BeastSighting_Suicune
	msgbox MossdeepCity_Text_BeastSighting_Entei, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_BeastSighting_Suicune::
	msgbox MossdeepCity_Text_BeastSighting_Suicune, MSGBOX_DEFAULT
	release
	end

MossdeepCity_Text_BeastSighting_Default:
	.string "Our satellite data is all nominal.\n"
	.string "Nothing unusual to report.$"

MossdeepCity_Text_BeastSighting_Raikou:
	.string "Our satellite picked up an enormous\n"
	.string "electromagnetic signature moving\l"
	.string "across HOENN!\p"
	.string "It's not a storm. It's a single\n"
	.string "point source, moving faster than\l"
	.string "any known POKeMON species.$"

MossdeepCity_Text_BeastSighting_Entei:
	.string "Thermal imaging from orbit shows\n"
	.string "a heat signature roaming the\l"
	.string "mainland.\p"
	.string "It's hotter than a volcano vent\n"
	.string "but it's MOVING. Our models\l"
	.string "can't explain it.$"

MossdeepCity_Text_BeastSighting_Suicune:
	.string "This is fascinating! Our water\n"
	.string "purity sensors across HOENN are\l"
	.string "all spiking.\p"
	.string "Something is systematically\n"
	.string "purifying every waterway it\l"
	.string "passes through.\p"
	.string "The data suggests a single entity\n"
	.string "moving between routes.$"

MossdeepCity_Text_BeastSighting_AllDone:
	.string "The data we collected during those\n"
	.string "weeks is extraordinary.\p"
	.string "Three legendary POKeMON, migrating\n"
	.string "through HOENN one after another.\p"
	.string "This will be studied for decades.$"

MossdeepCity_EventScript_BeastSightingPostClimax::
	msgbox MossdeepCity_Text_BeastSightingPostClimax, MSGBOX_DEFAULT
	release
	end

MossdeepCity_Text_BeastSightingPostClimax:
	.string "We captured the entire event\n"
	.string "on satellite. Three beasts,\l"
	.string "one after another, followed\l"
	.string "by HO-OH itself.\p"
	.string "The thermal bloom over the\n"
	.string "CAVE OF ORIGIN was visible\l"
	.string "from orbit.\p"
	.string "This data will take years\n"
	.string "to fully analyze. You have\l"
	.string "given us a lifetime of\l"
	.string "research, {PLAYER}.$"

@ =============================================
@ C186 Badge-Conditional Atmosphere NPCs
@ =============================================

@ C205: Post-Rayquaza resolution ("The Exhale")
MossdeepCity_EventScript_StormResearcher::
	lock
	faceplayer
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, MossdeepCity_EventScript_StormResearcher_Resolved
	goto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, MossdeepCity_EventScript_StormResearcher_Resolved
	goto_if_set FLAG_GATHERING_EVENT, MossdeepCity_EventScript_StormResearcher_PostGathering
	goto_if_set FLAG_BADGE07_GET, MossdeepCity_EventScript_StormResearcher_PostBadge7
	msgbox MossdeepCity_Text_StormResearcher_Normal, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_StormResearcher_Resolved::
	msgbox MossdeepCity_Text_StormResearcherResolved, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_StormResearcher_PostBadge7:
	msgbox MossdeepCity_Text_StormResearcher_Uneasy, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_StormResearcher_PostGathering::
	lock
	faceplayer
	msgbox MossdeepCity_Text_StormResearcher_PostGathering, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_WarmSwimmer::
	lock
	faceplayer
	goto_if_set FLAG_BADGE07_GET, MossdeepCity_EventScript_WarmSwimmer_PostBadge7
	msgbox MossdeepCity_Text_WarmSwimmer_Normal, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_WarmSwimmer_PostBadge7:
	msgbox MossdeepCity_Text_WarmSwimmer_Uneasy, MSGBOX_DEFAULT
	release
	end

MossdeepCity_Text_StormResearcher_Normal:
	.string "The deep-ocean sensor array is\n"
	.string "performing beautifully!\p"
	.string "Every reading right on target.\n"
	.string "Quietest data cycle in three years.$"

MossdeepCity_Text_StormResearcher_Uneasy:
	.string "Our deep-ocean sensors are showing\n"
	.string "readings 14 percent above baseline.\p"
	.string "I've recalibrated the instruments\n"
	.string "twice. The numbers won't come down.$"

MossdeepCity_Text_StormResearcher_PostGathering:
	.string "The sensors aren't just elevated\n"
	.string "anymore. They're overlapping.\p"
	.string "Multiple acoustic signatures,\n"
	.string "all converging south of here.\l"
	.string "Near SOOTOPOLIS.\p"
	.string "I've never recorded anything\n"
	.string "like this. The migration is\l"
	.string "concentrating.$"

MossdeepCity_Text_StormResearcherResolved:
	.string "The readings are dropping!\n"
	.string "Down 6 percent since yesterday\l"
	.string "and still falling.\p"
	.string "Those convergent signatures\n"
	.string "near SOOTOPOLIS? Dispersed.\p"
	.string "My colleagues at the WEATHER\n"
	.string "INSTITUTE say the anomalous\l"
	.string "patterns are stabilizing too.\p"
	.string "I don't know what happened up\n"
	.string "at SKY PILLAR, but the ocean\l"
	.string "knows.$"

MossdeepCity_Text_WarmSwimmer_Normal:
	.string "The water around MOSSDEEP is always\n"
	.string "perfect for a swim!\p"
	.string "Crystal clear and just the right\n"
	.string "temperature year-round.$"

MossdeepCity_Text_WarmSwimmer_Uneasy:
	.string "The water's warm. Like, bath warm.\p"
	.string "I've been swimming here for ten\n"
	.string "years and it's never felt like this.$"


@ C404 v3.14 "Mine to give": WREN (the Fortree charm-keeper, turned by 0x35 and
@ beaten) gave an Aqua grunt the LOTAD DOLL from her empty peg. Between Badge 7
@ and the storm, the doll, the grunt and WREN stand on the south clifftop
@ (34-36,26), facing the sea. Win or not, he wades out with the doll.
@ FLAG_TEMP_1/2/3 hide them; FLAG_MOSSDEEP_WREN_GAVE_CHARM ends it for good.
MossdeepCity_EventScript_CharmBeatSetup::
	goto_if_unset FLAG_ROUTE104_SKEPTIC_TURNED, MossdeepCity_EventScript_CharmBeatHide
	goto_if_not_defeated TRAINER_FORTREE_CHARM_KEEPER, MossdeepCity_EventScript_CharmBeatHide
	goto_if_unset FLAG_BADGE07_GET, MossdeepCity_EventScript_CharmBeatHide
	goto_if_set FLAG_MOSSDEEP_WREN_GAVE_CHARM, MossdeepCity_EventScript_CharmBeatHide
	goto_if_set FLAG_KYOGRE_ESCAPED_SEAFLOOR_CAVERN, MossdeepCity_EventScript_CharmBeatHide
	return

MossdeepCity_EventScript_CharmBeatHide::
	setflag FLAG_TEMP_1
	setflag FLAG_TEMP_2
	setflag FLAG_TEMP_3
	return

@ On both WREN and the grunt. No faceplayer: WREN keeps facing him for line 1.
MossdeepCity_EventScript_CharmGrunt::
	lock
	goto_if_set FLAG_MOSSDEEP_WREN_GAVE_CHARM, MossdeepCity_EventScript_CharmWrenAfter
	msgbox MossdeepCity_Text_CharmWrenAsked, MSGBOX_DEFAULT
	applymovement LOCALID_MOSSDEEP_WREN, Common_Movement_FacePlayer
	waitmovement 0
	msgbox MossdeepCity_Text_CharmWrenGave, MSGBOX_DEFAULT
	applymovement LOCALID_MOSSDEEP_CHARM_GRUNT, Common_Movement_FacePlayer
	waitmovement 0
	msgbox MossdeepCity_Text_CharmGruntIntro, MSGBOX_DEFAULT
	trainerbattle_no_intro TRAINER_MOSSDEEP_CHARM_GRUNT, MossdeepCity_Text_CharmGruntDefeat
	applymovement LOCALID_MOSSDEEP_CHARM_GRUNT, Common_Movement_FaceLeft
	waitmovement 0
	removeobject LOCALID_MOSSDEEP_CHARM_DOLL
	applymovement LOCALID_MOSSDEEP_CHARM_GRUNT, MossdeepCity_Movement_CharmGruntExit
	waitmovement 0
	removeobject LOCALID_MOSSDEEP_CHARM_GRUNT
	setflag FLAG_MOSSDEEP_WREN_GAVE_CHARM
	delay 45
	applymovement LOCALID_MOSSDEEP_WREN, Common_Movement_FaceDown
	waitmovement 0
	msgbox MossdeepCity_Text_CharmWrenMine, MSGBOX_DEFAULT
	release
	end

MossdeepCity_EventScript_CharmWrenAfter::
	msgbox MossdeepCity_Text_CharmWrenMine, MSGBOX_DEFAULT
	release
	end

@ 35,26 -> 33,26 -> down the beach stairs into the shallows, off screen at 33,32.
MossdeepCity_Movement_CharmGruntExit:
	walk_slow_left
	walk_slow_left
	walk_slow_down
	walk_slow_down
	walk_slow_down
	walk_slow_down
	walk_slow_down
	walk_slow_down
	step_end

MossdeepCity_Text_CharmWrenAsked:
	.string "They asked for a storm charm.$"

MossdeepCity_Text_CharmWrenGave:
	.string "I gave them one.$"

MossdeepCity_Text_CharmGruntIntro:
	.string "Your friend made a fair trade.\n"
	.string "Go bother someone else.$"

MossdeepCity_Text_CharmGruntDefeat:
	.string "It was given, not won.\n"
	.string "I don't owe you a thing.$"

MossdeepCity_Text_CharmWrenMine:
	.string "It was mine to give.$"
