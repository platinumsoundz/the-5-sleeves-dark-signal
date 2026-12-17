# Sleeves: Dark Signal

A **non-canon multiverse** horror-stealth spin-off of *The 5 Sleeves*. In this
twisted shard Ajaye lost: Kael is a full demon harvesting souls, Cipher is
fragmented, and the Wind settlement has gone black. Nothing here feeds back
into canon, the anime, or the comic.

Part of the Platinum Studioz ecosystem. Return to The Guild, the hub that
launches every game: <https://guild-world.vercel.app>

## Objective

Each night is an 8–12 minute run. Recover **3 Soul Lanterns** from the
blacked-out settlement and bank them inside the lit Haven at the gate.

Carrying a lantern is a trade-off: each one slows you, makes you glow, and
pings your Sleeve signal — you can drop one at any time to hide or sprint.
Optional objectives: restore 2 Relays for lantern directions and wider Haven
light, rescue 2 Survivors, and pull the Windmill lever to mask your footsteps.

## Kael's senses

Kael hunts by three senses, and the HUD shows which one is alerting him:

- **Sound** — crouching is quietest; sprinting carries furthest. Walls and
  closed doors muffle you, and wind gusts mask grass rustle.
- **Light** — your torch and the Soul Lanterns you carry are visible in his
  line of sight. Mist hollows reduce sight.
- **Sleeve signal** — abilities emit signal pings that Kael investigates, so
  spamming skills draws a trail straight to you.

His states escalate Dormant → Searching → Stalking → Hunting. Break line of
sight and stay quiet and dark to drop a state. Hide in wardrobes (hold your
breath when he passes close), under beds and tables, in cellars, tall grass,
shadow alcoves, and more — but if he sees you enter a spot, he will search it.

## Camera

Play in **third person or first person**; toggle in game (keyboard `V`,
controller R3 / right-stick click, or the HUD camera button) or set the
default in Settings / Quick Settings. Third person supports shoulder swap.

## Controls

Glyphs in game always match the last device you used.

### Keyboard & mouse

| Action | Key |
| --- | --- |
| Move | `W` `A` `S` `D` (mouse look — click the scene to lock) |
| Sprint | `Shift` (Caps Lock toggles) |
| Crouch | `C` |
| Interact / hide / hold-actions | `E` |
| Sleeve skills | `Q` / `R` |
| Torch | `F` |
| Drop lantern | `G` |
| Hold breath (wardrobes) | `H` |
| Camera third/first | `V` |
| Shoulder swap | `X` |
| Peek left / right | `Z` / crouch + `X` |
| Consumables | `1` / `2` |
| Objective overlay | `Tab` (hold) |
| Pause | `Esc` |
| Quick Settings | `Home` |

Key bindings are remappable in Settings.

### Controller

Standard gamepad (Xbox / PlayStation / Switch / generic glyphs): left stick
moves, right stick looks, A/Cross interacts, B/Circle crouches, X/Square and
RB/R1 are your Sleeve skills, Y/Triangle is the torch, R3 toggles camera,
D-pad down drops a lantern, Start/Options pauses, and the guide/menu button
opens Quick Settings (with Return to Guild and Exit to Title).

### Touch

Left-thumb virtual joystick (or D-pad / arrow cluster), drag the right half
to look, pinch to adjust camera distance, double-tap right side to swap
shoulder. Labelled action buttons (Use, skills, Crouch, Sprint, Torch,
Drop/Breath) sit in the bottom corners; the HUD lifts clear of them. Layout,
size, opacity, and left-handed mirroring are editable in the Touch Layout
Editor (Settings / Quick Settings).

## Pause & Quick Settings

Pause (`Esc` / Start / HUD pause button) freezes Kael, timers, and world
audio, and offers Resume, Quick Settings, How to Play, Restart Night, and
Exit to Title. Quick Settings (`Home` / guide button) leads with
**Return to Guild** and Exit to Title, then performance, audio, and
display/control options.

## Accessibility & settings

Reduce Motion, Large Text, high-contrast HUD, HUD scale/opacity, subtitles
with direction/distance, jump-scare intensity (Reduced by default), edge
pulse toggle, tap-rhythm hold-breath, quality/FPS targets, and full audio
mixing (master, music, heartbeat, Kael voice, SFX). Settings, progress,
Cipher fragments, touch layouts, and checkpoints are stored only in your
browser's `localStorage` — no accounts, telemetry, ads, or cloud uploads.
See [`public/privacy.html`](public/privacy.html).

## Develop & build

Requires Node.js (developed against Node 24; Vite 8 needs Node
`^20.19.0 || >=22.12.0`). No environment variables or API keys are needed.

```sh
npm install
npm run dev      # Vite dev server on http://localhost:3000
npm run lint     # tsc --noEmit
npm run build    # production build into dist/
npm run preview  # preview the production build
```

Stack: React 19, Vite 8, Three.js, Tailwind CSS 4, TypeScript. The world,
characters, and audio are original procedural geometry and WebAudio
synthesis — no external asset files.

## Licence

Proprietary — all rights reserved by Platinum Soundz. See
[`LICENSE`](LICENSE). Third-party open-source components are listed in
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
