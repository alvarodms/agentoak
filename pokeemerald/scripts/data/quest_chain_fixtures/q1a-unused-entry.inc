@ fixture: {"rule":"Q1a","step":{"step":"q1a-plant","gate":"FLAG_TEMP_1","entry":"LittlerootTown_ProfessorBirchsLab QuestChainFixture_UnusedEntry","state":{"set":[],"unset":[]}}}
@ Q1a plant (C429): the script reaches its gate (Q1b passes), but no object/coord/bg event or map_script of
@ LittlerootTown_ProfessorBirchsLab uses the label, so no player can ever run it. Must FAIL Q1a only.
QuestChainFixture_UnusedEntry::
	setflag FLAG_TEMP_1
	end
