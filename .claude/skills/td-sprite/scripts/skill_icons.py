#!/usr/bin/env python3
"""Pixel icons: 11x11 skill maps -> src/assets/skill-icons/<skill id>.svg, and
square UI maps (any size) -> src/assets/ui-icons/<name>.svg.

Each map is 11 rows of 11 chars, '.' for empty, other chars keyed in C (all
from palette.md). Keep a 1-pixel empty border: the dark outline is added
automatically around every filled pixel.

Usage: skill_icons.py [skill_id ...] [--preview out.png]
  --preview renders each icon on its element's locked/purchaseable/purchased tiles.
"""
import subprocess, sys, io
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parents[4] / "src/assets/skill-icons"
UI_OUT = OUT.parent / "ui-icons"

OUTLINE = "#1a1010"
C = {
    "W": "#f4f4f8",  # white
    "g": "#c8ccd8",  # grey light
    "m": "#a0a4b0",  # metal
    "I": "#bfe0ff",  # ice light
    "B": "#6fa8e8",  # ice main
    "Y": "#ffcc00", "H": "#ffe680", "S": "#c98f1a",
    "P": "#7c2ea3", "L": "#a355c9", "D": "#4d1868",
    "G": "#5a8a3a", "K": "#2a4a1a", "V": "#7cb050",
    "R": "#d83a1a", "O": "#ff8a1a",  # fire
    "N": "#6a4020", "n": "#3a2010", "b": "#8a6030",  # browns
    "s": "#4a4e58",  # metal shadow
    "E": "#c00020",  # eye red
}

ICONS = {
    "fire_lightning_bolt": [
        "...........",
        "......HYY..",
        ".....HYY...",
        "....HYY....",
        "...HYYYYY..",
        "......YYS..",
        ".....YYS...",
        "....YYS....",
        "...YS......",
        "..YS.......",
        "...........",
    ],
    "ice_permafrost": [
        "...........",
        ".....W.....",
        "..I..W..I..",
        "...I.W.I...",
        "....IBI....",
        ".WWWBWBWWW.",
        "....IBI....",
        "...I.W.I...",
        "..I..W..I..",
        ".....W.....",
        "...........",
    ],
    "earth_corpse_bloom": [
        "...........",
        "...LL.LL...",
        "..LLLPLLP..",
        "..PLYYYPP..",
        "...PYHYP...",
        "..PPYYSPD..",
        "..PPDPDDD..",
        "...D.G.D...",
        "...VG.G....",
        "....GG.....",
        "...........",
    ],
    "fire_chain": [
        "...........",
        ".OOOO......",
        ".O..O......",
        ".O..YYYY...",
        ".OOOY..Y...",
        "....Y..Y...",
        "....YYOOOO.",
        "......O..O.",
        "......O..O.",
        "......OOOO.",
        "...........",
    ],
    "earth_echo": [
        "...........",
        "..V.....g..",
        ".V.....g...",
        "V..V..g..m.",
        "V.V..g..m..",
        "V.V..g..m..",
        "V..V..g..m.",
        ".V.....g...",
        "..V.....g..",
        "...........",
        "...........",
    ],
    "earth_golem": [
        "...........",
        "...gg.gg...",
        "..gmmmmmg..",
        "..mVmmmVm..",
        "..mmmmmmm..",
        ".gmmmVmmmg.",
        "gmmssVssmmg",
        "gmmsssssmmg",
        "mms.sss.smm",
        "gg..s.s..gg",
        "...........",
    ],
    "air_mirror_image": [
        "...........",
        "..I.....W..",
        ".III...WWW.",
        "IIIII.WWWWW",
        "..g.....m..",
        ".IgI...WmW.",
        ".IgI...WmW.",
        ".III...WWW.",
        ".I.I...W.W.",
        "...........",
        "...........",
    ],
    "ice_frozen_dead": [
        "...........",
        "...IIIII...",
        "..IWWWWWI..",
        ".IWWWWWWWI.",
        ".IWBBWBBWI.",
        ".IWBBWBBWI.",
        ".IWWWBWWWI.",
        "..IWWWWWI..",
        "...WBWBW...",
        "...IIIII...",
        "...........",
    ],
    "ice_lens": [
        "...........",
        "...I.....W.",
        "..IWB...W..",
        "..IWB..W...",
        "..IWB.W....",
        "WWIWBW.....",
        "..IWB.W....",
        "..IWB..W...",
        "..IWB...W..",
        "...I.....W.",
        "...........",
    ],
    "ice_wall": [
        "...........",
        ".IIIBIIIIB.",
        ".IWWBWWWWB.",
        ".BBBBBBBBB.",
        ".IIIIIBIIB.",
        ".IWWWWBWWB.",
        ".BBBBBBBBB.",
        ".IIIBIIIIB.",
        ".IWWBWWWWB.",
        ".BBBBBBBBB.",
        "...........",
    ],
    "air_wind_blade": [
        "...........",
        ".WWW.......",
        "...WWW.....",
        ".....WWI...",
        "......WWI..",
        ".......WWI.",
        "........WI.",
        "........WI.",
        ".......WI..",
        "......I....",
        "...........",
    ],
    "ice_snowball": [
        "...........",
        "......WWW..",
        ".....WWWWI.",
        "....WWWWWIB",
        "IIIIWWWWIIB",
        "IIIIIWIIIB.",
        "......BBB..",
        "...........",
        "...........",
        "...........",
        "...........",
    ],
    "earth_rolling_boulder": [
        "...........",
        "......ggg..",
        ".....gggmm.",
        ".....gmmms.",
        "nnnnnmmsms.",
        "bbbbbmmsss.",
        "nnnnnnsss..",
        "...........",
        "...........",
        "...........",
        "...........",
    ],
    "air_updraft": [
        "....n......",
        "...nbn.....",
        "....n......",
        ".WWWWWWWW..",
        "..IIIIII...",
        ".WWWWWW....",
        "...IIII....",
        "..WWWW.....",
        "...II......",
        "..nnnnn....",
        "...........",
    ],
    "air_gust": [
        "...........",
        "...WWWW....",
        "......IW...",
        ".WWWWWWW...",
        "...........",
        ".IIWWWWWWW.",
        "........IW.",
        "..WWWWW..W.",
        "......IWW..",
        "...........",
        "...........",
    ],
    "fire_dragon": [
        "...........",
        "..R.....HH.",
        "..RR...RRRY",
        "..ROR..RYY.",
        "..ROOR.RY..",
        "...ROORRY..",
        "R..RRRRRY..",
        ".RRRYYYYR..",
        "..RRRRRR...",
        "....H..H...",
        "...........",
    ],
    "fire_phoenix": [
        "...........",
        ".Y.......Y.",
        ".OY.....YO.",
        ".ROY...YOR.",
        "..ROYHYOR..",
        "...RYHYR...",
        "....OYO....",
        "....ROR....",
        "...O.R.O...",
        "..Y..O..Y..",
        "...........",
    ],
    "fire_ring_of_fire": [
        "...........",
        "...R.O.R...",
        "..ROYOYOR..",
        ".RO.....OR.",
        ".OY..H..YO.",
        ".Y..HYH..Y.",
        ".OY..H..YO.",
        ".RO.....OR.",
        "..ROYOYOR..",
        "...RRORR...",
        "...........",
    ],
    "fire_flame_burst": [
        "...........",
        "........OR.",
        "......OOYR.",
        ".....OYYHO.",
        "...OOYHHHY.",
        ".RYYHHHHHY.",
        "...OOYHHHY.",
        ".....OYYHO.",
        "......OOYR.",
        "........OR.",
        "...........",
    ],
    "fire_chain_reaction": [
        "...........",
        "........OY.",
        "......O.RO.",
        ".....O.....",
        ".OOO.......",
        ".OHYOOOOOY.",
        ".OYYO...RO.",
        ".OOO.O.....",
        "......O.OY.",
        "........RO.",
        "...........",
    ],
    "fire_fatal_bonds": [
        "...........",
        "...WWWWW...",
        "..WWWWWWW..",
        ".WWWWWWWWW.",
        ".WEEWWWEEW.",
        ".WEEWWWEEW.",
        ".gWWWsWWWg.",
        "..gWWWWWg..",
        "...WsWsW...",
        "...gWgWg...",
        "...........",
    ],
    "fire_firestorm": [
        "...........",
        ".....O.....",
        ".....OO....",
        "..O.OYO.O..",
        ".OO.OYO.OO.",
        ".OYOYHYOYO.",
        ".OYHYHYHYO.",
        ".RYHHHHHYR.",
        ".RROYYYORR.",
        "..RRRRRRR..",
        "...........",
    ],
    "fire_flame_column": [
        "...........",
        "....O.O....",
        "....OOO....",
        "...OOYOO...",
        "...OYHYO...",
        "...OYHYO...",
        "...OYHYO...",
        "...OYHYO...",
        "..ROYHYOR..",
        "..RRRRRRR..",
        "...........",
    ],
    "ice_slow": [
        "...........",
        ".......III.",
        "........WI.",
        ".......WBI.",
        "......WB...",
        ".....WB....",
        "....WB.....",
        "..IWB......",
        ".I.I.......",
        "..I........",
        "...........",
    ],
    "ice_blizzard": [
        "...........",
        "....WW.....",
        "..WWWWWW...",
        ".WWWWWWWWW.",
        ".WWWWWWWWW.",
        "..ggggggg..",
        "..I..I..I..",
        "...I..I..I.",
        "..I..I..I..",
        "...I..I..I.",
        "...........",
    ],
    "shatter": [
        "...........",
        ".I...I.....",
        "....IWI..I.",
        "...IWW.I...",
        "..IWB.BBI..",
        ".IWB.BBBBI.",
        "..IB.BBBI..",
        "...I.BBI...",
        ".I..BBI..I.",
        ".....I.....",
        "...........",
    ],
    "ice_snow_bank": [
        "...........",
        "..W....W...",
        "......W....",
        "...........",
        "...WW......",
        "..WWWWW....",
        ".WWWWWWWW..",
        ".IWWWWWWWW.",
        ".IIWWWWWII.",
        ".BBIIIIIBB.",
        "...........",
    ],
    "ice_absolute_zero": [
        "...........",
        "....WWW....",
        "....W.W.I..",
        "....W.W....",
        "....W.W.I..",
        "....W.W....",
        "....WBW.I..",
        "...WBBBW...",
        "...WBIBW...",
        "....WWW....",
        "...........",
    ],
    "earth_splash": [
        "...........",
        "..s.....m..",
        "......s....",
        "....gm.....",
        "...gmms....",
        "..gmmss.gm.",
        "..mmssgmms.",
        ".gmmssmmss.",
        ".mmsssmsss.",
        ".sssssssss.",
        "...........",
    ],
    "earth_land_mines": [
        "...........",
        ".V....V....",
        "...NNNNN...",
        "..NWNNNWN..",
        ".NNNNWNNNN.",
        ".nnnnnnnnn.",
        "....WWg....",
        "....WWg....",
        "...WWWgg...",
        "..GGGGGGG..",
        "...........",
    ],
    "earth_smart_targeting": [
        "...........",
        ".....W.....",
        "...WWWWW...",
        "..W..W..W..",
        ".W.......W.",
        ".WWW.E.WWW.",
        ".W.......W.",
        "..W..W..W..",
        "...WWWWW...",
        ".....W.....",
        "...........",
    ],
    "earth_fissure": [
        "...........",
        ".......GG..",
        "......G..G.",
        "..VV..G....",
        "...VG.G....",
        ".....GG.VV.",
        "......G.V..",
        ".....GGG...",
        "...KGG.....",
        "..KK.......",
        "...........",
    ],
    "earth_mortars": [
        "...........",
        ".g...g.....",
        "..g...g....",
        "...g.mmm...",
        "....mggmm..",
        "...mgmmmss.",
        "...mmmmsss.",
        "....mmsss..",
        ".....sss...",
        "..nnnnnnn..",
        "...........",
    ],
    "earth_earthquake": [
        "...........",
        "....N.N....",
        ".....N.....",
        ".GGGG.GGGG.",
        ".NNNN..NNN.",
        ".NNNNN.NNN.",
        ".NNN..NNNN.",
        ".nnn.nnnnn.",
        ".nnnn..nnn.",
        ".nnnnn.nnn.",
        "...........",
    ],
    "air_burst": [
        "...........",
        ".......W...",
        ".gWWWWWWW..",
        ".......W...",
        "........W..",
        "..gWWWWWWW.",
        "........W..",
        ".......W...",
        ".gWWWWWWW..",
        ".......W...",
        "...........",
    ],
    "air_critical_hit": [
        "...........",
        ".....Y.....",
        ".Y...Y...Y.",
        "..Y.YHY.Y..",
        "...YHHHY...",
        ".YYHHWHHYY.",
        "...YHHHY...",
        "..Y.YHY.Y..",
        ".Y...Y...Y.",
        ".....Y.....",
        "...........",
    ],
    "air_double_attack_speed": [
        "...........",
        ".gg.WW.....",
        "..gg.WW....",
        "...gg.WW...",
        "....gg.WW..",
        ".....gg.WW.",
        "....gg.WW..",
        "...gg.WW...",
        "..gg.WW....",
        ".gg.WW.....",
        "...........",
    ],
    "air_vortex": [
        "...........",
        "..WWWWWW...",
        ".W......W..",
        ".W.gggg..W.",
        ".W.g...g.W.",
        ".W.g.m.g.W.",
        ".W.g.mm..W.",
        ".W..g...W..",
        "..W..gg.W..",
        "...WWWWW...",
        "...........",
    ],
    "air_madness": [
        "...........",
        ".L.......L.",
        "...WWWWW...",
        "..WWLLLWW..",
        ".WWLPDPLWW.",
        ".WLPDLDPLW.",
        ".WWLPDPLWW.",
        "..WWLLLWW..",
        "...WWWWW...",
        ".L.......L.",
        "...........",
    ],
    "air_tornado": [
        "...........",
        ".WWWWWWWW..",
        "..gggggggm.",
        "..WWWWWWW..",
        "...gggggm..",
        "....WWWW...",
        "...gggm....",
        "....WWW....",
        ".....gm....",
        "......W....",
        "...........",
    ],
}


# ── UI icons ───────────────────────────────────────────────────────────────
# Show at 2 screen px per pixel: the 10x10 coin at 20px, 11x11 icons at 22px.

COIN = [  # 10x10 at 20px: rim shadow, shine, engraved inner ring
    "..........",
    "...YYYY...",
    "..YHHYYS..",
    ".YHYSSYYS.",
    ".YHSYYSYS.",
    ".YYSYYSYS.",
    ".YYYSSYSS.",
    "..YYYYSS..",
    "...SSSS...",
    "..........",
]

CASTLE = [  # general tab: crenellated keep with a gate (a pair of windows reads as a face)
    "...........",
    ".m.m.m.m.m.",
    ".mmmmmmmmm.",
    ".gmmmmmmmm.",
    ".gmmmmmmmm.",
    ".gmmmmmmmm.",
    ".gmmmsmmmm.",
    ".gmmsssmmm.",
    ".gmmsssmmm.",
    ".sssssssss.",
    "...........",
]

# Wizard hat: a = light, b = main, c = dark; B = gold band.
HAT = [
    "...........",
    "......aD...",
    ".....abbc..",
    ".....abc...",
    "....abbc...",
    "....abbbc..",
    "...abbbbc..",
    "...YYYYYY..",
    ".aabbbbbbc.",
    ".ccccccccc.",
    "...........",
]
HAT_COLOURS = {  # from the mage recolour themes
    "fire": {"a": "#ff8a1a", "b": "#d83a1a", "c": "#5a120c", "D": "#5a120c"},
    "ice": {"a": "#bfe0ff", "b": "#6fa8e8", "c": "#22306a", "D": "#22306a"},
    "earth": {"a": "#7cb050", "b": "#5a8a3a", "c": "#2a4a1a", "D": "#2a4a1a"},
    "air": {"a": "#f4f4f8", "b": "#c8ccd8", "c": "#5a6878", "D": "#5a6878"},
}

# Achievement, power-up and stats icons. Some reuse skill icon art.
BOOK = [  # closed spellbook: purple cover, gold emblem, page edges on the right
    "...........",
    "..DPPPPPP..",
    "..DPLPPPPW.",
    "..DPYYYPPW.",
    "..DPYHYPPW.",
    "..DPYYYPPW.",
    "..DPPPPPPW.",
    "..DPPPPPPW.",
    "..DPPPPPPW.",
    "..DDDDDDDW.",
    "...........",
]
COINS = [
    "...........",
    "...........",
    "...YYYYY...",
    "..YHHYYYS..",
    "...SSSSS...",
    "..YHYYYYS..",
    "..SSSSSSS..",
    "..YHYYYYS..",
    "..SSSSSSS..",
    "..YHYYYYS..",
    "...........",
]
SHIELD = [
    "...........",
    ".mmmmmmmmm.",
    ".mBBBYBBBs.",
    ".mBBBYBBBs.",
    ".mYYYYYYYs.",
    ".mBBBYBBBs.",
    "..mBBYBBs..",
    "..mBBYBBs..",
    "...mBYBs...",
    "....mms....",
    "...........",
]
MONEYBAG = [
    "...........",
    "....nnn....",
    ".....N.....",
    "....NbN....",
    "...NbbbN...",
    "..NbbYbbN..",
    ".NbbYHYbbN.",
    ".NbbbYbbbN.",
    ".NbbbbbbbN.",
    "..NNNNNNN..",
    "...........",
]
MEDAL = [
    "...........",
    "..RRR.BBB..",
    "...RR.BB...",
    "....RRB....",
    "...YYYYY...",
    "..YHHYYYS..",
    "..YHYSYYS..",
    "..YYSSSYS..",
    "..YYYSYSS..",
    "...SSSSS...",
    "...........",
]
HOURGLASS = [
    "...........",
    ".NNNNNNNNN.",
    "..gYYYYYg..",
    "...gYYYg...",
    "....gYg....",
    ".....Y.....",
    "....gYg....",
    "...g.Y.g...",
    "..gYYYYYg..",
    ".NNNNNNNNN.",
    "...........",
]
SWORD = [
    "...........",
    ".........W.",
    "........Wg.",
    ".......Wg..",
    "......Wg...",
    ".....Wg....",
    "..YYWg.....",
    "...YY......",
    "..N.YY.....",
    ".Y.........",
    "...........",
]
ARROW_UP = [
    "...........",
    ".....V.....",
    "....VVV....",
    "...VVVVV...",
    "..VVVVVVV..",
    ".VVVVVVVVV.",
    "...GGGGG...",
    "...GGGGG...",
    "...GGGGG...",
    "...GGGGG...",
    "...........",
]
STAR = [
    "...........",
    ".....Y.....",
    "....YHY....",
    "....YHY....",
    ".YYYYHYYYY.",
    "..YYHHYYS..",
    "...YYYYS...",
    "..YYYSYYS..",
    "..YS...YS..",
    "..S.....S..",
    "...........",
]
HORSESHOE = [
    "...........",
    "...........",
    ".mmm...mmm.",
    ".msm...msm.",
    ".mgm...mgm.",
    ".msm...msm.",
    ".mmgm.mgmm.",
    "..mmgggmm..",
    "...mmmmm...",
    "...........",
    "...........",
]
CART = [  # cart heaped with gold
    "...........",
    "....YHY....",
    "...YYYYY...",
    ".n.YYYYYY..",
    ".nmmmmmmmm.",
    "..mgggggm..",
    "..mgggggm..",
    "...mmmmm...",
    "...s...s...",
    "..sss.sss..",
    "...........",
]
CROWN = [
    "...........",
    "...........",
    ".Y...Y...Y.",
    ".YY.YHY.YY.",
    ".YYYYHYYYY.",
    ".YYYYEYYYY.",
    ".YHYYYYYHY.",
    ".YYYYYYYYY.",
    ".SSSSSSSSS.",
    "...........",
    "...........",
]
BOMB = [
    "...........",
    ".......Y...",
    "......YOY..",
    "......n.Y..",
    ".....n.....",
    "...sssss...",
    "..sgsssss..",
    "..sgsssss..",
    "..sssssss..",
    "...sssss...",
    "...........",
]
CHART = [
    "...........",
    ".......VV..",
    ".......VV..",
    "....YY.VV..",
    "....YY.VV..",
    ".BB.YY.VV..",
    ".BB.YY.VV..",
    ".BB.YY.VV..",
    ".BB.YY.VV..",
    ".mmmmmmmmm.",
    "...........",
]
GIFT = [
    "...........",
    "...Y...Y...",
    "....Y.Y....",
    ".RRRRYRRRR.",
    ".RRRRYRRRR.",
    ".YYYYYYYYY.",
    "..RRRYRRR..",
    "..RRRYRRR..",
    "..RRRYRRR..",
    "..RRRYRRR..",
    "...........",
]
LUCKY_HAT = [  # leprechaun's top hat
    "...........",
    "...........",
    "...VGGGGK..",
    "...VGGGGK..",
    "...VGGGGK..",
    "...VGGGGK..",
    "...nYHYnn..",
    ".VVGGGGGGK.",
    "..KKKKKKKK.",
    "...........",
    "...........",
]
CHEST = [  # treasure chest
    "...........",
    "...........",
    "...NNNNN...",
    "..NbbbbbN..",
    ".NbbbbbbbN.",
    ".YYYYHYYYY.",
    ".NbbbYbbbN.",
    ".NbbbSbbbN.",
    ".NbbbbbbbN.",
    ".YNNNNNNNY.",
    "...........",
]
SCROLL = [  # parchment between two rods
    "...........",
    ".NNNNNNNNN.",
    "..HHHHHHH..",
    "..HbbbbbH..",
    "..HHHHHHH..",
    "..HbbbHHH..",
    "..HHHHHHH..",
    "..HbbbbHH..",
    "..HHHHHHH..",
    ".NNNNNNNNN.",
    "...........",
]
FLOPPY = [  # last save
    "...........",
    ".BBmmmmmBB.",
    ".BBmsmmmBB.",
    ".BBmmmmmBB.",
    ".BBBBBBBBB.",
    ".BWWWWWWWB.",
    ".BWgggggWB.",
    ".BWWWWWWWB.",
    ".BWgggWWWB.",
    ".BWWWWWWWB.",
    "...........",
]
CURSOR = [  # click damage
    "...........",
    ".W.........",
    ".WW........",
    ".WWW.......",
    ".WWWW......",
    ".WWWWW.....",
    ".WWWWWW....",
    ".WWWW......",
    ".WW.WW.....",
    ".W...WW....",
    "...........",
]
HEART = [  # enemy HP
    "...........",
    "...........",
    "..RR...RR..",
    ".RWRR.RRRR.",
    ".RWRRRRRRR.",
    ".RRRRRRRRR.",
    "..RRRRRRR..",
    "...RRRRR...",
    "....RRR....",
    ".....R.....",
    "...........",
]
SKULL_CROSSBONES = [  # a guardian is coming (by the level + button)
    ".............",
    "....WWWWW....",
    "...WWWWWWW...",
    "...WEEWEEW...",
    "...WEEWEEW...",
    "...gWWsWWg...",
    "....gWWWg....",
    "W...WsWsW...W",
    "WWW.......WWW",
    "..WWW...WWW..",
    "....WWWWW....",
    "..WWW...WWW..",
    "WWW.......WWW",
]
PAUSE = [
    "...........",
    "...........",
    "..WWg.WWg..",
    "..WWg.WWg..",
    "..WWg.WWg..",
    "..WWg.WWg..",
    "..WWg.WWg..",
    "..WWg.WWg..",
    "..WWg.WWg..",
    "...........",
    "...........",
]
PLAY = [
    "...........",
    "...W.......",
    "...WW......",
    "...WWW.....",
    "...WWWW....",
    "...WWWWg...",
    "...WWWg....",
    "...WWg.....",
    "...Wg......",
    "...g.......",
    "...........",
]
GEMS = [
    "...........",
    ".ffff.iiii.",
    ".fFFf.iIIi.",
    ".fFFf.iIIi.",
    ".ffff.iiii.",
    "...........",
    ".eeee.aaaa.",
    ".eEEe.aAAa.",
    ".eEEe.aAAa.",
    ".eeee.aaaa.",
    "...........",
]
GEM_COLOURS = {
    "f": "#d83a1a", "F": "#ff8a1a", "i": "#6fa8e8", "I": "#bfe0ff",
    "e": "#5a8a3a", "E": "#7cb050", "a": "#c8ccd8", "A": "#f4f4f8",
}
PURPLE_HAT = {"a": "#a355c9", "b": "#7c2ea3", "c": "#4d1868", "D": "#4d1868"}

UI_ICONS = {"coin": (COIN, None), "castle": (CASTLE, None)} | {
    f"hat_{el}": (HAT, cols) for el, cols in HAT_COLOURS.items()
} | {
    "book": (BOOK, None),
    "coins": (COINS, None),
    "shield": (SHIELD, None),
    "moneybag": (MONEYBAG, None),
    "medal": (MEDAL, None),
    "hourglass": (HOURGLASS, None),
    "sword": (SWORD, None),
    "hat_purple": (HAT, PURPLE_HAT),
    "gems": (GEMS, GEM_COLOURS),
    "arrow_up": (ARROW_UP, None),
    "star": (STAR, None),
    "horseshoe": (HORSESHOE, None),
    "cart": (CART, None),
    "crown": (CROWN, None),
    "bomb": (BOMB, None),
    "chart": (CHART, None),
    "gift": (GIFT, None),
    "bolt": (ICONS["fire_lightning_bolt"], None),
    "skull": (ICONS["fire_fatal_bonds"], None),
    "skull_crossbones": (SKULL_CROSSBONES, None),
    "flame": (ICONS["fire_firestorm"], None),
    "snowflake": (ICONS["ice_permafrost"], None),
    "speed": (ICONS["air_double_attack_speed"], None),
    "crit": (ICONS["air_critical_hit"], None),
    "splash": (ICONS["earth_splash"], None),
    "lucky_hat": (LUCKY_HAT, None),
    "chest": (CHEST, None),
    "scroll": (SCROLL, None),
    "floppy": (FLOPPY, {"B": "#4a6ad0"}),
    "cursor": (CURSOR, None),
    "heart": (HEART, {"R": "#c00020"}),
    "pause": (PAUSE, None),
    "play": (PLAY, None),
}

def to_svg(rows, colors=None):
    colors = {**C, **(colors or {})}
    n = len(rows)
    filled = {(x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c != "."}
    outline = set()
    for x, y in filled:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            p = (x + dx, y + dy)
            if p not in filled and 0 <= p[0] < n and 0 <= p[1] < n:
                outline.add(p)
    grid = [[None] * n for _ in range(n)]
    for x, y in outline:
        grid[y][x] = OUTLINE
    for x, y in filled:
        grid[y][x] = colors[rows[y][x]]
    rects = []
    for y in range(n):
        x = 0
        while x < n:
            col = grid[y][x]
            if col is None:
                x += 1
                continue
            w = 1
            while x + w < n and grid[y][x + w] == col:
                w += 1
            rects.append(f'<rect x="{x*2}" y="{y*2}" width="{w*2}" height="2" fill="{col}"/>')
            x += w
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n*2} {n*2}" '
            f'width="{n*2}" height="{n*2}" shape-rendering="crispEdges">\n  '
            + "\n  ".join(rects) + "\n</svg>\n")


def render(svg_path, px):
    png = subprocess.check_output(["rsvg-convert", "-w", str(px), "-h", str(px), str(svg_path)])
    return Image.open(io.BytesIO(png)).convert("RGBA")


# Element tile colours, from getElementThemeStyle in Mages.tsx.
TILES = {"fire": "#ff4444", "ice": "#6688ff", "earth": "#cd853f", "air": "#7eacc4"}


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    args = sys.argv[1:]
    preview = None
    if "--preview" in args:
        i = args.index("--preview")
        preview = Path(args[i + 1])
        del args[i:i + 2]
    only = set(args)
    for name, rows in ICONS.items():
        if only and name not in only:
            continue
        assert len(rows) == 11 and all(len(r) == 11 for r in rows), name
        (OUT / f"{name}.svg").write_text(to_svg(rows))
    UI_OUT.mkdir(parents=True, exist_ok=True)
    for name, (rows, colours) in UI_ICONS.items():
        if only and name not in only:
            continue
        assert all(len(r) == len(rows) for r in rows), name
        (UI_OUT / f"{name}.svg").write_text(to_svg(rows, colours))
    if preview:
        save_preview(preview)


def save_preview(path):
    # Per icon: a 3x purchased tile, plus real-size locked/purchaseable/purchased.
    scale, tile, pad, per_row = 3, 28, 6, 6
    panel_bg = hex2rgb("#141414")
    names = sorted(ICONS, key=lambda n: ["fire", "ice", "shatter", "earth", "air"].index(n.split("_")[0]))
    cell_w = tile * scale + pad + tile + pad
    rows_n = (len(names) + per_row - 1) // per_row
    sheet = Image.new("RGBA", (pad + per_row * cell_w, pad + rows_n * (tile * scale + pad)), panel_bg + (255,))
    for i, name in enumerate(names):
        el = "ice" if name == "shatter" else name.split("_")[0]
        col = hex2rgb(TILES[el])
        cx = pad + (i % per_row) * cell_w
        cy = pad + (i // per_row) * (tile * scale + pad)
        tiles = [(col, scale, cx, cy)] + [
            (bg, 1, cx + tile * scale + pad, cy + k * (tile + 1))
            for k, bg in enumerate([mix(panel_bg, col, 0.3), mix(col, (255, 255, 255), 0.3), col])]
        for bg, s_, x, y in tiles:
            t = Image.new("RGBA", (tile * s_, tile * s_), bg + (255,))
            t.alpha_composite(render(OUT / f"{name}.svg", 22 * s_), (3 * s_, 3 * s_))
            sheet.alpha_composite(t, (x, y))
    sheet.save(path)
    print(path)


if __name__ == "__main__":
    main()
