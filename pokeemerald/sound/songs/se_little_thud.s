	.include "MPlayDef.s"

@ C455: a small body landing on cave rock, heard from a distance (Meteor Falls BAGON colony).
@ One low timpani hit that sinks and fades, plus a faint scuff. Modelled on se_m_vital_throw2.

	.equ	se_little_thud_grp, voicegroup_rs_sfx_2
	.equ	se_little_thud_pri, 4
	.equ	se_little_thud_rev, reverb_set+50
	.equ	se_little_thud_mvl, 127
	.equ	se_little_thud_key, 0
	.equ	se_little_thud_tbs, 1
	.equ	se_little_thud_exg, 0
	.equ	se_little_thud_cmp, 1

	.section .rodata
	.global	se_little_thud
	.align	2

@********************** Track  1 **********************@

se_little_thud_1:
	.byte	KEYSH , se_little_thud_key+0
	.byte	TEMPO , 150*se_little_thud_tbs/2
	.byte		VOICE , 6
	.byte		VOL   , 110*se_little_thud_mvl/mxv
	.byte		BENDR , 12
	.byte		PAN   , c_v-12
	.byte		BEND  , c_v+0
	.byte		N12   , Fn2 , v120
	.byte	W01
	.byte		BEND  , c_v-9
	.byte	W01
	.byte		        c_v-19
	.byte	W02
	.byte		VOL   , 80*se_little_thud_mvl/mxv
	.byte		BEND  , c_v-39
	.byte	W02
	.byte		VOL   , 52*se_little_thud_mvl/mxv
	.byte		BEND  , c_v-56
	.byte	W02
	.byte		VOL   , 24*se_little_thud_mvl/mxv
	.byte		BEND  , c_v-64
	.byte	W04
	.byte	W12
	.byte	FINE

@********************** Track  2 **********************@

se_little_thud_2:
	.byte	KEYSH , se_little_thud_key+0
	.byte		VOICE , 5
	.byte		VOL   , 70*se_little_thud_mvl/mxv
	.byte		PAN   , c_v-12
	.byte		N03   , Gs2 , v040
	.byte	W24
	.byte	FINE

@******************************************************@
	.align	2

se_little_thud:
	.byte	2	@ NumTrks
	.byte	0	@ NumBlks
	.byte	se_little_thud_pri	@ Priority
	.byte	se_little_thud_rev	@ Reverb.

	.word	se_little_thud_grp

	.word	se_little_thud_1
	.word	se_little_thud_2

	.end
