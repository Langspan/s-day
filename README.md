# S-DAY

Swim upstream through artillery fire, rapids, and predators in this first-person Three.js survival game.

## Play offline

Open `S-DAY.html` directly in Chrome and click or tap **Begin** to enable audio and start. The file includes all game assets and needs no server or internet connection. Rebuild it after changing the source.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | A / D or ← / → | Drag left or right |
| Surge toward the surface | W or ↑ | Drag up |
| Dive | S or ↓ | Drag down |
| Bank when prompted | A or D | Tap the left or right side |
| Dive or breach when prompted | S to dive, Space to breach | Tap the screen |

Use a fresh keypress or tap after each prompt appears. Press **Esc** to pause or resume and **M** to toggle sound. Once the final title appears, click, tap, or press a key to replay.

## Build and test

Use Node.js 26 and npm. The browser tests also require Google Chrome. Run these commands from the project root.

```sh
npm ci
npm run build
npm test
```

The build writes `S-DAY.html` to the project root. The test suite checks formatting, lint, types, project rules, and simulation behavior, then rebuilds the HTML and runs Chrome playthroughs.

**Mobile testing:** Touch controls were tested in Chrome emulation. Gameplay and performance on physical phones and tablets remain unverified.
