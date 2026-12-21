# Browser architecture

Open S-DAY.html directly. The bundle contains the horizon image, shaders, procedural models, Web Audio synthesis and Three.js. No external requests or player data.

The core simulation owns fixed-step movement, progress, hazards, prompt timing and checkpoint resets. Gameplay imports core, positions objects relative to the swimmer, animates instanced fish and particles and mixes audio. UI translates fresh input, steps the simulation and draws transient text. The scene hosts the UI. F1 adjusts the core tuning object in memory. Prototypes have no runtime imports into the game.

## Verification

Use Node 26 and Chrome. Run npm ci and npm test. The gate runs formatting, lint, strict TypeScript, project rules, simulation tests, an esbuild single-file build and Chrome tests. The browser suite opens the file with #test for observation and fixed-step control. It counts distinct fish by rendering instance IDs through the normal depth buffer and requiring four pixels per fish. A second pass uses real time and keyboard input. No save fixtures are needed. Run npm run build to rebuild alone.
