# Browser architecture

Open S-DAY.html directly. The bundle contains the horizon and spawning island images, shaders, embedded GLB predators, instanced sockeye, gravel color and normal maps, embedded audio recordings mixed with Web Audio and Three.js. The build reads the WebP copies of the four generated paintings. The PNG files are their lossless masters. No external requests or player data.

The core simulation owns fixed-step movement, progress, hazards, prompt timing and checkpoint resets. Gameplay imports core, positions objects relative to the swimmer, animates instanced fish and particles and mixes audio. UI translates fresh input, steps the simulation and draws transient text. The scene hosts the UI. F1 adjusts the core tuning object in memory. Prototypes have no runtime imports into the game.

## Rendering

world.ts draws the scene into the antialiased HDR target owned by lens.ts. The lens then adds bloom, contact shading, near focus, shock rings, concussion, lens water, depth-aware light shafts, grading and grain in one pass. Setting the fish ID flag skips the grading but keeps the same antialiased target, so tests count what the player can see.

- waves.ts builds one tiling map of slopes, height and foam lace. The river, falls, shafts and rocks share it.
- water.ts moves its texture at true swimming speed. Wave height stays in step with the fish motion in core/shoal.ts, so change both together.
- core/valley.ts sets the estuary's width and gentle upstream climb. The same formulas run on the GPU, so change both together.
- host.ts draws the distant salmon beyond the school, animated entirely on the GPU. They are scenery and never touch the simulation.
- world.ts stages each threat: foreshadow() shows it striking others and quiets the river, then the threat locks on. school.ts parts the salmon to clear the lane.
- forest.ts scrolls the banks and trees on the GPU and dissolves them before they wrap.
- flock.ts flies the eagles that take other salmon, and predators.ts bends their wings on the GPU. They cannot touch the player or change the population.
- HazardDirector.adapt lowers resolution only during play, after sustained slow frames, and restores it later.

## Verification

Use Node 26 and Chrome. Run npm ci and npm test. The gate runs formatting, lint, strict TypeScript, project rules, simulation tests, an esbuild single-file build and Chrome tests. The browser suite opens the file with #test for observation and fixed-step control. It counts distinct fish by rendering instance IDs through the normal depth buffer and requiring four pixels per fish. The real-time test checks keyboard input, warnings and retries. The audio test measures stereo samples from the master output in offline Chrome, verifies mute and pause, and compares the quiet arrival with the closing strings. No save fixtures are needed. Run npm run build to rebuild alone.
