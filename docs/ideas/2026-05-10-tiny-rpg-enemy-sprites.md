---
date: 2026-05-10
idea: Use Tiny RPG Character asset pack for enemy sprites
type: extension
extends: enemy sprites
status: idea
---

# Tiny RPG Character Asset Pack for Enemies

Consider using https://zerie.itch.io/tiny-rpg-character-asset-pack as a source for enemy sprites. The current enemies use custom sprite work — this pack could provide more variety or replace existing assets with a consistent art style.

## Rough shape
- Evaluate which characters from the pack map well to existing enemy types (goblin, giant, beast, slime, guardian)
- Could introduce new enemy types that fit characters available in the pack
- Would need to match the current sprite sheet format (EnemySprite.tsx frame-based animation)
- Art style consistency across all enemies if mixing with existing assets

## Open questions
- Does the pack's pixel scale / resolution match the current game aesthetic?
- License terms — is it free or paid, and what are the usage rights?
- Does it include walk/attack/death animations, or just idle frames?
- Replace all existing enemy sprites for consistency, or mix and match?
