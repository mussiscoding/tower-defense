#!/usr/bin/env python3
"""Damage by source over a playthrough, from investigations/balance-<run>.jsonl.

While `npm run dev` is running, the game posts a snapshot every 30s (the last
minute's damage per second, as % by source, no overkill counted) and the dev
server appends it to that run's file. Resetting the game starts a new run.

Usage (from the repo root):
  python3 scripts/balance-log.py                 # newest run: one line per snapshot, then the latest in full
  python3 scripts/balance-log.py --run 20261203-1405
  python3 scripts/balance-log.py --csv > run.csv # every source's % per snapshot, for a spreadsheet
"""
import argparse
import csv
import glob
import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ELEMENTS = ["fire", "ice", "earth", "air"]
SUFFIXES = [("D", 1e33), ("N", 1e30), ("O", 1e27), ("S", 1e24), ("s", 1e21), ("Qi", 1e18),
            ("Q", 1e15), ("T", 1e12), ("B", 1e9), ("M", 1e6), ("K", 1e3)]


def fmt(x):
    for suffix, unit in SUFFIXES:
        if x >= unit:
            return f"{x / unit:.3g}{suffix}"
    return f"{x:.3g}"


def skill_names():
    src = open(os.path.join(REPO, "src/data/allSkills.ts")).read()
    return {m[1]: m[2] for m in re.finditer(r'id: "(\w+)",\s*\n\s*name: "([^"]+)"', src)}


def name(source, names):
    if source == "unattributed":
        return "UNATTRIBUTED"
    if source == "click":
        return "Clicks"
    if source.endswith("_arrow"):
        return f"{source[:-6].capitalize()} arrows"
    return names.get(source, source)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--run", help="run id (the part after balance- in the file name); default the newest")
    ap.add_argument("--csv", action="store_true", help="write CSV to stdout")
    args = ap.parse_args()

    files = sorted(glob.glob(os.path.join(REPO, "investigations", "balance-*.jsonl")), key=os.path.getmtime)
    if args.run:
        files = [f for f in files if f.endswith(f"balance-{args.run}.jsonl")]
    if not files:
        sys.exit("No balance runs in investigations/ yet (play with `npm run dev` for 30s+).")
    path = files[-1]
    snaps = [json.loads(line) for line in open(path) if line.strip()]
    names = skill_names()

    if args.csv:
        sources = sorted({s for snap in snaps for s in snap["pct"]}, key=lambda s: -max(sn["pct"].get(s, 0) for sn in snaps))
        w = csv.writer(sys.stdout)
        w.writerow(["minutes", "wave", *(f"{el} level" for el in ELEMENTS), *(f"{el} stars" for el in ELEMENTS),
                    "damage/s", *(name(s, names) for s in sources)])
        for snap in snaps:
            w.writerow([round(snap["played"] / 60, 1), snap["wave"],
                        *(snap["mages"][el]["level"] for el in ELEMENTS), *(snap["mages"][el]["stars"] for el in ELEMENTS),
                        f"{snap['total']:.4g}", *(snap["pct"].get(s, 0) for s in sources)])
        return

    print(f"{os.path.relpath(path, REPO)}: {len(snaps)} snapshots")
    for snap in snaps:
        mages = " ".join(f"{el[0].upper()}{snap['mages'][el]['level']}/{snap['mages'][el]['stars']}*" for el in ELEMENTS)
        top = sorted(snap["pct"].items(), key=lambda kv: -kv[1])[:4]
        unatt = snap["pct"].get("unattributed", 0)
        print(f"  {snap['played'] / 60:6.1f}m wave {snap['wave']:<4} {mages}  {fmt(snap['total']):>7}/s  "
              + ", ".join(f"{name(s, names)} {p:.0f}%" for s, p in top)
              + (f"  [unattributed {unatt}%]" if unatt else ""))
    # What was bought between snapshots (snapshots from before this was logged have no "bought").
    prev = None
    buys = []
    for snap in snaps:
        if "bought" not in snap:
            continue
        if prev is not None:
            new = [f"{name(k, names)}{'' if k in names else f' {v}'}" for k, v in snap["bought"].items() if prev.get(k, 0) < v]
            if new:
                buys.append(f"  {snap['played'] / 60:6.1f}m wave {snap['wave']:<4} " + ", ".join(new))
        prev = snap["bought"]
    if buys:
        print("\nBought:")
        print("\n".join(buys))

    last = snaps[-1]
    print(f"\nLatest (wave {last['wave']}, {fmt(last['total'])}/s):")
    for s, p in sorted(last["pct"].items(), key=lambda kv: -kv[1]):
        print(f"  {name(s, names):28} {p:5.1f}%")


if __name__ == "__main__":
    main()
