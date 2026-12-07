<div align="center">

# ⚔️ Reflex Arena

**A fast-paced reflex combat game for the browser.**
Read the attack, click the right stance, swap the right gear – faster than your opponent can blink.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Web Audio](https://img.shields.io/badge/Music-Web_Audio_API-FF6F00)

<img src="docs/gameplay.jpg" alt="Gameplay: the enemy attacks with ARC and three stance icons pop up in the arena" width="720" />

</div>

---

## 🎮 The game

An enemy attacks with **ARC**, **BLADE** or **BOLT**. You have a split second to answer with **both hands**:

- 🖱️ **Right hand** – click the matching stance icon. The icons pop up in random spots, so you have to read *and* aim.
- ⌨️ **Left hand** – switch to the matching gear with `A` `S` `D`.

| Attack | Stance icon | Gear |
|:---:|:---:|:---:|
| ARC | 🔮 | Staff `A` |
| BLADE | ⚔️ | Sword `S` |
| BOLT | 🏹 | Bow `D` |

Hit it fast and you get a **Perfect**. Click the wrong icon or run out of time and you lose a heart.
Watch out for **feints**: a shaking, dashed attack is a fake that changes mid-swing – wait for the real one.

<div align="center">
<img src="docs/god-mode.jpg" alt="A GOD MODE popup showing a 212 ms reaction time" width="49%" />
<img src="docs/perks.jpg" alt="Wave cleared screen with three perks to choose from" width="49%" />
</div>

## ✨ Features

### 🗺️ Campaign with an ending
Three acts, each with four waves and a boss with its own HP bar. Beat the final boss to win – and unlock **Endless** mode.

| Act | Area | Boss |
|:---:|---|---|
| I | Ember Outskirts | 👹 Cinder Brute |
| II | Frozen Citadel | 🧊 Frost Warden |
| III | The Hollow Throne | 👑 The Hollow King |

### 🃏 Roguelite perks
After every wave you pick **one of three perks** – Slow Time, Iron Heart, Shield, Kindling, Heavy Hitter and more. Every run plays a little differently.

### ⚡ Every millisecond counts
Every hit shows your **reaction time** together with a hype line that matches it – from `SNAIL MODE 🐌` all the way up to **`GOD MODE`**.

### 🔥 Combo & ON FIRE
Chain hits for an XP multiplier of up to **×4**. Five Perfects in a row set you **ON FIRE**: the screen glows, the music gets a new layer and XP flows faster – until your first mistake.

### 📈 Progression that sticks
- A lifetime **Combat Reflex** level that carries over between runs
- **22 achievements** to hunt
- **Arena themes** and the **Insane** difficulty unlocked by leveling up
- Personal bests per mode and difficulty

### 🎵 Procedural soundtrack
The music is generated live with the **Web Audio API** – no audio files. The tempo climbs with the difficulty, bosses switch to a darker chord progression and ON FIRE adds a lead melody. Press `M` to mute.

<div align="center">
<img src="docs/menu.jpg" alt="Main menu with profile level, game modes, difficulties and arena themes" width="49%" />
<img src="docs/run-end.jpg" alt="Run complete screen with XP, accuracy, reaction times and achievements" width="49%" />
</div>

## 🕹️ Controls

| Key | Action |
|---|---|
| **Mouse click** | Choose the stance icon |
| `A` / `S` / `D` | Gear: Staff / Sword / Bow |
| `1` / `2` / `3` | Pick a perk |
| `Space` | Start / retry a run |
| `M` | Mute music |

## 🚀 Getting started

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/SaneX8/reflex-arena.git
cd reflex-arena
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) and press **Space**.

To build an optimized version: `npm run build && npm start`.

## 🧱 How it's built

- **Next.js 16 + React 19**, all in TypeScript
- **Game logic in a single reducer** ([`gameReducer.ts`](app/lib/gameReducer.ts)): timers only dispatch actions, so the rules stay pure and easy to follow
- **Tailwind CSS 4** for styling, with a few hand-written CSS animations (popups, ON FIRE glow, feint jitter)
- **Web Audio API** step sequencer for the music ([`music.ts`](app/lib/music.ts))
- **localStorage** for the profile, achievements and best records – no backend needed

```
app/
├── components/        UI: arena, HUD, menu, perk picker, run-end screen, toasts
└── lib/
    ├── gameReducer.ts   game rules and state machine
    ├── campaign.ts      acts, waves, bosses and perks
    ├── attackEngine.ts  attack spawning, feints and icon placement
    ├── difficulty.ts    reaction windows and difficulty ramp
    ├── achievements.ts  achievement definitions
    ├── profile.ts       persistent player profile
    ├── hype.ts          reaction-time tiers and hype lines
    └── music.ts         procedural soundtrack
```

---

<div align="center">

Made by **[SaneX8](https://github.com/SaneX8)** – how fast are *your* reflexes? ⚡

</div>
