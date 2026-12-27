# GBA rom header
TITLE       := POKEMON EMER
GAME_CODE   := BPEE
MAKER_CODE  := 01
REVISION    := 0
MODERN      ?= 0
KEEP_TEMPS  ?= 0

# `File name`.gba ('_modern' will be appended to the modern builds)
FILE_NAME := pokeemerald
BUILD_DIR := build

# Builds the ROM using a modern compiler
MODERN      ?= 0
# Compares the ROM to a checksum of the original - only makes sense using when non-modern
COMPARE     ?= 0

ifeq (modern,$(MAKECMDGOALS))
  MODERN := 1
endif
ifeq (compare,$(MAKECMDGOALS))
  COMPARE := 1
endif

# Default make rule
all: rom

# Toolchain selection
TOOLCHAIN := $(DEVKITARM)
# don't use dkP's base_tools anymore
# because the redefinition of $(CC) conflicts
# with when we want to use $(CC) to preprocess files
# thus, manually create the variables for the bin
# files, or use arm-none-eabi binaries on the system
# if dkP is not installed on this system
ifneq (,$(TOOLCHAIN))
  ifneq ($(wildcard $(TOOLCHAIN)/bin),)
    export PATH := $(TOOLCHAIN)/bin:$(PATH)
  endif
endif

PREFIX := arm-none-eabi-
OBJCOPY := $(PREFIX)objcopy
OBJDUMP := $(PREFIX)objdump
AS := $(PREFIX)as
LD := $(PREFIX)ld

EXE :=
ifeq ($(OS),Windows_NT)
  EXE := .exe
endif

# use arm-none-eabi-cpp for macOS
# as macOS's default compiler is clang
# and clang's preprocessor will warn on \u
# when preprocessing asm files, expecting a unicode literal
# we can't unconditionally use arm-none-eabi-cpp
# as installations which install binutils-arm-none-eabi
# don't come with it
ifneq ($(MODERN),1)
  ifeq ($(shell uname -s),Darwin)
    CPP := $(PREFIX)cpp
  else
    CPP := $(CC) -E
  endif
else
  CPP := $(PREFIX)cpp
endif

ROM_NAME := $(FILE_NAME).gba
OBJ_DIR_NAME := $(BUILD_DIR)/emerald
MODERN_ROM_NAME := $(FILE_NAME)_modern.gba
MODERN_OBJ_DIR_NAME := $(BUILD_DIR)/modern

ELF_NAME := $(ROM_NAME:.gba=.elf)
MAP_NAME := $(ROM_NAME:.gba=.map)
MODERN_ELF_NAME := $(MODERN_ROM_NAME:.gba=.elf)
MODERN_MAP_NAME := $(MODERN_ROM_NAME:.gba=.map)

# Pick our active variables
ifeq ($(MODERN),0)
  ROM := $(ROM_NAME)
  OBJ_DIR := $(OBJ_DIR_NAME)
else
  ROM := $(MODERN_ROM_NAME)
  OBJ_DIR := $(MODERN_OBJ_DIR_NAME)
endif
# C339 playtest ROM (`make playtest`): den-tour new game, own ROM name and object dir
PLAYTEST ?= 0
ifeq ($(PLAYTEST),1)
  ROM := $(FILE_NAME)_playtest.gba
  OBJ_DIR := $(BUILD_DIR)/playtest
endif
# C343 coda playtest ROM (`make playtest_coda`): Red Ink coda new game, own ROM name and object dir
ifeq ($(PLAYTEST),2)
  ROM := $(FILE_NAME)_playtest_coda.gba
  OBJ_DIR := $(BUILD_DIR)/playtest_coda
endif
ELF := $(ROM:.gba=.elf)
MAP := $(ROM:.gba=.map)
SYM := $(ROM:.gba=.sym)

# Commonly used directories
C_SUBDIR = src
ASM_SUBDIR = asm
DATA_SRC_SUBDIR = src/data
DATA_ASM_SUBDIR = data
SONG_SUBDIR = sound/songs
MID_SUBDIR = sound/songs/midi

C_BUILDDIR = $(OBJ_DIR)/$(C_SUBDIR)
ASM_BUILDDIR = $(OBJ_DIR)/$(ASM_SUBDIR)
DATA_ASM_BUILDDIR = $(OBJ_DIR)/$(DATA_ASM_SUBDIR)
SONG_BUILDDIR = $(OBJ_DIR)/$(SONG_SUBDIR)
MID_BUILDDIR = $(OBJ_DIR)/$(MID_SUBDIR)

SHELL := bash -o pipefail

# Set flags for tools
ASFLAGS := -mcpu=arm7tdmi --defsym MODERN=$(MODERN)

INCLUDE_DIRS := include
INCLUDE_CPP_ARGS := $(INCLUDE_DIRS:%=-iquote %)
INCLUDE_SCANINC_ARGS := $(INCLUDE_DIRS:%=-I %)

O_LEVEL ?= 2
CPPFLAGS := $(INCLUDE_CPP_ARGS) -Wno-trigraphs -DMODERN=$(MODERN)
ifneq ($(PLAYTEST),0)
  CPPFLAGS += -DPLAYTEST=$(PLAYTEST)
endif
ifeq ($(MODERN),0)
  CPPFLAGS += -I tools/agbcc/include -I tools/agbcc -nostdinc -undef -std=gnu89
  CC1 := tools/agbcc/bin/agbcc$(EXE)
  override CFLAGS += -mthumb-interwork -Wimplicit -Wparentheses -Werror -O$(O_LEVEL) -fhex-asm -g
  LIBPATH := -L ../../tools/agbcc/lib
  LIB := $(LIBPATH) -lgcc -lc -L../../libagbsyscall -lagbsyscall
else
  # Note: The makefile must be set up to not call these if modern == 0
  MODERNCC := $(PREFIX)gcc
  PATH_MODERNCC := PATH="$(PATH)" $(MODERNCC)
  CC1 := $(shell $(PATH_MODERNCC) --print-prog-name=cc1) -quiet
  override CFLAGS += -mthumb -mthumb-interwork -O$(O_LEVEL) -mabi=apcs-gnu -mtune=arm7tdmi -march=armv4t -fno-toplevel-reorder -Wno-pointer-to-int-cast
  LIBPATH := -L "$(dir $(shell $(PATH_MODERNCC) -mthumb -print-file-name=libgcc.a))" -L "$(dir $(shell $(PATH_MODERNCC) -mthumb -print-file-name=libnosys.a))" -L "$(dir $(shell $(PATH_MODERNCC) -mthumb -print-file-name=libc.a))"
  LIB := $(LIBPATH) -lc -lnosys -lgcc -L../../libagbsyscall -lagbsyscall
endif
# Enable debug info if set
ifeq ($(DINFO),1)
  override CFLAGS += -g
endif

# Variable filled out in other make files
AUTO_GEN_TARGETS :=
include make_tools.mk
# Tool executables
GFX       := $(TOOLS_DIR)/gbagfx/gbagfx$(EXE)
WAV2AGB   := $(TOOLS_DIR)/wav2agb/wav2agb$(EXE)
MID       := $(TOOLS_DIR)/mid2agb/mid2agb$(EXE)
SCANINC   := $(TOOLS_DIR)/scaninc/scaninc$(EXE)
PREPROC   := $(TOOLS_DIR)/preproc/preproc$(EXE)
RAMSCRGEN := $(TOOLS_DIR)/ramscrgen/ramscrgen$(EXE)
FIX       := $(TOOLS_DIR)/gbafix/gbafix$(EXE)
MAPJSON   := $(TOOLS_DIR)/mapjson/mapjson$(EXE)
JSONPROC  := $(TOOLS_DIR)/jsonproc/jsonproc$(EXE)

PERL := perl
SHA1 := $(shell { command -v sha1sum || command -v shasum; } 2>/dev/null) -c

MAKEFLAGS += --no-print-directory

# Clear the default suffixes
.SUFFIXES:
# Don't delete intermediate files
.SECONDARY:
# Delete files that weren't built properly
.DELETE_ON_ERROR:

RULES_NO_SCAN += libagbsyscall clean clean-assets tidy tidymodern tidynonmodern generated clean-generated
# playtest/playtest_coda only re-invoke make (PLAYTEST=1/2 rom), which does the scanning itself
RULES_NO_SCAN += playtest playtest_coda check_playtest_build
.PHONY: all rom modern compare playtest playtest_coda check_playtest_build check_trainers check_ascii check_scripts check_flags check_encounters check_e4_rematches check_palettes check_bosses check_dens check_gifts check_gift_results check_text_width check_doubles check_trainer_slots check_flag_values check_matchcall_len check_object_tiles check_object_reach check_encounter_odds check_playtest check_beat_visibility check_beats check_species check_evolution check_map_scan check_battle_weather report_partner_typing report_obj_gfx_slots report_memory_budget report_scene_boxes check_generate_trainer check_new_beat check_coord_triggers check_world_graph check_quest_chain check_scene_trainers check_intent check_memory check_cry_ids check_box_budget check_switchin_abilities check_scene_approach check_all check_all_quick gate
.PHONY: $(RULES_NO_SCAN)

# Trainer data validation
check_trainers:
	@bash scripts/check_trainers.sh

# Non-ASCII guard for .inc data files
check_ascii:
	@if grep -rPn '[^\x00-\x7F]' data/ --include='*.inc'; then \
		echo "ERROR: Non-ASCII characters found in .inc files"; \
		exit 1; \
	else \
		echo "check_ascii: all .inc files clean"; \
	fi

# Guard against en dashes, em dashes, and other non-charmap Unicode in scripts
# Note: curly quotes and ellipsis ARE valid charmap characters and should not be flagged
check_scripts:
	@echo "Checking scripts for non-charmap characters..."
	@HITS=$$(LC_ALL=C grep -rPn --include=scripts.inc '\xe2\x80[\x93\x94]' data/maps | grep -vP '^[^:]+:[0-9]+:\s*@'); \
	if [ -n "$$HITS" ]; then \
		echo "$$HITS"; \
		echo "ERROR: En dashes or em dashes found in script files above (use -- instead)"; \
		exit 1; \
	else \
		echo "All script files clean."; \
	fi

# Flag pairing (C336): every custom flag is both read and set
check_flags:
	@node scripts/check_flag_pairs.cjs --selftest
	@node scripts/check_flag_pairs.cjs

# Encounter table validation
check_encounters:
	@bash scripts/check_encounters.sh

# E4 rematch data validation
check_e4_rematches:
	@bash scripts/check_e4_rematches.sh

# Palette regression guard (Hoenn forms: vanilla reversion + checksum manifest)
check_palettes:
	@bash scripts/check_palettes.sh

# Boss species ownership guard (#193): fails on any unaccepted boss species share
check_bosses:
	@node scripts/audit_boss_species.cjs --strict

# Static den wiring guard (C319): StaticDen macros, temp flags, caught flags
check_dens:
	@node scripts/check_dens.cjs --selftest && node scripts/check_dens.cjs

# Gift / static species guard (C320): vanilla vs _HOENN form in givemon/setwildbattle/showmonpic
check_gifts:
	@node scripts/check_gifts.cjs --selftest
	@node scripts/check_gifts.cjs

# Gift result guard (C456): every giveitem tests VAR_RESULT, so a full Bag never loses an item
check_gift_results:
	@node scripts/check_gift_results.cjs --selftest && node scripts/check_gift_results.cjs

# Dialogue width guard (C321): new/changed .string lines must fit 208px (FONT_NORMAL widths).
# --pages (C454): no line in any text may be drawn below the message window
check_text_width:
	@node scripts/check_text_width.cjs --selftest
	@node scripts/check_text_width.cjs --pages
	@node scripts/check_text_width.cjs --diff

# Doubles wiring guard (C323): trainerbattle_double targets are doubleBattle trainers with >=2 mons
check_doubles:
	@node scripts/check_doubles.cjs --selftest && node scripts/check_doubles.cjs

# Trainer ID budget (C327): lists zero-reference trainer IDs, guards reclaimed slots
check_trainer_slots:
	@node scripts/check_trainer_slots.cjs --selftest
	@node scripts/check_trainer_slots.cjs

# Flag value ledger (C334): no two flags share a bit, no FLAG_UNUSED_* referenced, registered block fits
check_flag_values:
	@node scripts/check_flag_values.cjs --selftest
	@node scripts/check_flag_values.cjs

# Pokenav Birch call byte budget (C332): runtime-joined dex rating + field notes + red ink report must fit gStringVar4
check_matchcall_len:
	@node scripts/check_matchcall_len.cjs --selftest
	@node scripts/check_matchcall_len.cjs

# Scripted NPC destination tiles (C338): setobjectxyperm/setobjectxy/DexBelieverPlace land on walkable, warp-free, unoccupied tiles
check_object_tiles:
	@node scripts/check_object_tiles.cjs --selftest && node scripts/check_object_tiles.cjs

# On-foot NPC reach (C416): REQUIRED maps' warps + scripted NPCs reachable/talkable on foot (R1); no NPC stands on the sea (R2)
check_object_reach:
	@node scripts/check_object_reach.cjs --selftest && node scripts/check_object_reach.cjs

# Map tile scanner (C357): selftest for scripts/map_scan.cjs (tile lookup, markers, MAPGRID mask guard, must-fail cases)
check_map_scan:
	@node scripts/map_scan.cjs --selftest

# Red Ink reachability floors (C348): the four page species stay findable (stand-in for DexNav)
check_encounter_odds:
	@node scripts/check_encounter_odds.cjs --selftest && node scripts/check_encounter_odds.cjs

# Den-tour playtest preset guard (C341): prerequisites set, no beat pre-triggered, den-route hide flags covered
check_playtest:
	@node scripts/check_playtest.cjs --selftest && node scripts/check_playtest.cjs

# Postgame beat visibility guard (C354): hide-flag wiring, same-visit catch, object tile
check_beat_visibility:
	@node scripts/check_beat_visibility.cjs --selftest && node scripts/check_beat_visibility.cjs

# Beat manifest guard (C367): scripts/beats.json rows B0-B4 (playtests, flags, D1 maps, stranger text)
check_beats:
	@node scripts/check_beats.cjs --selftest && node scripts/check_beats.cjs

# Battle weather table guard (C385): sTrainerBattleWeather rows defined, not rematch slots, mapped, covered by playtests
# Partner-typing report (C393, report-only, NOT in check_all): foe moves every in-game partner resists, mismatched partner screens
report_partner_typing:
	@node scripts/check_partner_typing.cjs --selftest && node scripts/check_partner_typing.cjs

# Object gfx id budget (C394, report-only, NOT in check_all): NUM_OBJ_EVENT_GFX vs the 239 ceiling, reclaimable UNUSED_/DOLL ids
report_obj_gfx_slots:
	@node scripts/check_obj_gfx_slots.cjs --selftest && node scripts/check_obj_gfx_slots.cjs

# Memory budget report (C400, report-only, NOT in check_all): line caps, long bullets, stale "verified C<n>" stamps from memory/memory-budgets.json
report_memory_budget:
	@node scripts/check_memory_budget.cjs --selftest && node scripts/check_memory_budget.cjs

# Which scenes talk the most: boxes, pages and A-presses per scene script (C450; report-only, not in check_all)
report_scene_boxes:
	@node scripts/report_scene_boxes.cjs --selftest && node scripts/report_scene_boxes.cjs

check_battle_weather:
	@node scripts/check_battle_weather.cjs --selftest && node scripts/check_battle_weather.cjs

# Trainer generator selftest (C385; scene mode C409): create/modify/reclaim/scene transforms on planted text, reclaim + scene refusals
check_generate_trainer:
	@node scripts/generate_trainer.cjs --selftest

# Beat scaffolder (C405): planted refusals + sound fixture, v3.14 strip/regenerate parity, no TODO(new_beat) stub or skeleton in the live tree
check_new_beat:
	@node scripts/new_beat.cjs --selftest && node scripts/new_beat.cjs scripts/beat_configs/v314-mine-to-give.json --parity && node scripts/new_beat.cjs scripts/beat_configs/v315-same-as-every-evening.json --parity && node scripts/new_beat.cjs --lint-todos

# Immediate coord-trigger guard (C408): a "var": "0" trigger runs RunScriptImmediately, so no reachable lock/msgbox/movement/delay; C411 second pass: the same for ON_LOAD/ON_TRANSITION/ON_RESUME/ON_RETURN_TO_FIELD/ON_DIVE_WARP/ON_WARP_INTO map scripts
check_coord_triggers:
	@node scripts/check_coord_triggers.cjs --selftest && node scripts/check_coord_triggers.cjs

# Cry-row guard (C440): gSpeciesIdToCryId values are 0-based gCryTable rows (Kanto/Johto base SPECIES_X - 1, Hoenn base the literal row), every custom species declared in CUSTOM_BASE
check_cry_ids:
	@node scripts/check_cry_ids.cjs --selftest && node scripts/check_cry_ids.cjs

# Box-budget lint (C451): scenes in scripts/data/box_budgets.json stay within their page and A-press limits (counted by report_scene_boxes.cjs)
check_box_budget:
	@node scripts/check_box_budget.cjs --selftest && node scripts/check_box_budget.cjs

# Switch-in message guard (C446): an ability script pushed from ABILITYEFFECT_ON_SWITCHIN must test and set switchInMsgShown, or it repeats forever on a mid-battle switch
check_switchin_abilities:
	@node scripts/check_switchin_abilities.cjs --selftest && node scripts/check_switchin_abilities.cjs

# Scene-approach guard (C453): every way to the actor of a beats.json approach stage crosses a trigger, or is an accepted hole with a reason
check_scene_approach:
	@node scripts/check_scene_approach.cjs --selftest && node scripts/check_scene_approach.cjs --check

# World-graph guard (C424): W1 every map with hack content is reachable from Littleroot (warps, connections, script warps, setholewarp, fly, C warps), W2 every warp_event sits on a tile that can fire it
check_world_graph:
	@node scripts/check_world_graph.cjs --selftest && node scripts/check_world_graph.cjs

# Quest-chain liveness (C428-C429): every saga gate reached from its entry under every side-quest history and every catch/beat outcome
check_quest_chain:
	@node scripts/check_quest_chain.cjs --selftest && node scripts/check_quest_chain.cjs

# Scene-trainer guard (C409): every SCENE_TRAINER_* row is set right before a TRAINER_SCENE battle, no defeat checks or sighting on the shared ID, party reads go through GetTrainerPartyFields
check_scene_trainers:
	@node scripts/check_scene_trainers.cjs --selftest && node scripts/check_scene_trainers.cjs

# Intent invariants (C411): strategy-notes "Intent invariants" I1-I5 (Victory Road FACE_DOWN, shelf "two", Mt. Pyre lantern, empty peg, page-3 doubt readers) fail the build if "fixed"
check_intent:
	@node scripts/check_intent.cjs --selftest && node scripts/check_intent.cjs

# Memory claim checker (C390): artifact tags, memory/claims.json, symbol refs in strategy-notes/codebase-facts
check_memory:
	@node scripts/check_memory_claims.cjs --selftest && node scripts/check_memory_claims.cjs

# Species registration completeness check
check_species:
	@echo "Checking species registration..."
	@FAIL=0; \
	for species in RIOLU LUCARIO WEAVILE GIBLE GABITE GARCHOMP CORSOLA_HOENN GROWLITHE_HOENN ARCANINE_HOENN DUSKNOIR HONCHKROW FROSLASS MAMOSWINE BAGON_HOENN VULPIX_HOENN NINETALES_HOENN FARIGIRAF; do \
		echo "--- SPECIES_$$species ---"; \
		./scripts/check_species_registration.sh "SPECIES_$$species" || FAIL=1; \
		echo ""; \
	done; \
	if [ $$FAIL -eq 1 ]; then echo "Some species have registration gaps."; exit 1; fi; \
	echo "All species fully registered!"

# Evolution consistency validation
check_evolution:
	@bash scripts/check_evolution_consistency.sh

# Run all validation checks
check_all: check_species check_encounters check_e4_rematches check_evolution check_trainers check_palettes check_bosses check_dens check_gifts check_gift_results check_text_width check_doubles check_trainer_slots check_flag_values check_flags check_matchcall_len check_object_tiles check_object_reach check_encounter_odds check_playtest check_beat_visibility check_beats check_map_scan check_battle_weather check_generate_trainer check_new_beat check_coord_triggers check_cry_ids check_box_budget check_switchin_abilities check_scene_approach check_world_graph check_quest_chain check_scene_trainers check_intent check_memory
	@echo ""
	@echo "=== All validation checks passed ==="

check_all_quick: check_scripts check_species check_trainers
	@echo ""
	@echo "=== Quick validation checks passed ==="

# Mirrors the runner's harness gate (vitest + tsc over src/emulator and playtests/) plus the lints; no ROM build (C422)
gate:
	cd .. && npx vitest run
	cd .. && npx tsc --noEmit
	$(MAKE) -k check_all
	@echo "=== gate passed ==="

infoshell = $(foreach line, $(shell $1 | sed "s/ /__SPACE__/g"), $(info $(subst __SPACE__, ,$(line))))

# Check if we need to scan dependencies based on the chosen rule OR user preference
NODEP ?= 0
# Check if we need to pre-build tools and generate assets based on the chosen rule.
SETUP_PREREQS ?= 1
# Disable dependency scanning for rules that don't need it.
ifneq (,$(MAKECMDGOALS))
  ifeq (,$(filter-out $(RULES_NO_SCAN),$(MAKECMDGOALS)))
    NODEP := 1
    SETUP_PREREQS := 0
  endif
endif

.SHELLSTATUS ?= 0

ifeq ($(SETUP_PREREQS),1)
  # If set on: Default target or a rule requiring a scan
  # Forcibly execute `make tools` since we need them for what we are doing.
  $(foreach line, $(shell $(MAKE) -f make_tools.mk | sed "s/ /__SPACE__/g"), $(info $(subst __SPACE__, ,$(line))))
  ifneq ($(.SHELLSTATUS),0)
    $(error Errors occurred while building tools. See error messages above for more details)
  endif
  # Oh and also generate mapjson sources before we use `SCANINC`.
  $(foreach line, $(shell $(MAKE) generated | sed "s/ /__SPACE__/g"), $(info $(subst __SPACE__, ,$(line))))
  ifneq ($(.SHELLSTATUS),0)
    $(error Errors occurred while generating map-related sources. See error messages above for more details)
  endif
endif

# Collect sources
C_SRCS_IN := $(wildcard $(C_SUBDIR)/*.c $(C_SUBDIR)/*/*.c $(C_SUBDIR)/*/*/*.c)
C_SRCS := $(foreach src,$(C_SRCS_IN),$(if $(findstring .inc.c,$(src)),,$(src)))
C_OBJS := $(patsubst $(C_SUBDIR)/%.c,$(C_BUILDDIR)/%.o,$(C_SRCS))

C_ASM_SRCS := $(wildcard $(C_SUBDIR)/*.s $(C_SUBDIR)/*/*.s $(C_SUBDIR)/*/*/*.s)
C_ASM_OBJS := $(patsubst $(C_SUBDIR)/%.s,$(C_BUILDDIR)/%.o,$(C_ASM_SRCS))

ASM_SRCS := $(wildcard $(ASM_SUBDIR)/*.s)
ASM_OBJS := $(patsubst $(ASM_SUBDIR)/%.s,$(ASM_BUILDDIR)/%.o,$(ASM_SRCS))

# get all the data/*.s files EXCEPT the ones with specific rules
REGULAR_DATA_ASM_SRCS := $(filter-out $(DATA_ASM_SUBDIR)/maps.s $(DATA_ASM_SUBDIR)/map_events.s, $(wildcard $(DATA_ASM_SUBDIR)/*.s))

DATA_ASM_SRCS := $(wildcard $(DATA_ASM_SUBDIR)/*.s)
DATA_ASM_OBJS := $(patsubst $(DATA_ASM_SUBDIR)/%.s,$(DATA_ASM_BUILDDIR)/%.o,$(DATA_ASM_SRCS))

SONG_SRCS := $(wildcard $(SONG_SUBDIR)/*.s)
SONG_OBJS := $(patsubst $(SONG_SUBDIR)/%.s,$(SONG_BUILDDIR)/%.o,$(SONG_SRCS))

MID_SRCS := $(wildcard $(MID_SUBDIR)/*.mid)
MID_OBJS := $(patsubst $(MID_SUBDIR)/%.mid,$(MID_BUILDDIR)/%.o,$(MID_SRCS))

OBJS     := $(C_OBJS) $(C_ASM_OBJS) $(ASM_OBJS) $(DATA_ASM_OBJS) $(SONG_OBJS) $(MID_OBJS)
OBJS_REL := $(patsubst $(OBJ_DIR)/%,%,$(OBJS))

SUBDIRS  := $(sort $(dir $(OBJS)))
$(shell mkdir -p $(SUBDIRS))

# Pretend rules that are actually flags defer to `make all`
modern: all
compare: all

# C339 den-tour playtest ROM: pokeemerald_playtest.gba, objects in build/playtest
playtest:
	$(MAKE) PLAYTEST=1 rom

# C343 Red Ink coda playtest ROM: pokeemerald_playtest_coda.gba, objects in build/playtest_coda
playtest_coda:
	$(MAKE) PLAYTEST=2 rom

# C344: compile both playtest ROMs (own object dirs) and prove each preset is linked in. Full builds: NOT in check_all.
# agbcc drops the dead `if (PLAYTEST == N)` branches, so each new_game.o references only its own preset and
# overworld.o never references ExecuteTruckSequence (FieldCB_WarpExitFadeFromBlack is referenced by vanilla code too).
check_playtest_build:
	$(MAKE) PLAYTEST=1 rom
	$(MAKE) PLAYTEST=2 rom
	@$(OBJDUMP) -r $(BUILD_DIR)/playtest/src/new_game.o | grep -q EventScript_PlaytestDenTour || (echo "check_playtest_build: den-tour preset missing from build/playtest" && false)
	@$(OBJDUMP) -r $(BUILD_DIR)/playtest_coda/src/new_game.o | grep -q EventScript_PlaytestCoda || (echo "check_playtest_build: coda preset missing from build/playtest_coda" && false)
	@! $(OBJDUMP) -r $(BUILD_DIR)/playtest/src/new_game.o | grep -q EventScript_PlaytestCoda || (echo "check_playtest_build: coda preset leaked into build/playtest" && false)
	@! $(OBJDUMP) -r $(BUILD_DIR)/playtest_coda/src/new_game.o | grep -q EventScript_PlaytestDenTour || (echo "check_playtest_build: den-tour preset leaked into build/playtest_coda" && false)
	@! $(OBJDUMP) -r $(BUILD_DIR)/playtest/src/overworld.o | grep -q ExecuteTruckSequence || (echo "check_playtest_build: truck intro not skipped in build/playtest" && false)
	@! $(OBJDUMP) -r $(BUILD_DIR)/playtest_coda/src/overworld.o | grep -q ExecuteTruckSequence || (echo "check_playtest_build: truck intro not skipped in build/playtest_coda" && false)
	@echo "check_playtest_build: OK (pokeemerald_playtest.gba, pokeemerald_playtest_coda.gba)"

# Other rules
rom: check_scripts $(ROM)
ifeq ($(COMPARE),1)
	@$(SHA1) rom.sha1
endif

syms: $(SYM)

clean: tidy clean-tools clean-generated clean-assets
	@$(MAKE) clean -C libagbsyscall

clean-assets:
	rm -f $(MID_SUBDIR)/*.s
	rm -f $(DATA_ASM_SUBDIR)/layouts/layouts.inc $(DATA_ASM_SUBDIR)/layouts/layouts_table.inc
	rm -f $(DATA_ASM_SUBDIR)/maps/connections.inc $(DATA_ASM_SUBDIR)/maps/events.inc $(DATA_ASM_SUBDIR)/maps/groups.inc $(DATA_ASM_SUBDIR)/maps/headers.inc
	find sound -iname '*.bin' -exec rm {} +
	find . \( -iname '*.1bpp' -o -iname '*.4bpp' -o -iname '*.8bpp' -o -iname '*.gbapal' -o -iname '*.lz' -o -iname '*.rl' -o -iname '*.latfont' -o -iname '*.hwjpnfont' -o -iname '*.fwjpnfont' \) -exec rm {} +
	find $(DATA_ASM_SUBDIR)/maps \( -iname 'connections.inc' -o -iname 'events.inc' -o -iname 'header.inc' \) -exec rm {} +

tidy: tidynonmodern tidymodern

tidynonmodern:
	rm -f $(ROM_NAME) $(ELF_NAME) $(MAP_NAME)
	rm -rf $(OBJ_DIR_NAME)

tidymodern:
	rm -f $(MODERN_ROM_NAME) $(MODERN_ELF_NAME) $(MODERN_MAP_NAME)
	rm -rf $(MODERN_OBJ_DIR_NAME)

# Other rules
include graphics_file_rules.mk
include map_data_rules.mk
include spritesheet_rules.mk
include json_data_rules.mk
include audio_rules.mk

# NOTE: Tools must have been built prior (FIXME)
# so you can't really call this rule directly
generated: $(AUTO_GEN_TARGETS)
	@: # Silence the "Nothing to be done for `generated'" message, which some people were confusing for an error.


%.s:   ;
%.png: ;
%.pal: ;
%.wav: ;

%.1bpp:   %.png  ; $(GFX) $< $@
%.4bpp:   %.png  ; $(GFX) $< $@
%.8bpp:   %.png  ; $(GFX) $< $@
%.gbapal: %.pal  ; $(GFX) $< $@
%.gbapal: %.png  ; $(GFX) $< $@
%.lz:     %      ; $(GFX) $< $@
%.rl:     %      ; $(GFX) $< $@

clean-generated:
	@rm -f $(AUTO_GEN_TARGETS)
	@echo "rm -f <AUTO_GEN_TARGETS>"

ifeq ($(MODERN),0)
$(C_BUILDDIR)/libc.o: CC1 := $(TOOLS_DIR)/agbcc/bin/old_agbcc$(EXE)
$(C_BUILDDIR)/libc.o: CFLAGS := -O2
$(C_BUILDDIR)/siirtc.o: CFLAGS := -mthumb-interwork
$(C_BUILDDIR)/agb_flash.o: CFLAGS := -O -mthumb-interwork
$(C_BUILDDIR)/agb_flash_1m.o: CFLAGS := -O -mthumb-interwork
$(C_BUILDDIR)/agb_flash_mx.o: CFLAGS := -O -mthumb-interwork
$(C_BUILDDIR)/m4a.o: CC1 := tools/agbcc/bin/old_agbcc$(EXE)
$(C_BUILDDIR)/record_mixing.o: CFLAGS += -ffreestanding
$(C_BUILDDIR)/librfu_intr.o: CC1 := $(TOOLS_DIR)/agbcc/bin/agbcc_arm$(EXE)
$(C_BUILDDIR)/librfu_intr.o: CFLAGS := -O2 -mthumb-interwork -quiet
else
$(C_BUILDDIR)/librfu_intr.o: CFLAGS := -mthumb-interwork -O2 -mabi=apcs-gnu -mtune=arm7tdmi -march=armv4t -fno-toplevel-reorder -Wno-pointer-to-int-cast
$(C_BUILDDIR)/berry_crush.o: override CFLAGS += -Wno-address-of-packed-member
endif

# Dependency rules (for the *.c & *.s sources to .o files)
# Have to be explicit or else missing files won't be reported.

# As a side effect, they're evaluated immediately instead of when the rule is invoked.
# It doesn't look like $(shell) can be deferred so there might not be a better way (Icedude_907: there is soon).

$(C_BUILDDIR)/%.o: $(C_SUBDIR)/%.c
ifneq ($(KEEP_TEMPS),1)
	@echo "$(CC1) <flags> -o $@ $<"
	@$(CPP) $(CPPFLAGS) $< | $(PREPROC) -i $< charmap.txt | $(CC1) $(CFLAGS) -o - - | cat - <(echo -e ".text\n\t.align\t2, 0") | $(AS) $(ASFLAGS) -o $@ -
else
	@$(CPP) $(CPPFLAGS) $< -o $(C_BUILDDIR)/$*.i
	@$(PREPROC) $(C_BUILDDIR)/$*.i charmap.txt | $(CC1) $(CFLAGS) -o $(C_BUILDDIR)/$*.s
	@echo -e ".text\n\t.align\t2, 0\n" >> $(C_BUILDDIR)/$*.s
	$(AS) $(ASFLAGS) -o $@ $(C_BUILDDIR)/$*.s
endif

$(C_BUILDDIR)/%.d: $(C_SUBDIR)/%.c
	$(SCANINC) -M $@ $(INCLUDE_SCANINC_ARGS) -I tools/agbcc/include $<

ifneq ($(NODEP),1)
-include $(addprefix $(OBJ_DIR)/,$(C_SRCS:.c=.d))
endif

$(ASM_BUILDDIR)/%.o: $(ASM_SUBDIR)/%.s
	$(AS) $(ASFLAGS) -o $@ $<

$(ASM_BUILDDIR)/%.d: $(ASM_SUBDIR)/%.s
	$(SCANINC) -M $@ $(INCLUDE_SCANINC_ARGS) -I "" $<

ifneq ($(NODEP),1)
-include $(addprefix $(OBJ_DIR)/,$(ASM_SRCS:.s=.d))
endif

$(C_BUILDDIR)/%.o: $(C_SUBDIR)/%.s
	$(PREPROC) $< charmap.txt | $(CPP) $(INCLUDE_SCANINC_ARGS) - | $(PREPROC) -ie $< charmap.txt | $(AS) $(ASFLAGS) -o $@

$(C_BUILDDIR)/%.d: $(C_SUBDIR)/%.s
	$(SCANINC) -M $@ $(INCLUDE_SCANINC_ARGS) -I "" $<

ifneq ($(NODEP),1)
-include $(addprefix $(OBJ_DIR)/,$(C_ASM_SRCS:.s=.d))
endif

$(DATA_ASM_BUILDDIR)/%.o: $(DATA_ASM_SUBDIR)/%.s
	$(PREPROC) $< charmap.txt | $(CPP) $(INCLUDE_SCANINC_ARGS) - | $(PREPROC) -ie $< charmap.txt | $(AS) $(ASFLAGS) -o $@

$(DATA_ASM_BUILDDIR)/%.d: $(DATA_ASM_SUBDIR)/%.s
	$(SCANINC) -M $@ $(INCLUDE_SCANINC_ARGS) -I "" $<

ifneq ($(NODEP),1)
-include $(addprefix $(OBJ_DIR)/,$(REGULAR_DATA_ASM_SRCS:.s=.d))
endif

$(OBJ_DIR)/sym_bss.ld: sym_bss.txt
	$(RAMSCRGEN) .bss $< ENGLISH > $@

$(OBJ_DIR)/sym_common.ld: sym_common.txt $(C_OBJS) $(wildcard common_syms/*.txt)
	$(RAMSCRGEN) COMMON $< ENGLISH -c $(C_BUILDDIR),common_syms > $@

$(OBJ_DIR)/sym_ewram.ld: sym_ewram.txt
	$(RAMSCRGEN) ewram_data $< ENGLISH > $@

# Linker script
ifeq ($(MODERN),0)
LD_SCRIPT := ld_script.ld
LD_SCRIPT_DEPS := $(OBJ_DIR)/sym_bss.ld $(OBJ_DIR)/sym_common.ld $(OBJ_DIR)/sym_ewram.ld
else
LD_SCRIPT := ld_script_modern.ld
LD_SCRIPT_DEPS :=
endif

# Final rules

libagbsyscall:
	@$(MAKE) -C libagbsyscall TOOLCHAIN=$(TOOLCHAIN) MODERN=$(MODERN)

# Elf from object files
LDFLAGS = -Map ../../$(MAP)
$(ELF): $(LD_SCRIPT) $(LD_SCRIPT_DEPS) $(OBJS) libagbsyscall
	@cd $(OBJ_DIR) && $(LD) $(LDFLAGS) -T ../../$< --print-memory-usage -o ../../$@ $(OBJS_REL) $(LIB) | cat
	@echo "cd $(OBJ_DIR) && $(LD) $(LDFLAGS) -T ../../$< --print-memory-usage -o ../../$@ <objs> <libs> | cat"
	$(FIX) $@ -t"$(TITLE)" -c$(GAME_CODE) -m$(MAKER_CODE) -r$(REVISION) --silent

# Builds the rom from the elf file
$(ROM): $(ELF)
	$(OBJCOPY) -O binary $< $@
	$(FIX) $@ -p --silent

# Symbol file (`make syms`)
$(SYM): $(ELF)
	$(OBJDUMP) -t $< | sort -u | grep -E "^0[2389]" | $(PERL) -p -e 's/^(\w{8}) (\w).{6} \S+\t(\w{8}) (\S+)$$/\1 \2 \3 \4/g' > $@
