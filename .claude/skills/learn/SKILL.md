---
name: learn
description: Capture a new entry in LEARNINGS.md — the running journal of collaboration insights for this project. Prints the file path so the user can open it in their editor, waits for them to write the entry themselves (writing it manually is how they internalise it), then reviews the newest entry for mistakes or extension ideas. Use when the user says "/learn" or wants to log a learning.
user_invocable: true
---

# learn

Tiny workflow around `LEARNINGS.md` — the project's running journal of AI-collaboration insights, linked from the README.

The point of this skill is friction reduction on capture and a lightweight review after. **The user writes the entry themselves** — writing it is how the learning cements, so the skill must not draft, suggest wording, or fill in a stub.

## Steps

### 1. Print the file path

Compute the absolute path to `LEARNINGS.md` at the repo root (from the current working directory) and print it on its own line. Warp turns absolute paths into clickable openers, so this is all the user needs.

Then tell the user, in one or two short sentences:

- Newest entry goes at the top, under the intro
- Format: `## YYYY-MM-DD — short title` on its own line, followed by the body
- Say "done" (or similar) when it's written and you'll review it

Keep this message tight — no long preamble, no re-explaining the workflow.

### 2. Wait

Return control. **Do not draft the entry, suggest wording, brainstorm titles, or offer to fill in a stub while waiting.** The user writes it manually. If they explicitly ask for help drafting, that's a different request — but by default, silence is correct here.

### 3. Review the newest entry

When the user confirms it's written, read `LEARNINGS.md`. The newest entry is under the first `## ` heading after the intro. Give a terse review covering:

- **Anything factually off?** — misremembered file paths, wrong claims about how the code works, dates that don't match, references to files that have since moved
- **Anything muddled?** — unclear phrasing, buries the lede, contradicts an earlier entry
- **One extension worth considering?** — a related insight, a place to apply the rule, a link to another entry. **One, not a list.** Only if it's actually worth adding.

A short paragraph or 2–3 bullets. If the entry is clean and there's no extension worth suggesting, say so plainly ("reads clean, nothing to add"). Don't invent feedback to look useful.
