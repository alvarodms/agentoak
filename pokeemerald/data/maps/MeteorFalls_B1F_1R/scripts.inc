MeteorFalls_B1F_1R_MapScripts::
	.byte 0

MeteorFalls_B1F_1R_EventScript_QuestResearcher::
	lock
	faceplayer
	goto_if_set FLAG_BIRCH_QUEST_METEOR, MeteorFalls_B1F_1R_EventScript_ResearcherPostQuest
	goto_if_unset FLAG_BIRCH_QUEST_WEATHER, MeteorFalls_B1F_1R_EventScript_ResearcherDefault
	goto_if_unset FLAG_BIRCH_QUEST_SLAB, MeteorFalls_B1F_1R_EventScript_ResearcherDefault
	goto_if_unset FLAG_BIRCH_QUEST_COZMO, MeteorFalls_B1F_1R_EventScript_ResearcherDefault
	checkitemspace ITEM_RARE_CANDY, 3
	goto_if_eq VAR_RESULT, FALSE, MeteorFalls_B1F_1R_EventScript_ResearcherNoRoom
	msgbox MeteorFalls_B1F_1R_Text_ResearcherQuestActive, MSGBOX_DEFAULT
	giveitem ITEM_RARE_CANDY, 3
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull
	setflag FLAG_BIRCH_QUEST_METEOR
	release
	end

MeteorFalls_B1F_1R_EventScript_ResearcherNoRoom::
	msgbox MeteorFalls_B1F_1R_Text_ResearcherNoRoom, MSGBOX_DEFAULT
	release
	end

MeteorFalls_B1F_1R_Text_ResearcherNoRoom:
	.string "{PLAYER}! Your BAG is full.\n"
	.string "Make some room first. Trust me.$"

MeteorFalls_B1F_1R_EventScript_ResearcherDefault::
	msgbox MeteorFalls_B1F_1R_Text_ResearcherDefault, MSGBOX_DEFAULT
	release
	end

MeteorFalls_B1F_1R_EventScript_ResearcherPostQuest::
	msgbox MeteorFalls_B1F_1R_Text_ResearcherPostQuest, MSGBOX_DEFAULT
	release
	end

MeteorFalls_B1F_1R_Text_ResearcherDefault:
	.string "I am studying the meteorite\n"
	.string "formations in this cave.\p"
	.string "The readings are unusual.\n"
	.string "Something deep underground\l"
	.string "is emitting energy.$"

MeteorFalls_B1F_1R_Text_ResearcherQuestActive:
	.string "{PLAYER}! Down here!\p"
	.string "I am PROF. BIRCH's research\n"
	.string "assistant. He sent me ahead\l"
	.string "when the data converged.\p"
	.string "Look at the cave wall.\n"
	.string "See that faint glow?\p"
	.string "That is the meteorite's\n"
	.string "core. Still embedded in\l"
	.string "the rock.\p"
	.string "And the GIBLE... they came\n"
	.string "all the way from SINNOH.\l"
	.string "Thousands of miles, across\l"
	.string "an ocean.\p"
	.string "They are gathered around\n"
	.string "the meteorite like it is\l"
	.string "a campfire. Drawn to it.\p"
	.string "This is the epicenter,\n"
	.string "{PLAYER}.\p"
	.string "The meteorite is not\n"
	.string "dangerous. It is more\l"
	.string "like... a heartbeat.\p"
	.string "The earth pulsing. And the\n"
	.string "POKeMON answered.\p"
	.string "Go tell PROF. BIRCH what\n"
	.string "we found. I will stay and\l"
	.string "document everything.\p"
	.string "Take these. You have\n"
	.string "earned them.$"

MeteorFalls_B1F_1R_Text_ResearcherPostQuest:
	.string "The GIBLE are still here.\n"
	.string "Three of them now, sleeping\l"
	.string "against the cave wall.\p"
	.string "I think this is their home\n"
	.string "now. HOENN is their home.$"

@ C315: crystal Treecko den cue
MeteorFalls_B1F_1R_EventScript_GroovedStone::
	goto_if_set FLAG_DEN_METEOR_STEVEN_CHALK, MeteorFalls_B1F_1R_EventScript_GroovedStoneOld
	goto_if_set FLAG_CAUGHT_METEOR_FALLS_CRYSTAL_TREECKO, MeteorFalls_B1F_1R_EventScript_GroovedStoneChalk
MeteorFalls_B1F_1R_EventScript_GroovedStoneOld::
	msgbox MeteorFalls_B1F_1R_Text_GroovedStone, MSGBOX_SIGN
	end

@ C336: Steven passed here on his way to answer the chalk note in B1F_2R
MeteorFalls_B1F_1R_EventScript_GroovedStoneChalk::
	msgbox MeteorFalls_B1F_1R_Text_GroovedStoneChalk, MSGBOX_SIGN
	end

MeteorFalls_B1F_1R_Text_GroovedStone:
	.string "Neat, shallow grooves are cut\n"
	.string "into this meteorite chunk.\p"
	.string "Something has been sharpening\n"
	.string "itself on this stone.\p"
	.string "The cuts are too clean\n"
	.string "for claws.$"

MeteorFalls_B1F_1R_Text_GroovedStoneChalk:
	.string "Neat, shallow grooves are cut\n"
	.string "into this meteorite chunk.\p"
	.string "Fresh chalk dust lies on it.\n"
	.string "Neat footprints lead back\l"
	.string "toward the inner chamber.$"
