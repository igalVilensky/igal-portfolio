> M3.4 below supersedes the M3.3 geometry, shell omission, particle budgets and
> travel timing described in this historical report. The route geometry retains its crossings.
> See M2 below for how crossings render during passenger travel.

# M3.3 — Light journey visuals

## M7 passenger visuals

Automatic travel retains distance-aware acceleration and deceleration. The
camera stays on the route centerline, and journey flow follows the automatic
velocity profile. The optional boost, lateral drift, bank, and relative look
controls described in older milestones have been removed. The M2 foreign-stream
mask still clips shells, ribbons, and particle footprints inside the active route
while retaining its transparency. The existing per-route developer tuning
continues to apply to automatic travel and stream appearance.


## Maintenance contract

Use the five shared families and authoritative route curves and frames. Physical
endpoint colors stay independent of travel direction and passenger progress.
Keep camera control in the passenger module. Keep exterior detail restrained,
curve uniforms per path, shader displacement bounded, and quality and reduced
motion tied to the foundation. Dispose owned curve textures, geometry and
materials. Stream tuning stays in the opt-in `?visuals` console API.
## Architecture and ownership

The existing renderer, world update loop, path registry, cubic curves, boarding,
progression, localization and passenger camera remain authoritative. No topology,
travel timing, island positions or camera code changes are part of this milestone.
`lightstream.ts` supplies the existing transported section/portal frames and creates
one effect per route. `lightstream-effects.ts` owns typed presets, physical endpoint
colors, ribbons, procedural particles, detail smoothing and resource teardown.
`lightstream-patterns.ts` contains the five adapted GLSL function sets.

Each path has one six-ribbon indexed geometry (128 longitudinal segments), one
384-seed particle buffer, two materials, and a 65×3 RGBA float curve/frame texture.
The texture replaces the prototype's three 33-vector vertex uniform arrays. It
uses NoColorSpace, nearest sampling and manual interpolation. Only numeric seeds
are shared conceptually: no path can overwrite another path's curve or uniforms.
The renderer shares identical shader programs across paths of a family. Numeric
and color changes retain materials and geometry; family changes dispose replaced
materials. Teardown disposes both geometries, materials and the curve texture,
then removes the effect group before world tree disposal. No lamps are added.

Frames use the same Three.js parallel-transport/Frenet frame cache as portals,
with projected normal interpolation and a fallback perpendicular axis. Vertical
and high-arched routes are tested. Curves, frame sampling and bounds use physical
arc-length coordinates. Ribbon geometry stores center, normal, binormal and ribbon
parameters; shaders displace it within conservative five-unit expanded bounds.
Particles carry the same route bounds. Frustum culling remains enabled.

## Families and assignments

These are artistic interpretations, not canonical correspondences.

- Air: silver-white translucent filaments, gentle spirals and floating points.
- Water: turquoise/deep-blue waves, caustic-like moving bands and fluid points.
- Fire: amber/gold ribbons, organic pulses and ember-like points.
- Duality: two complementary intertwined ribbon colors and rhythmic patterns.
- Geometry: narrow faceted strands, connected-looking segments and constellation points.

| Stable path ID | Internal letter metadata | Family |
| --- | --- | --- |
| malkhut-yesod | Tav / double | Duality |
| yesod-hod | Lamed / simple | Geometry |
| yesod-netzach | Nun / simple | Geometry |
| hod-tiferet | Samekh / simple | Geometry |
| netzach-tiferet | Yod / simple | Geometry |
| tiferet-chesed | Chet / simple | Geometry |
| tiferet-gevurah | Tzadi / simple | Geometry |
| chesed-chokhmah | Bet / double | Duality |
| gevurah-binah | Gimel / double | Duality |
| chokhmah-keter | Heh / simple | Geometry |
| binah-keter | Vav / simple | Geometry |
| chokhmah-binah | Shin / mother | Fire |
| chesed-gevurah | Alef / mother | Air |
| netzach-hod | Mem / mother | Water |
| keter-tiferet | Dalet / double | Duality |
| chesed-netzach | Kaf / double | Duality |
| gevurah-hod | Peh / double | Duality |
| tiferet-yesod | Resh / double | Duality |
| chokhmah-gevurah | Zayin / simple | Geometry |
| chokhmah-tiferet | Tet / simple | Geometry |
| binah-chesed | Kuf / simple | Geometry |
| binah-tiferet | Ayin / simple | Geometry |

Default presets derive restrained intensity, density, ribbon complexity and flow
speed variation deterministically from the stable path ID. The optional registry
`effect.preset` can name a family without changing letter metadata or connections.
The shared endpoint palette is pearl Keter, ice Chokhmah, lavender Binah, seafoam
Chesed, rose Gevurah, gold Tiferet, teal Netzach, blue Hod, lilac Yesod and sand
Malkhut. Mother paths use explicit silver, water and fire overrides. Each path
can override its endpoint pair independently. Endpoint colors are stream art;
this module does not recolor the islands themselves.

## Coordinates, direction and journey

`u=0` is always registry `from`; `u=1` is always registry `to`. Endpoint colors
use that physical coordinate in either direction. Duality alternates its two
colors between ribbons. Particle gradient uses physical curve position.
Traveller fraction is the existing passenger fraction. `progress(fraction)` is
exactly the existing quintic curve coordinate; reverse travel uses `1-progress`.
Travel direction affects accumulated particle/pattern flow, never endpoint color.
Animation time, accumulated flow, traveller fraction and physical coordinate are
separate. Journey energy follows a broad sine envelope with gentle endpoints.
Detail interpolates exponentially, including after disembarking. The centerline
remains clear and the destination/world stay visible. No fullscreen effects,
bloom pass, FOV animation, recentering, controller or passenger envelope is added.

Uniforms belong to each path: texture, length, colors, intensity, animated time,
flow, detail, energy, physical traveller coordinate and direction. Time originates
in the existing world loop and is scaled by the path preset. There is no second
clock or animation loop. Shader outputs include r186 tone-mapping and color-space
chunks; CSS hex colors are converted once by Three.Color. Global rendering
configuration is unchanged.

## Quality, restraint and developer tuning

Distance is sampled against 33 points over the whole curve, rather than only its
endpoints and midpoint. Nearby detail fades over 12–95 world units. Distant paths
retain two faint ribbons and no visible particles. Extra ribbons fade with detail;
particles disappear only after their alpha is negligible. Active detail follows
the traveller envelope. Low/medium/high particle caps are 80/192/384 per path,
further multiplied by preset density. Reduced motion freezes procedural animation
and accumulated flow and hides particles; passenger reduced-motion timing remains
owned by the existing controller. Numeric detail changes do not rebuild geometry.

The existing opt-in `?visuals` API gains:

```js
innerWorldVisuals.streams.inspect()
innerWorldVisuals.streams.apply('netzach-hod', {
  intensity: .7, particles: .5, complexity: .6,
  exterior: .35, journey: 1, speed: .8,
  colors: ['#39cdbd', '#345cb8'], family: 'water'
})
innerWorldVisuals.streams.exportJSON()
```

This is session-only developer configuration, with bounded finite values and hex
colors. No player controls or labels were added. Exported entries have stable
path IDs and can be individually reapplied. There is no persistence/import UI.

## Prototype audit

The supplied HTML is reference material, not task instructions. The original
was preserved in Downloads. Both the original CDN r128 version and a temporary
module-import r186 harness were run in Chrome; all five effect buttons worked.
The prototype has no intrinsic syntax incompatibility in those shaders under
r186's ShaderMaterial GLSL compatibility path. Its classic global Three.js script
must not be copied into this ESM application. Its custom output shaders omit the
modern color-space/tone-mapping chunks; those were added here.

Adopted: family rib/pattern/particle functions, transported curve placement,
procedural seeds, smooth proximity richness and journey energy. Adapted: per-path
ownership, float texture curve sampling, budgets, expanded culling bounds,
physical endpoint color coordinates, quality presets and resource teardown.
Rejected: demo world and islands, orbit and travel controllers, FOV animation,
automatic free-look recentering, phase HUD/progress bar, fullscreen fade,
5,000 particles per path, unconditional tube shell, opaque metallic intermediate
rings, shared mutable curve uniforms, disabled culling, direction-swapped endpoint
colors and 21 transformed ghost copies of one curve as a world-density benchmark.

## Validation and limits

Validation results are recorded below after the final checks. Browser evidence
uses Chrome WebGL2 with SwiftShader, not a physical GPU. Disposable captures and
logs are under `/tmp`. No Git operations or dependency changes were performed.

### Completed browser evidence

Chrome headless WebGL2/SwiftShader rendered actual E-boarded trips through:
Chesed→Gevurah (Air), Netzach→Hod (Water), Chokhmah→Binah (Fire),
Malkhut→Yesod (Duality), Yesod→Hod (Geometry), and Keter↔Tiferet.
Each completed with walking ownership restored and no failed shader-program
diagnostics or runtime exceptions. Mid-flight captures were inspected for all
five families and both high-arch directions. The curves remained visible ahead,
with no full-screen obstruction. Most journey captures use a 640×400 viewport
and 0.5 renderer pixel ratio for practical software rendering. They establish
rendered behavior, not high-resolution artistic approval or motion comfort.

The full-world overview was also inspected at 960×600. All 22 effect groups were
present, with faint connections rather than a dominant luminous network. Distant
ribbon width blends toward a broader filament so subpixel lines remain legible;
nearby/active widths recover the family-specific pattern. Destination-only labels
were visible at the initial station; localization and topology also passed tests.
No Hebrew metadata is exposed by these effects.

An additional 390×640 touch-emulated journey, Malkhut→Yesod, used reduced motion
and a reconstructed Creation Studio fixture picked up through the Studio adapter.
A real CDP touch drag changed the view direction from approximately
`[0,.250,-.968]` to `[-.347,-.110,-.932]`. Arrival retained the exact mesh UUID,
held logical ID and walking ownership, with no particles or shader failures.
This was a fixture reconstruction, not a complete design/print workflow.
The final exterior width/alpha and distant draw-range adjustments were subsequently
checked with all families and all quality presets; the complete travel matrix was
not repeated after those numeric visual adjustments.

Repeated family switching (five families, five cycles) left GPU counts unchanged.
The final clean session held 218 geometries, 22 uploaded textures and 18 shader
programs before/after tuning. A longer traversal session that loaded more of the
world held 579 geometries, 59 textures and 46 programs before/after tuning. Growth
while first visiting buildings is lazy world loading, not evidence of a stream
leak. Unit checks also observe texture/material disposal explicitly.

All low/medium/high presets compiled the family variants with no failed program
diagnostics. A representative density .6 drew 48/115/230 points respectively.
Final clean overview and isolated effect renders returned WebGL error 0. One
earlier long world diagnostic session returned GL_INVALID_OPERATION (1282) and
Chrome logged texture/sampler mismatch messages after diagnostic shadow changes.
This was absent after a fresh reload and absent in isolated stream rendering;
its cause was not established. Do not treat this milestone as full-world WebGL
error certification across all lighting/debug configurations.

### Performance comparison

A temporary browser harness reconstructed the previous implementation's dormant
64×4 far tubes and original shader from the pre-change source inspection. It
used the same 22 route curves, renderer, 960×600 viewport and distant camera as
the new effects. Twelve synchronous renders per case included `gl.finish()`:

| Isolated distant connections | Previous reconstruction | M3.3 |
| --- | ---: | ---: |
| Draw calls | 22 | 22 |
| Triangles | 11,264 | 11,264 |
| Points | 0 | 0 |
| Mean software render + finish time | 1.04 ms | 1.86 ms |
| WebGL error | 0 | 0 |

These are short software-renderer samples; they show additional shader cost,
not a hardware speedup or a frame-time guarantee. This is an isolated exterior
comparison, not a preserved executable snapshot of the full previous world or
an equivalent active-flight benchmark. World-side frame costs are dominated by
existing buildings and cannot be inferred from this table.

Source ownership comparison: previous stream renderer allocated 70 geometries
(including the shared ring and three passenger-envelope geometries), 26 materials
and no textures. The new implementation owns 44 geometries, 44 materials and 22
small curve textures. Program variants increase from one ribbon effect to five
ribbon and five particle programs, shared across paths. These are allocation
counts from source, distinct from lazily uploaded renderer.info counts.
Distant drawing now drops extra ribbons after their alpha fades, preserving the
previous distant triangle budget. Low quality caps active particles at 80 per
path before preset density; inactive distant particles draw nothing.

### Automated checks and build

- Final focused run: five file suites passed (effects, topology/navigation,
  passenger camera, physical objects and visual foundation).
- Tree/world suite: 20 tests passed, including effect isolation, budgets,
  resource disposal, portal frame agreement and existing gameplay checks.
- Scoped TypeScript no-emit validation passed for `world.ts`, `lightstream.ts`
  and their typed dependencies against installed r186 types. This does not claim
  a repository-wide Vue/TypeScript check; the production build compiles the SFC.
- Production build result is appended below. No dependency upgrade was made.
- An early test-runner child process terminated without diagnostics; the direct
  tree runner was used successfully. One concurrent build was interrupted (143);
  the final build runs after stopping the development server.

### Remaining limits and extension points

Physical desktop/mobile GPUs, thermals, sustained FPS, default-resolution flight
comfort and full human artistic approval remain untested. No pointer-lock flight
session or complete manual EN/DE/RU round-trip was repeated for M3.3. All 44 travel
directions were covered by existing automated navigation/object continuity tests,
not by 44 rendered playthroughs. No full previous-world active-flight timing
baseline was available. The old house rendering limitations remain.

Future work can add approved per-path presets through the shared configuration,
calibrate palette/ribbon width on real displays, profile actual GPUs and adjust
quality budgets. Keep those changes inside the existing renderer/loop; do not
replace topology or camera ownership. No new gameplay, physics, lamps, bloom,
audio, buildings, educational overlays or player configuration UI were added.

### Modified files

- `app/arrival-lab/tree/lightstream-patterns.ts` — adapted family GLSL functions.
- `app/arrival-lab/tree/lightstream-effects.ts` — presets, colors, shaders, quality and ownership.
- `app/arrival-lab/tree/lightstream.ts` — effect integration and robust shared sections.
- `app/arrival-lab/tree/world.ts` — quality forwarding and explicit effect disposal.
- `app/arrival-lab/tree/TreePreview.client.vue` — foundation quality and opt-in stream tuning/export.
- `app/arrival-lab/tree/lightstream-effects.test.mjs` — focused architecture checks.
- `app/arrival-lab/tree/tree.test.mjs` — world test loader and updated rendering assertions.
- `AGENTS.md` — ongoing light-journey conventions.
- `docs/world/LIGHT_JOURNEY_VISUALS.md` — architecture, assignments, audit and validation report.

The authoritative `topology.ts`, `passenger.ts`, physics registry and Studio
implementation were not modified. The supplied reference HTML remains intact.

Final `npm run build`: passed (exit 0), including 23 prerendered routes and Nitro
server output. Existing Browserslist age and CSS/minifier warnings remain.

# M3.4 — Straight light streams and flight dynamics

## Current architecture

The same 22 stable registry entries, metadata, family assignments, island positions,
station coordinates, renderer and world loop are retained. `topology.ts` now derives
one `LineCurve3` per route. Lift and bend fields were removed; station angle overrides
remain to preserve separate boarding mouths and safe building approaches. Portal
orientation uses the actual straight tangent. Crossings have no navigation triggers.
The west-side Tiferet mouth preserves clearance from the unchanged house.

Each existing effect now owns a continuous double-sided cylindrical shell, radius
3.25, 32 radial segments and one longitudinal segment (64 triangles). The wall
uses normal alpha blending, a tinted translucent base, soft view-angle edges and
subtle moving rings adapted from the v2 reference. It remains at every distance,
quality and reduced-motion setting. It never depends on ribbon/particle detail.
The existing six ribbons and family shaders complement the wall; no new light,
bloom, fullscreen layer, FOV animation or renderer was introduced. All shader
outputs use installed r186 tone-mapping/color-space chunks. Global sky, lighting,
exposure and color management are unchanged.

Per-path texture, uniforms, colors, shell and effect resources remain independent.
Family changes replace only ribbon/particle materials. Numeric tuning retains all
geometry/materials. Teardown disposes shell geometry/material, both effect geometries,
both effect materials and the NoColorSpace curve texture before removing the group.

## Particles and quality

Each route allocates 768 deterministic seeds, with complete angular coverage.
Low/medium/high draw caps are 192/384/768, multiplied by per-path density (.8–1 by
default). Only nearby/active particles render; distant shells remain visible.
An active flight distributes particles within a moving 90-unit window around the
physical passenger coordinate rather than spending the full budget across a long
route. All five family functions are retained, including their particle brightness
variation. Points use the reference's 2.4–16 pixel limits and brighter soft cores; the current
renderer height and camera FOV determine the perspective point scale.
Active detail stays present through departure/arrival instead of falling to zero
at flight endpoints. Procedural animation and particles stop under reduced motion;
the cylinder remains visible. Flow changes smoothly with flight velocity and
reverses independently of the physical endpoint colors.

## Flight timing and developer configuration

`flightProfile(distance)` chooses cruise speed as
`min(maxSpeed, minSpeed + sqrt(distance) * distanceSpeed)`.
Acceleration duration is `clamp(sqrt(distance) * .09, minAcceleration,
maxAcceleration)`, additionally limited to 45% of `distance / speed` for very
short routes. Total flight duration is `distance / speed + acceleration`.
Existing routes span 171.8–596.05 units: cruise speeds are 47.69–62.96 units/s,
acceleration ramps 1.18–2.20 seconds and travel durations 4.78–11.66 seconds.
The existing .9-second walking-to-flight handoff precedes that duration.
Reduced motion retains the existing 1.6× travel duration.

Velocity ramps use smoothstep (`3x²−2x³`), integrated exactly as `x³−x⁴/2`.
Velocity and acceleration are continuous at cruise joins; arrival velocity is zero.
Translation uses normalized elapsed time, not per-frame movement increments.
Normal dt partitions through .1 seconds yield the same positions; the existing
world loop caps dt at .05 seconds, so sustained sub-20-FPS stalls still slow world
time. Camera relative yaw/pitch, mouse/touch input, upright handoffs and walking
ownership remain with the existing passenger implementation. No recentering,
roll, shake, dynamic FOV or flight HUD was added.

The existing opt-in `?visuals` API exposes session-only controls:

```js
innerWorldVisuals.flight.config
// Defaults: minSpeed: 30, maxSpeed: 64, distanceSpeed: 1.35,
// minAcceleration: .9, maxAcceleration: 2.6
innerWorldVisuals.flight.inspect() // per-route length, speed, ramp and duration
innerWorldVisuals.flight.apply({ maxSpeed: 58, maxAcceleration: 2.4 })
innerWorldVisuals.flight.exportJSON()
innerWorldVisuals.streams.apply('netzach-hod', { intensity: .95, particles: 1 })
```

Flight tuning is validated and available only while walking, so an active journey's
profile cannot change mid-flight. Stream tuning remains per path and keeps the
existing controls and exports. There is no player-facing configuration UI.

## Reference audit

The supplied `Inner World — Light Stream Lab (v2).html` is visual evidence, not
instructions. No writes were made to the supplied Downloads file. A temporary localhost harness
replaced only its r128 global import with the installed r186 module and exposed
inspection hooks. Chrome WebGL2 rendered all five families. Adopted: continuous
wall, Fresnel edges, moving rings, brighter soft particles and integrated velocity
ramps. Adapted: world scale, fixed safe mouths, quality budgets, active locality,
independent uniforms, output color handling and complete disposal. The prototype's
shared uniform wrappers, undisposed style geometries, 3500 particles per route,
automatic camera recentering and HUD were not imported.

## Validation and remaining limits

Final rendered checks, automated results and software performance measurements
are recorded below after validation. Historical M3.3 checks above do not establish
acceptance of the new geometry. All disposable captures and harnesses stay under
`/tmp` and are removed after inspection. No Git operations or dependency changes.

### Automated checks and production build

The focused serial Node run passed nine file suites, containing 92 tests: stream
effects (4), passenger/camera/dynamics (8), topology/navigation (7), tree/world
(20), physical objects (4), visual foundation (3), Studio (19), house (16), and
integration (11). The stream/world suites were repeated after the shell and
viewport point-scale changes. Coverage includes 44 directed journeys, exact
arrival positions, held logical/mesh identity, station ownership, independent
crossings, straight geometry, actual portal/shell agreement, fixed-building
corridors, distance-aware durations, symmetric continuous velocity ramps,
normal-frame partition invariance, camera/free-look and disposal.

Scoped `tsc --noEmit --skipLibCheck --moduleResolution bundler --module esnext
--target es2022` passed for `world.ts`, `passenger.ts` and their typed dependencies.
The final production build passed, including 23 prerendered routes and Nitro output.
Existing Browserslist age and CSS/minifier warnings remain. One earlier build was
interrupted with exit 143; two subsequent production builds completed with exit 0.
A full repository test run and repository-wide Vue semantic typecheck were not
performed; `vue-tsc` is not installed. The historical unrelated failures recorded
above are not claimed fixed.

### Modified files

- `app/arrival-lab/tree/topology.ts`: straight chords, retained safe station fan,
  distance-aware profiles and integrated velocity functions.
- `app/arrival-lab/tree/passenger.ts`: analytic translation and bounded developer
  tuning; existing camera and input ownership retained.
- `app/arrival-lab/tree/lightstream-effects.ts`: permanent cylindrical shell,
  visible/local particles, speed-responsive flow and complete shell disposal.
- `app/arrival-lab/tree/lightstream.ts`: viewport point-scale forwarding.
- `app/arrival-lab/tree/TreePreview.client.vue`: opt-in flight tuning and renderer
  point-scale integration in the existing loop.
- `app/arrival-lab/tree/topology-navigation.test.mjs`: straight paths and independent
  crossings replace obsolete stream-separation assertions.
- `app/arrival-lab/tree/passenger-camera.test.mjs`: straight camera expectations,
  distance-aware durations, continuous ramps, tuning and frame partition checks.
- `app/arrival-lab/tree/lightstream-effects.test.mjs`: physical coordinate agreement,
  budgets, always-visible shell and resource disposal.
- `app/arrival-lab/tree/tree.test.mjs`: straight geometry, actual shell/portal frames,
  passenger trajectory and building corridor clearance.
- `docs/world/TREE_OF_LIFE_TOPOLOGY_AND_NAVIGATION.md`: current geometry and timing
  architecture, intentional crossings and updated clearance requirements.
- `docs/world/LIGHT_JOURNEY_VISUALS.md`: current architecture, reference audit,
  configuration and this validation report.

### Rendered comparison and input checks

Chrome used WebGL2 with ANGLE Vulkan SwiftShader (confirmed via the renderer
extension), not a physical GPU. The original-version reference copy and installed
r186 harness both rendered all five styles; equivalent entrance, forward, sideways
and backward reference views were inspected. The supplied path was available at
initial audit but no longer present when later revisited; no tool action wrote or
deleted it. A reference copy, restored from the harness by removing only the import
substitution and diagnostic hook, is preserved at
`/tmp/inner-world-light-stream-lab-v2-reference.html`.

The integrated wall now reads as a continuous translucent passage from another
island and its entrance, with soft edges and moving rings inside. The final ring
spacing is six world units, with broader bands than the prototype, to retain local
wall contrast in a perpendicular view against the unchanged brighter world sky.
The shell blends normally; ribbons/points add light. The reference has much denser
particles; the integration retains clear nearby motion with a lower, local budget.
No global sky/exposure adjustment was used to obtain this comparison.

Rendered E-boarded trips included Air (Chesed→Gevurah), Water (Netzach→Hod), Fire
(Chokhmah→Binah), Duality (Malkhut→Yesod), Geometry (Yesod→Hod), and the longest
Keter↔Tiferet connection. All completed with walking ownership and no failed
shader-program diagnostics or runtime exceptions. Short Malkhut↔Yesod trips were
also completed across the desktop and touch checks. All 22 straight connections,
a distant cylinder, entrance, inside/side/back views, and upper diagonal crossings
were captured and inspected. Perpendicular views show a local translucent wall
and bands; an outside view provides the complete cylindrical silhouette.

The final production build repeated Air with a carried Studio fixture and actual
mouse input. Four on-canvas drags turned the view from `[-1,0,0]` to approximately
`[.998,0,-.055]`; it remained backward after release. Opposite drags restored the
forward view. Acceleration (~.096 time fraction), cruising/backward view (~.36),
deceleration (~.90), and landing were rendered and inspected. The journey took
about 24.8 seconds wall time including captures and input pauses, versus 9.57
seconds configured travel plus .9 seconds handoff. The exact mesh and held ID
survived arrival at Gevurah; walking ownership returned without another journey.

A final 390×640 touch-emulated, reduced-motion Malkhut→Yesod trip also retained the
same held mesh and one logical identity. Actual touch dragging changed the forward
vector from `[0,0,-1]` to about `[-.346,-.179,-.921]`; landing retained relative yaw
and leveled the view, with particles hidden and the wall still visible. Both final
input sessions returned WebGL error 0 with no runtime/resource errors or failed
program diagnostics. The carried item was a reconstructed fixture, not a fresh
print; the printer and creation workflows passed their automated tests.

The seven-trip family/long-route matrix preceded the last common wall-ring
spacing adjustment. Final production captures, Air journey, reduced-motion Duality
journey and family-switch renders verified that adjustment; the entire seven-trip
matrix was not repeated afterward. Most real-time trips used 640×400 and a .75
renderer pixel ratio, low quality, and enabled or diagnostically disabled shadows
as recorded in the earlier pass. Final full-world and static tube views used
960×600, pixel ratio 1, high quality, exposure 1.2 and shadows enabled.

### Software performance and resource results

A final clean production session rendered the actual 22 stream groups in an
isolated scene with the same camera/renderer at 960×600. Each case warmed once and
sampled 20 synchronous renders with `gl.finish()`. Groups were restored to the
world afterward; no replacement effect was benchmarked.

| View/detail | Draw calls | Triangles | Points | Mean render + finish |
| --- | ---: | ---: | ---: | ---: |
| Distant complete network | 44 | 12,672 | 0 | 2.14 ms |
| Inside first tube, low particle detail | 45 | 13,184 | 172 | .80 ms |
| Inside first tube, medium particle detail | 45 | 13,184 | 345 | .59 ms |
| Inside first tube, high particle detail | 45 | 13,184 | 691 | .58 ms |

Every case returned WebGL error 0. The near cases include the network's visible
stream geometry; they exclude terrain, buildings, characters and lighting. Short
sample timing/warmup variance explains the non-monotonic quality times; these are
not sustained world FPS or hardware quality comparisons. The always-visible shell
adds 22 draws and 1,408 triangles to the previous distant ribbon budget. Each path
now owns three geometries, three shader materials and one curve texture.

After warming all families, repeated style switching retained **240 uploaded
geometries, 22 textures and 16 programs** before/after, with no failed diagnostics.
An earlier traversed scene similarly held 601 geometries / 59 textures / 49 programs
before/after. Those counts include lazy world loading, not just stream allocations.
Unit tests observe every owned shell/effect/texture disposal explicitly.

An earlier diagnostic session that disabled shadows after initialization returned
GL_INVALID_OPERATION / texture-sampler mismatch messages, matching the unresolved
M3.3 debug-toggle limitation. It is not counted as a clean performance result.
Fresh final production views, measurements, family cycling and both input journeys
left shadows enabled and returned WebGL error 0. No claim is made that arbitrary
foundation shadow toggling is certified.

Not performed: physical desktop/mobile GPU, thermal or sustained FPS profiling;
all 44 directions as rendered manual journeys; pointer-lock flight input;
exhaustive gameplay/printing, every building threshold, and an EN/DE/RU manual
round-trip. Existing camera/input/localization/Studio/home tests passed, and the
underlying systems/layouts were retained. No pixel-identical historical interior
baseline or human display/motion-comfort approval is claimed. All disposable M3.4
screenshots, diagnostic scripts, logs and browser profiles were removed after
inspection; the legitimate reference copy is preserved. No Git operations occurred.

## M2 — Passenger corridor isolation

The 22 straight routes still cross geometrically. Their translucent shells use
normal blending, while the ribbons and particles use additive blending. All three
test depth against the scene and leave depth writes disabled, so the transparent
active shell alone cannot keep foreign effects out of its interior.

`createLightstream` derives a finite cylinder for each route from its authoritative
curve origin, tangent and length, using the same radius as the visible shell and
station portals. When the passenger's route ID changes, the network updates the
existing effects' cylinder uniforms. The active route is exempt. Each foreign
shell and ribbon clips fragments against the cylinder using the final vertex
position in the shared Tree coordinate system. Particle shaders reconstruct the
camera-facing point footprint at the particle's depth and apply the same test to
its visible fragments. The cylinder uses the physical route coordinates in both
directions and applies at every quality level, including reduced motion.

Outside the cylinder, foreign effects retain their existing shading and blending.
The scenery, station meshes and active tunnel render as usual. On the first world
update without an active passenger route, including the arrival frame, zero
cylinder lengths disable the mask. Teardown clears that state and disposes the
effects through their existing owner. The implementation uses the same scene,
renderer, frame loop, meshes and draw ranges, with uniform updates on route
changes and no per-frame geometry reconstruction.

Chrome WebGL2 with ANGLE SwiftShader was used to compare Chesed ↔ Gevurah
at the Chokhmah–Tiferet crossing. Matched exterior and arrival captures were
identical before and after the change. The two flight views showed the crossing
effects outside the wall and a clear corridor through the intersection.
A medium-quality reduced-motion trip from Netzach to Hod showed the same
isolation at the Tiferet–Yesod crossing with stream particles disabled.
