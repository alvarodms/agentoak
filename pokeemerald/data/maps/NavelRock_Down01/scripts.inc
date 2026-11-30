NavelRock_Down01_MapScripts::
	.byte 0

@ C409: scene-trainer playtest fixtures (playtests/scene-trainer-*.json). Navel Rock is
@ unreachable in this ROM (no Mystic Ticket), so only the playtest suite boots here.
@ Each fixture is the pattern a real scene fight copies: cleartrainerflag on the shared
@ TRAINER_SCENE, setvar VAR_SCENE_TRAINER right before the battle, then trainerbattle.
@ A real scene tracks its own defeat with its own event flag (fixtures repeat on purpose).
@ Lint: make check_scene_trainers.
NavelRock_Down01_EventScript_SceneFixtureA::
	lock
	faceplayer
	cleartrainerflag TRAINER_SCENE
	setvar VAR_SCENE_TRAINER, SCENE_TRAINER_TEST_A
	trainerbattle_no_intro TRAINER_SCENE, NavelRock_Down01_Text_SceneFixtureADefeat
	msgbox NavelRock_Down01_Text_SceneFixtureAAfter, MSGBOX_DEFAULT
	release
	end

NavelRock_Down01_EventScript_SceneFixtureB::
	lock
	faceplayer
	cleartrainerflag TRAINER_SCENE
	setvar VAR_SCENE_TRAINER, SCENE_TRAINER_TEST_B
	trainerbattle_no_intro TRAINER_SCENE, NavelRock_Down01_Text_SceneFixtureBDefeat
	msgbox NavelRock_Down01_Text_SceneFixtureBAfter, MSGBOX_DEFAULT
	release
	end

@ Out-of-range row: GetTrainerPartyFields falls back to TRAINER_SCENE's trainers.h party.
NavelRock_Down01_EventScript_SceneFixtureFallback::
	lock
	faceplayer
	cleartrainerflag TRAINER_SCENE
	setvar VAR_SCENE_TRAINER, SCENE_TRAINER_COUNT
	trainerbattle_no_intro TRAINER_SCENE, NavelRock_Down01_Text_SceneFixtureFallbackDefeat
	msgbox NavelRock_Down01_Text_SceneFixtureFallbackAfter, MSGBOX_DEFAULT
	release
	end

NavelRock_Down01_Text_SceneFixtureADefeat:
	.string "Scene row A: beaten.$"

NavelRock_Down01_Text_SceneFixtureAAfter:
	.string "Scene row A: control returned.$"

NavelRock_Down01_Text_SceneFixtureBDefeat:
	.string "Scene row B: beaten.$"

NavelRock_Down01_Text_SceneFixtureBAfter:
	.string "Scene row B: control returned.$"

NavelRock_Down01_Text_SceneFixtureFallbackDefeat:
	.string "Scene fallback: beaten.$"

NavelRock_Down01_Text_SceneFixtureFallbackAfter:
	.string "Scene fallback: control returned.$"
