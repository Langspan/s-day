# Game Bible: S-DAY • Operation Upstream

The living source of truth for what S-DAY is and how it should feel. Every
session reads this. Update it whenever we learn something about the fun.

## Audience and tone

Teens and adults who share short clips. The joke is a beach landing from a
war film, played by a salmon. It is staged completely deadpan: gritty, cold
and cinematic. Nothing on screen ever winks at the joke. The comedy comes only
from treating nature as a battlefield with total seriousness. No blood, no gore,
no named people or real units. Deaths are abrupt and obscured, never lingered on.

Make this short cinematic journey as compelling to watch as it is to play.
Aim for breathtaking realism throughout, from the river mist to a salmon’s scales.
Build suspense with quiet stretches and glimpses of danger, then surprise the
viewer with where and when the next strike comes.

## Core fantasy

You are one salmon in a huge school, storming upstream through an artillery
barrage toward the spawning grounds. Squadmates are picked off all around you.
You just make it past the claws, the shells and the falls. One more try and
you'll reach the gravel.

## Core loop

1. Read the current and the school, then steer into an open lane.
2. A threat telegraphs (whistle, shadow, silhouette, dark shape below).
3. React with a fresh press when a prompt appears: bank, dive or breach.
4. Succeed with a close near-miss, or be taken in first person (see Failure and
   recovery), then hard-cut back to the last safe approach and keep swimming.

There is no score, no lives and no menu between tries. Momentum never breaks.

## Run structure (HazardDirector beats)

The run is about 1,000 m and takes two to three minutes for a clean swim.

| Beat | Distance | What happens | Mood |
|---|---|---|---|
| 1. River mouth barrage | 0–250 m | Breach out of dark water into a vast estuary, about 70 m to each shore, with the run filling it to the horizon. It narrows from 130 m. Mortar whistles, geysers of whitewater and mud, salmon flung into the air, boulder tank traps, the first eagle dives | Deafening |
| 2. Rocky bear rapids | 250–580 m | Channel narrows. Grizzlies wade the rapids and crouch on ledges and slam paws into the channel, eagles strafe, driftwood snags must be breached | Deafening |
| 3. Submerged god-ray gauntlet | 580–790 m | The school drops below the surface. Muffled hum, light shafts, silence. A pike lunges out of the murk at the lens | Haunting, then a jumpscare |
| 4. Waterfall climax | 790–1,000 m | A last mortar, then three tiers. Mist, shells bursting against the rock face, a grizzly waiting at the crest. Breach prompts up each tier | Peak chaos |
| Ending | 1,000 m | Hard cut to calm, sunlit shallow gravel (see Ending) | Silence, then strings |

Pacing rule: every loud stretch is followed by a short quiet one. The quiet makes
the next lunge land as a jumpscare.

Scale rule: the battle is far bigger than the player. Shells, eagles and thousands
of salmon carry on at every distance whether or not they concern you, and the water
just ahead stays open so your own small journey reads clearly.

Suspense rule, for every predator and shell:

1. **Someone else first.** The threat takes or scatters other salmon in plain view.
2. **Hush.** The river and score duck, the view tightens and the school parts to
   leave an empty lane in front of you.
3. **Lock on.** It turns, centers on you and holds your eye.
4. **Fill the lens.** It closes fast as the prompt runs out.
5. **Consequence.** You feel it happen from inside the salmon.

The golden cottonwood marks the spawning grounds throughout the surface swim. Its
apparent size follows real distance, including after checkpoint jumps, so it is the
only progress cue. The falls are obstacles, not the goal.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Steer left / right | A / D or ← / → | Drag left / right |
| Surge up toward the surface | W or ↑ | Drag up |
| Dive below the surface | S or ↓ | Drag down |
| Breach (prompt) | Space | Tap |
| Bank aside (prompt) | A or D (fresh press) | Tap left or right half |
| Dive (prompt) | S (fresh press) | Tap |
| Pause | Escape (also on losing focus) | n/a |
| Mute | M (icon shows only when hovered or paused) | Corner icon while paused |
| Tuning | F1 | n/a |
| Swim again after the title | Any key or click | Tap |

- Arrow keys and Space never scroll the page.
- The first click, tap or key on the "Click to Begin" screen ("Tap to Begin" on touch) unlocks audio and drops the
  player straight into the barrage.

## Quick-time events (QTESystem)

Prompts appear only for big moments: an eagle dive, a bear paw slam, a direct
mortar drop, the pike lunge and each waterfall leap.

- **Look:** small, clean white sans-serif text at bottom center, such as
  `A  Bank aside  D`, `SPACE  Breach` or `S  Dive`. A small circular countdown ring
  sits just above it. No banners, boxes, colors or glow.
- **Which prompt:** eagles and the dive under the surface ask for `S  Dive`. Bear
  paws, mortar drops and the pike ask for `A  Bank aside  D`. Driftwood snags, each
  falls tier and the crest ask for `SPACE  Breach`. Touch text reads "Tap left or
  right to bank", "Tap to dive" or "Tap to breach".
- **Timing:** each window lasts about 1.2 s (the `reactionTime` tuning value), plus a
  120 ms grace buffer.
- **Time dilation:** a brief slow-motion beat while the threat fills the frame.
- **Input hygiene:** only a fresh press after the prompt appears counts. A movement
  key already held never passes or fails a prompt.
- **Success:** a tight near-miss. The salmon whips past the claws or clears the
  splash, droplets hit the lens and the camera shakes.
- **Failure:** the death cut (see Failure and recovery).

## Hazards (nature as WWII combat)

- **Mortar strikes (artillery):** a rising whistle from above, then a towering
  geyser of whitewater and river-bottom mud. Direct blasts launch bounded groups of
  nearby salmon ragdolling high in front of the camera.
- **Boulders (tank traps):** jagged rocks block lanes in the shallows and can pin the
  swimmer if the current is misread. Steering avoids them; no prompt.
- **Driftwood snags (wire):** a tangle across the whole channel. Breach over it.
- **Bald eagles (dive-bombers):** a scream overhead and a dark shadow racing across
  the water, then a level approach dead center, wings to the screen edges and talons
  down. Prompt: dive. If it catches you, it carries you up over the whole river.
- **Grizzly bears (dug-in gunners):** towering dark silhouettes in the misty rapids
  and on ledges. They swat other salmon, wade in to meet you and lunge face first at
  the lens (bank prompt).
- **Pike (underwater ambush):** a huge shadowy shape lunges from the murky depths
  toward the lens during the quiet submerged stretch. Prompt: bank.
- **Waterfall (the final assault):** roaring tiers, shells bursting against the rock,
  and a grizzly at the crest. Timed breach leaps past its jaws.

## Feel targets

Each of these should become a test or an F1 readout.

- **First moment:** about a second of dark, muffled water, then a high breach that
  reveals the estuary. Within 3 s of the first click shells are falling and fish
  are flying. No tutorial text.
- **Camera (FirstPersonSalmonController):** 100% first person at the salmon's eye
  level, skimming just under or breaking across the surface. Never a chase camera.
  A rhythmic side-to-side tail-thrash sway while swimming, a heavy pitch tilt when
  surging or cresting whitewater, and a smooth glide while submerged. Spray and
  droplets hit the lens.
- **Steering:** releasing a half-second turn coasts about 0.45 m. That middle
  response kept control without a sharp snap (1.25 m felt floaty, 0.06 m felt
  twitchy).
- **Steering room:** 14 m either side in the estuary, 5.6 m in the narrows.
- **The school (SchoolSystem):** 150 instanced salmon, boids-lite, around and ahead
  of the camera. In ordinary swimming views at least 80 read as distinct fish (four
  or more rendered pixels each). A predator filling the lens, a swell or the falls may
  hide them briefly. A host of 2,600 distant salmon (1,300 on touch screens) fills
  the river beyond them.
- **Rocks:** keep 2.12 m of lateral clearance or stop 2.5 m short. A pin allows
  380 ms to break free before the impact cut.
- **Performance:** 60 simulation steps per second and a target of 60 rendered
  frames per second on desktop and mobile.
- **Failure and recovery (CheckpointManager):** claws, jaws or whitewater fill the
  whole frame, then a hard jump cut to the last safe approach. No
  game over, retry button, fade or death counter. An eagle carries you for 1.9 s, a bear
  holds you for 0.95 s, a pike for 0.8 s, and everything else cuts at 0.5 s.

## Audio (AudioEngine)

Web Audio synthesis only, so the game needs no network. The audio sells the joke.

- **Breathing:** heavy, exhausted human panting and gasps when the salmon breaches
  or fights strong current. It is the only hint that the fish is a soldier.
- **Score:** an urgent wartime orchestral bed for the assault: low brass, driving
  strings, snare tension. It swells into the waterfall.
- **War sounds:** falling mortar whistles, deep bass detonations above and below the
  water, eagle screams, bear roars, the river's roar.
- **Underwater filter:** whenever the camera goes under, a low-pass filter muffles
  everything above into a deep, tense hum. Surfacing snaps the chaos back.
- **Ending:** silence after the falls, then soft, somber strings.
- Tune the synth mix by ear on real speakers and phones.

## Ending and title card

1. After the last crest, hard-cut from full chaos to calm, sunlit shallow gravel.
2. The school pairs off over the gravel, releases eggs, rolls belly-up and drifts
   beneath the golden cottonwood.
3. The camera breaks the surface slowly and looks out over a quiet golden mountain
   river. It bobs gently while soft strings fade in.
4. "S-DAY" fades into the center in bold white sans-serif with a very faint drop
   shadow. Hold the frame. Nothing else on screen.
5. Any key, click or tap swims again.

## Look rules

- **Never a HUD.** No health, counters, distance, stamina, map or score. Every frame
  should look like a raw movie clip. The only text ever shown is "Click to Begin",
  a QTE prompt, and the title.
- Realistic, gritty lighting: hazy cold morning light through river mist, god-rays
  through the surface, foam and spray on the lens. Never cartoony.
- Salmon keep real scale, hooked snouts, fins, forked tails, dark backs and
  saturated red flanks.
- Predators read first as silhouettes and shadows, then fill the frame.
- Eagles circle over the surface swim and carry off other salmon. The player should
  see squadmates taken before facing an eagle.
- Hazards are river things that echo war props: root wads for mines, branch tangles
  for wire, falling boulders for depth charges. The mortar shell is the one literal prop.
- The camera is a wet lens in the river. Surfacing drains water off it, near blasts
  shake and blur it, and only the nearest water falls out of focus.
- The banks and river texture pass at true swimming speed.
- Warm, golden light is saved for the ending.
- Keep the camera inside the school.

## Technical architecture

Vite-free single-file build: TypeScript and Three.js bundled by esbuild into
`S-DAY.html`, 100% client side, opened directly. Systems map to the brief's
modules as described in [ARCHITECTURE.md](ARCHITECTURE.md):
FirstPersonSalmonController, SchoolSystem, QTESystem, HazardDirector, AudioEngine
and CheckpointManager.

## Current priorities

1. [x] Playable build: four beats, prompts, deaths, ending
2. [ ] Keep mortar bursts from hiding the whole school: smaller particles, bounded
   launch groups, fish kept near the surface, verified by rendered pixels
3. [ ] Block before rock contact and reset into a clear lane so pins never hide the
   river
4. [ ] Verify end to end with real input: camera sway, zero HUD, geysers launching
   fish, underwater muffling, prompt look and fresh-press rule, hard-cut deaths,
   title card
5. [ ] Retest on physical phones: touch prompts, frame rate, audio unlock
6. [ ] Tune the synth mix by ear

## Studio rules

No persistent HUD, blood, names, tracking, network requests or saves. This
game's survival tone supersedes the template's cheerful tone and score display.
Test the offline file before sharing. Keep source and test data separate and
record asset credits.

## Words we use

- **Physics tick:** one small fixed step of motion.
- **Instancing:** drawing the whole school with one shared fish model.
- **Checkpoint:** a safe place to try again.
- **Prompt (QTE):** the brief bottom-center cue that asks for one fresh press.
- **Death cut:** the frame-filling hit followed by the hard jump cut back.
