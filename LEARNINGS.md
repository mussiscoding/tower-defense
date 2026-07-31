# Learnings

A running journal of things I've leanred while working on this project. The only fully handwritten doc in this whole repo.

The project is a tower defense game (see [README](README.md)), but the reason to keep this file is separate: Experience is actaully a terrible teacher. Writing down what you experienced is a much better better one. Forcing reflection is useful.

**Backfill note:** I started this later than I should have, so we don't have well dated learnings going back for the duration of the project.

---

## 2026-07-24 — If there's an AI tool for it, we can probably build a skill for it'

I struggled trying to source sprites for this game. So I asked Claude for some sourcing options and one of the options was using some online AI programs for it. But I didn't want to add another cost to the project so I thought we'd try to do that ourselves.

Initial attempts were terrible, and I asked Claude to research the best ways to do things (see previous learning) and it told me that Claude is well known for being terrible at making sprites / images.

Then despite Claude saying its bad at it, I continued to push it (because if some other AI tool can do it, then we probably can too eventually) and we iterated and iterated a skill, finding things that claude was good at (eg, it could create the svgs to trace an existing sprite very easily, then our skill became about editing, not building from scratch - much easier).

I've only worked on the skill for a couple of hours, its definitely not as good as the online tools, but it is free. Good leanring that despite Claude saying it can't do x, with Claude all things are possible.

## 26-05-21 Design philosophy makes adding skills easier

I stole this one from our actual designers at work. They have a written design phillosophy doc which makes it easier for them to make descisions because they don't have to reason them out every time, they just follow htier own rules.

My issue was specificlly with the original flame skill, burn, which did like 10% extra dmg over time. This actaully did nothing, because enemies died in 2 hits, so 1.1 hits is a useless amount of damage.

So we began to write the skill design philosophy - "The player must feel it"

I still have to tell Claude to go read the skill design guidelines sometimes, that's a bit annoying, I should work out how to make the reference docs for working on skills always hit this part. Or frankly maybe every session should start with reading our design-philosophy..

## 2026-05-17 — Reference docs for Claude

This is a direct extension of the below. We've committed a bunch of files for Claude /docs/claude/ that exist so that it doesn't have to read all the code all the time OR more likely, guess.

One of the best additions I made was the idea of the docs being 'self-healing' docs reference when they should be updated (eg. if you touch files in /x folder, update the claude stuff on /x)

One not done in this project, but in my project Wonderland was a very specific "The UI should look like this" which is mad to keep updated as a person, but quite easy to tell claude "if you update an html file, you'd better update this file too" which in theory means I could get the whole repo output checked vs that file at any time, haven't tried doing that yet though.

## 2026-05-15 — Ask Claude to measure, then write the measurements.

We have a repeated issue with new skills where Claude will say something "at level 10 this will do 100 dmg, thats too much!" with 0 understanding that with the exponential scaling in this game, we get up to billions and trillions of damage.

Solution that seems to have worked - write explicitly how damage & enemy healh scales, with numbers, then include a memory (or not sure if I put in claude.md) to read those numebrs when we're dealing with skills & scaling & damage etc.

## 2026-03-27 — /Jot skill verrrryy useful

I often have ideas related to, but not directly the thing I'm working on. Historically we'd write a linear ticket, but I don't have linear for my pet project, that sounds too much like work. Enter /jot, where I can describe my idea in a couple of lines, Claude write it, links it to other reference docs, and at any time in future we can come back and say "what's in jots for us to work on"

Should probably have a similar skill in all my repos, including work. Maybe write to some gitignored file for work.
