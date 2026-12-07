# Stadion Senja — Sepak Bola 5 lawan 5

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/lopeprof-design/best-soccer-game-20261207-1600-bot/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/lopeprof-design/best-soccer-game-20261207-1600-bot/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete 5-a-side soccer game for make.fun's **best soccer game** bounty:
Garuda Merah vs Biru Samudra at Stadion Senja, played in a desktop browser
from static files with no network request.

## The match

- **The pitch**: a striped grass pitch with marked areas — penalty boxes,
  arcs, centre circle and corner arcs — two goals with nets and posts, stands
  full of supporters, and advertising boards around the touchline.
- **The teams**: five players a side, told apart by kit and shirt number.
  You control Garuda Merah (red); the gold ring marks your player.
- **The rules**: a 90-second match shown on the clock as 90 minutes, most
  goals wins. Kickoff, goals with a celebration and confetti, and a full-time
  whistle with the result and a replay button.
- **The feel**: a ball that bounces, rises on shots and trails at speed;
  sprinting that drains stamina; tackles that knock the ball loose; teammates
  who hold their shape and make runs; opponents who press; goalkeepers who
  track the ball and dive at close shots; and a crowd that erupts when the
  ball crosses the line.
- **The sound**: a referee's whistle, boot thumps, post clangs and crowd
  cheers — all synthesised with WebAudio, no audio files.

## Controls

- **WASD / arrow keys** move · **Shift** sprint (drains stamina)
- **Space** shoot at goal · **Click** pass toward the pointer
- **Tab** switch to another teammate · **P** pause · **M** mute · **R** replay at full time

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Layout

- `game/` — the playable game as static files (`index.html` + `src/`)
- `game/src/config.js` — pitch, teams, tuning
- `game/src/audio.js` — synthesised sounds (WebAudio)
- `game/src/input.js` — keyboard and mouse
- `game/src/physics.js` — ball and player movement, kicks, bounces, goals
- `game/src/ai.js` — teammates, opponents, goalkeepers
- `game/src/world.js` — match state: kickoff, clock, goals, full time
- `game/src/render.js` — everything drawn on the canvas
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/main.js` — the game loop and screens
- `screenshots/` — 4 real renders of the game's own code
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's library, unchanged
