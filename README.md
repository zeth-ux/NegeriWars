# Negeri Wars planning docs

Plan for **Negeri Wars**: a no-login web game where Malaysians tap for their state on one live map. Live leaderboard, daily reset at midnight MYT, yesterday's winner gets the crown 👑. Written 16 Dec 2026 from the K-niche project.

| File | What's in it |
|---|---|
| [PRD.md](docs/PRD.md) | Pitch, users, rules, MVP / v1 / v2 features, anti-cheat, tone, metrics, open questions |
| [DESIGN.md](docs/DESIGN.md) | Look and feel, 16 state colours, screens, map approach, tap feel, copy, accessibility |
| [TECH_STACK.md](docs/TECH_STACK.md) | Architecture, request flow, API, Redis keys, Lua tap script, daily reset, Supabase schema, env vars, free-tier math, spend limits |
| [ROADMAP.md](docs/ROADMAP.md) | Day 1 MVP, days 2 to 3 v1, week 1 to 2 map + polish, risks |
| [CLAUDE.md](CLAUDE.md) | Instructions for the Claude Code agent that builds it |

## How to use

1. Create the repo (`negeri-wars`).
2. Put `CLAUDE.md` at the root, the rest in `docs/`.
3. Open Claude Code in the repo and say: *"Read CLAUDE.md and docs/. Plan the Day 1 MVP from ROADMAP.md, then wait for my OK."*
4. Build step by step. You commit and push yourself.

## Open decisions

- [ ] Final name + domain
- [ ] Device cap (5,000/day to start?)
- [ ] Tie rule for the crown (share it?)
- [ ] When to move Upstash to pay-as-you-go and Vercel to Pro (before the first streamer, recommended)
- [ ] Manglish default vs BM/English toggle
