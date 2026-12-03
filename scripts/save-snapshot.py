#!/usr/bin/env python3
"""Read the local dev game save out of Chrome and print a balance snapshot.

The game saves to localStorage ("towerDefenseSave") for http://localhost:5173.
Chrome keeps localStorage in a LevelDB folder per profile; this copies that
folder to a temp dir (never touching Chrome's live files), finds the newest
save across its write log and table files, prints the mages, skills and upgrades, and
with --held N the derived numbers for a balance-baselines checkpoint
("holds wave N, dies at N+1"). The temp copy is deleted afterwards.

Usage (from the repo root):
  python3 scripts/save-snapshot.py --held 141
  python3 scripts/save-snapshot.py --json > save.json   # the raw save

Damage by source over a playthrough: scripts/balance-log.py.
"""
import argparse
import datetime
import glob
import json
import os
import re
import shutil
import struct
import sys
import tempfile

CHROME = os.path.expanduser("~/Library/Application Support/Google/Chrome")
ORIGIN = b"_http://localhost:5173"
KEY = b"towerDefenseSave"
ELEMENTS = ["fire", "ice", "earth", "air"]
# Must match waveGenerator.ts.
WAVE_BASE_HP = 50
WAVE_GROWTH_RATE = 1.365
WAVE_INTERVAL_S = 4
ENEMIES_PER_WAVE = 6
SUFFIXES = [("D", 1e33), ("N", 1e30), ("O", 1e27), ("S", 1e24), ("s", 1e21), ("Qi", 1e18),
            ("Q", 1e15), ("T", 1e12), ("B", 1e9), ("M", 1e6), ("K", 1e3)]


def fmt(x):
    for suffix, unit in SUFFIXES:
        if x >= unit:
            return f"{x / unit:.3g}{suffix}"
    return f"{x:.3g}"


def log_records(path):
    """LevelDB log: 32KB blocks of [crc u32, length u16, type u8] fragments."""
    data = open(path, "rb").read()
    out, buf, pos, block = [], b"", 0, 32768
    while pos + 7 <= len(data):
        left = block - pos % block
        if left < 7:
            pos += left
            continue
        _, length, kind = struct.unpack("<IHB", data[pos:pos + 7])
        pos += 7
        frag = data[pos:pos + length]
        pos += length
        if kind == 1:
            out.append(frag)
        elif kind == 2:
            buf = frag
        elif kind == 3:
            buf += frag
        elif kind == 4:
            out.append(buf + frag)
        elif kind == 0:
            break
    return out


def varint(b, i):
    result = shift = 0
    while True:
        x = b[i]
        i += 1
        result |= (x & 0x7F) << shift
        shift += 7
        if not x & 0x80:
            return result, i


def snappy_decompress(data):
    size, i = varint(data, 0)
    out = bytearray()
    while i < len(data):
        tag = data[i]
        i += 1
        kind = tag & 3
        if kind == 0:  # literal
            n = tag >> 2
            if n >= 60:
                extra = n - 59
                n = int.from_bytes(data[i:i + extra], "little")
                i += extra
            n += 1
            out += data[i:i + n]
            i += n
            continue
        if kind == 1:
            length = ((tag >> 2) & 7) + 4
            offset = ((tag >> 5) << 8) | data[i]
            i += 1
        elif kind == 2:
            length = (tag >> 2) + 1
            offset = int.from_bytes(data[i:i + 2], "little")
            i += 2
        else:
            length = (tag >> 2) + 1
            offset = int.from_bytes(data[i:i + 4], "little")
            i += 4
        for _ in range(length):  # copies can overlap themselves
            out.append(out[-offset])
    return bytes(out[:size])


def table_entries(path):
    """(key, value) pairs from a LevelDB table: footer -> index block -> data blocks."""
    data = open(path, "rb").read()
    footer = data[-48:]
    _, i = varint(footer, 0)  # metaindex offset
    _, i = varint(footer, i)  # metaindex size
    index_off, i = varint(footer, i)
    index_size, i = varint(footer, i)

    def block(offset, size):
        raw = data[offset:offset + size]
        return snappy_decompress(raw) if data[offset + size] == 1 else raw

    def entries(blk):
        restarts = int.from_bytes(blk[-4:], "little")
        end = len(blk) - 4 - 4 * restarts
        i, key = 0, b""
        while i < end:
            shared, i = varint(blk, i)
            unshared, i = varint(blk, i)
            vlen, i = varint(blk, i)
            key = key[:shared] + blk[i:i + unshared]
            i += unshared
            yield key, blk[i:i + vlen]
            i += vlen

    for _, handle in entries(block(index_off, index_size)):
        off, j = varint(handle, 0)
        size, _ = varint(handle, j)
        yield from entries(block(off, size))


def latest_save(leveldb_dir):
    """The newest towerDefenseSave value, from the write log and the table files, or None."""
    found = []  # (sequence number, value or None for a deletion)
    for path in glob.glob(os.path.join(leveldb_dir, "*.ldb")):
        try:
            for ikey, val in table_entries(path):
                key, trailer = ikey[:-8], int.from_bytes(ikey[-8:], "little")
                if key.startswith(ORIGIN) and key.endswith(KEY):
                    found.append((trailer >> 8, val if trailer & 0xFF == 1 else None))
        except (IndexError, ValueError):
            continue
    for path in glob.glob(os.path.join(leveldb_dir, "*.log")):
        for rec in log_records(path):
            seq = int.from_bytes(rec[:8], "little")
            i = 12  # write batch header: sequence u64, count u32
            try:
                n = 0
                while i < len(rec):
                    tag = rec[i]
                    i += 1
                    kl, i = varint(rec, i)
                    key = rec[i:i + kl]
                    i += kl
                    val = None
                    if tag == 1:
                        vl, i = varint(rec, i)
                        val = rec[i:i + vl]
                        i += vl
                    if key.startswith(ORIGIN) and key.endswith(KEY):
                        found.append((seq + n, val))
                    n += 1
            except IndexError:
                pass
    if not found:
        return None
    latest = max(found, key=lambda f: f[0])[1]
    if not latest:
        return None
    # Chrome prefixes values with 1 for Latin-1, 0 for UTF-16.
    return latest[1:].decode("latin-1") if latest[0] == 1 else latest[1:].decode("utf-16-le")


def read_save(profile):
    with tempfile.TemporaryDirectory() as tmp:
        copy = os.path.join(tmp, "leveldb")
        shutil.copytree(os.path.join(CHROME, profile, "Local Storage", "leveldb"), copy)
        raw = latest_save(copy)
    return json.loads(raw) if raw else None


def skill_names(repo):
    src = open(os.path.join(repo, "src/data/allSkills.ts")).read()
    pattern = r'id: "(\w+)",\s*\n\s*name: "([^"]+)",[\s\S]*?unlockRequirements: \{ (\w+): (\d+) \}'
    return {m[1]: (m[2], m[3], int(m[4])) for m in re.finditer(pattern, src)}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--profile", default="Default", help='Chrome profile folder (default "Default")')
    ap.add_argument("--held", type=int, help="highest wave level held, for the checkpoint numbers")
    ap.add_argument("--json", action="store_true", help="print the raw save JSON and stop")
    args = ap.parse_args()

    save = read_save(args.profile)
    if not save:
        sys.exit(f"No save for localhost:5173 in Chrome profile '{args.profile}'. Try --profile 'Profile 1'.")
    if args.json:
        print(json.dumps(save, indent=2))
        return

    core = save["core"]
    saved = datetime.datetime.fromtimestamp(core["lastSave"] / 1000).strftime("%d %b %Y %H:%M") if core.get("lastSave") else "?"
    print(f"Save from {saved}: wave level {core['difficultyLevel']}, gold {fmt(core['gold'])}, castle max {fmt(core.get('maxCastleHealth', 0))}")
    print()
    for el in ELEMENTS:
        e = core["elements"][el]
        mp = core["mageProgress"][el]
        b = e["baseStats"]
        print(f"  {el:5} level {e['level']:<3} {mp['tier']} {mp['stars']}   damage {fmt(b['damage'])}, {b['attackSpeed']} atk/s")

    names = skill_names(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    owned = {k: v for k, v in core["purchases"].items() if v}
    print("\nSkills owned:")
    for el in ELEMENTS:
        row = sorted((names[k][2], names[k][0]) for k in owned if k in names and names[k][1] == el)
        print(f"  {el:5} " + ", ".join(f"L{lvl} {name}" for lvl, name in row))
    print("\nOther purchases:")
    print("  " + ", ".join(f"{k} {v}" for k, v in owned.items() if k not in names))

    if args.held is None:
        return
    print(f"\nCheckpoint numbers (holds {args.held}, dies at {args.held + 1}):")
    for level in (args.held, args.held + 1):
        budget = WAVE_BASE_HP * WAVE_GROWTH_RATE ** (level - 1)
        print(f"  wave {level}: budget {fmt(budget)} HP, incoming {fmt(budget / WAVE_INTERVAL_S)} HP/s, mean enemy {fmt(budget / ENEMIES_PER_WAVE)}")
    dies = WAVE_BASE_HP * WAVE_GROWTH_RATE ** args.held
    team = 0
    for el in ELEMENTS:
        b = core["elements"][el]["baseStats"]
        dps = b["damage"] * b["attackSpeed"]
        team += dps
        print(f"  {el:5} arrow DPS {fmt(dps)}, {dies / ENEMIES_PER_WAVE / b['damage']:.0f} hits to kill a mean wave-{args.held + 1} enemy")
    held = WAVE_BASE_HP * WAVE_GROWTH_RATE ** (args.held - 1)
    print(f"  team arrow DPS {fmt(team)}: {100 * team / (held / WAVE_INTERVAL_S):.2g}% of wave {args.held}'s incoming HP/s")


if __name__ == "__main__":
    main()
