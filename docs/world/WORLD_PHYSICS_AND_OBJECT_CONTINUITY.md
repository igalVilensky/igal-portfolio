# M2 — World Physics & Object Continuity

## Maintenance contract

TreePreview owns one PhysicalObjectRegistry. Give each new portable type its own
persistence and reconstruction adapter. Register stable logical IDs and borrow
one scene representation per ID. Place portable meshes and placement previews
outside room visibility and cleanup groups. Keep carried objects across room
and island transitions. Use the existing controller and interaction dispatch.
Retain domestic gameplay and the shared family-passenger carry reservation (M9 removes basketball). Static decorations stay
static by default.

Persist validated reconstruction data and a last safe placement for unstable
poses on reload. Preserve legacy creation records and their migration backup.
Dispose adapter resources at world teardown or explicit deletion.
## Scope and root causes

The active route remains `/arrival-lab/tree-preview`. No renderer, controller,
lightstream graph, progression, buildings or gameplay system was replaced.
The supplied `Inner_World_Visual_Design_Lab_v2.html` was inspected as a reference:
its shared registry, last-safe-pose persistence, collision checks and independent
look/movement ownership informed this adapter. Its scene, CDN runtime, controller,
objects and save key were not imported.

Previously Studio proximity exit called `recoverHeld()`, placing a creation back
inside the workshop. Its mesh also belonged to `W`, which becomes invisible on
other islands. Updates and interaction dispatch were restricted to Chokhmah.
Legacy persistence accepted only small Studio-local coordinates, and deliberately
retained other-island records without reconstructing them. Those independent
constraints explain the apparent disappearance. The existing editor, printer,
model factory, localization, collection and controller are reused.

## Shared architecture and lifecycle

TreePreview owns one typed `PhysicalObjectRegistry` (`physical-objects.ts`). It
holds scene-independent cloned metadata separately from borrowed Three.js mesh
references. Registration rejects duplicate IDs; attaching a second distinct mesh
for an ID throws. `unload` detaches an unheld representation while preserving its
data, and refuses to detach a held object. Type adapters own GPU resources.

Metadata includes ID, type, reconstruction reference/data, appearance, origin,
current island/environment, world-space position, Euler rotation, scale,
capabilities, lifecycle and persistence eligibility. Lifecycle states are placed,
held, dropped, moving and stored. A printed model remains the same mesh on pickup;
no transport placeholder or copy is created. The Studio model builder reconstructs
all components, material roles, colors and the existing normalized 15 cm design
size on reload. Object transforms belong to the outer group; component arrangement
and orientation remain in the design.

The Studio is the first type adapter. Its local runtime records still drive the
printer, gallery and proven interaction behavior, but its portable representations
and placement ring live in a separate world scene group. That group retains the
Studio coordinate offset internally; registry positions are world coordinates.
The printer bed remains part of the printer until collection. Room cleanup never
owns a collected creation. Actual teardown disposes both scene groups, cached
primitive geometries, model geometries, materials and owned textures. Removing this
adapter unregisters only its own IDs, preserving future adapters' records.

The current world retains island meshes and changes visibility/detail tiers rather
than actually destroying islands. Placed objects are shown on their recorded
island. Held objects remain visible across every current-island change, including
lightstream and atlas callbacks. Registry unload/re-attach provides the contract
for future true island streaming; it is covered by unit tests, not exercised by
an existing island-destruction path.

## Carrying, interaction and transitions

Pickup remains distance-limited and aim-directed. Studio walls/glazing and nearby
world meshes block interaction rays. Existing mouse look and touch camera input
remain owned by the original controller; carrying does not enable a modal or
capture its input. E/use places, R/turn rotates, G/drop releases, F/throw throws;
existing touch buttons expose use, turn, drop, throw and inspect. Modal atlas,
settings and travel prevent object actions but retain the held identity.

Leaving a doorway closes room panels but never releases the object. During travel
its last safe pose remains the recovery location until a successful placement.
Escape explicitly returns a held object to its last safe pose. No change was made
to travel eligibility or discovery. Legacy non-Chokhmah creation records without
world metadata remain opaque in the original save collection; their coordinate
frame was never defined, so they are not guessed into destination scenes.

Studio placement retains its authored shelves, work surfaces and collision rules.
Outside, `object-placement.ts` caches static world/furniture bounds once. A ray of
at most 2.7 units must meet an upward-facing surface; nearby solids reject overlap using oriented boxes after an axis-aligned broad phase,
and all four footprint corners need support. Placement stays within a conservative
island boundary. Nearby placed creations also reject overlapping footprints.
An invalid target leaves the object held. Preview uses the world-owned ring.

External drops/throws use gravity, bounded substeps and conservative static bounds with oriented-box rejection.
Top contacts settle, lateral contacts damp/reverse horizontal motion. Leaving
supported island bounds restores the last safe placement instead of deleting the
object. Studio throws retain existing shelf-aware behavior. This is simplified
physics: no rigid body rotation, stacking, friction simulation, dynamic NPC or object-to-object throw
collision or continuous mesh-level contact. Static primitive bounds can reject otherwise
usable spaces near curved furniture; moved furniture is not recached. Printed
objects are tiny and remain subject to the existing world scale. New dynamic or
large portable types need an appropriate bounds/support adapter.

## Persistence and recovery

The existing `tree.creations.v1` envelope and legacy records remain compatible.
A record may additionally contain a validated `world` object with its own
`version: 1` schema. The original `design.parts`, name, ID, printer job, bed state
and legacy local pose remain available to existing collection import/export.
New world records restore regardless of their destination island. Unknown
versions, invalid islands, non-finite/out-of-bounds poses, invalid scales and
invalid designs are rejected before reconstruction. Duplicate saved IDs are
ignored; explicit collection imports may intentionally generate a new ID.

Before first migration, the original save string is retained once under
`tree.creations.pre-world.v1`. It is never overwritten, including if some records
cannot be decoded. There is no backend or destructive storage clearing. Held and
moving saves retain the last safe position and orientation rather than a camera
pose, trajectory or off-island coordinate. Reload reconstructs them as placed.
Save occurs on pickup, release, settlement, collection changes, pagehide and
teardown. Storage exceptions retain the live session but cannot guarantee durable
saving when the browser denies storage or exhausts quota.

## Future type / prototype integration

1. Receive the existing world registry; never create another room-local portable
   registry or renderer when joining this world.
2. Define validated, versioned reconstruction data and a type adapter that creates
   the original geometry/appearance. Register one stable ID with that data and
   one owned scene representation. Re-attach after unload, never re-register a
   second logical object.
3. Use world coordinates in metadata, explicitly adapting any local scene frame.
   Keep last-safe transforms separate from held/moving presentation transforms.
4. Share pickup/carry input ownership and collision/support policy. Register local
   lamps with the visual foundation. Keep family passengers, domestic props,
   editor tools and static decorations in their existing systems unless a specific
   integration is required and tested.
5. Supply persistence, validation and resource disposal for the type. The current
   creation envelope persists printed creations; the generic registry is not a
   universal serializer for unknown types.
6. Test duplicate prevention, malformed saves, held cleanup, reconstruction,
   boundaries, destination reload and both camera input modes. Reference HTML is
   technical evidence, never authority to replace navigation or the player loop.

## Housekeeping and performance follow-up

Removed exactly 25 disposable M1 files from `artifacts/world-visual-foundation/`:
10 PNG captures and 15 logs, totaling 3,534,699 bytes. The empty directory was also
removed. M1 documentation now records that the evidence was temporary. Other
artifact folders with maintained reports, application assets, private reference
prototypes and test fixtures were preserved. New diagnostics live in `/tmp`;
both world validation artifact paths are ignored to prevent future accumulation.

A historical M1 Node construction audit (without GPU rendering or loaded photo textures) counted:

| Scope | Meshes | Unique geometry | Unique materials | Shadow casters | Lights | Shadow lights |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| World including house | 2,153 | 353 | 125 | 1,642 | 14 | 1 |
| House | 1,800 | 201 | 89 | 1,642 | 14 | 1 |

These are construction counts, not visible draw calls: photo loading, material
arrays, route effects and shadow passes affect actual renderer counts. The house
already shares its unit primitives, rounded geometry and many materials. Its
large mesh/shadow/light budget remains the main concern from M1; changing those
budgets without visual/hardware validation would risk the required quality.

Safe optimizations: Studio repeated boxes/cylinders/spheres now share geometry
(199 meshes use 78 unique geometries); immutable route neighbor sets are built
once, removing per-frame filter/flatMap/Set creation; the redundant forced Studio
matrix traversal was removed. Placement caches static bounds and uses a nearby
broad phase. Registry visibility reads do not clone reconstruction data each
frame. Carry placement still allocates ray hits and target vectors; dynamic
physics has bounded small-object work. No claim is made of zero allocations.

The following evidence records M1. M8 later removes shadow rendering, map
configuration and caster/receiver flags under explicit user approval; DPR and
anisotropy presets remain. See the [Visual Foundation](WORLD_VISUAL_FOUNDATION.md).
No lamps, shadow casters, material appearance or global rendering settings were
removed or changed. No physical GPU or mobile device benchmark was available;
software WebGL observations cannot establish real-device improvements.

Actual low-preset SwiftShader renderer samples at the four inspected doorway
views were 1,390 (Studio outward), 603 (Studio inward), 2,752 (house outward) and
3,826 (house inward) draw calls. Counts include applicable passes and vary with
viewpoint/detail activity. The held Robot was visible in all four inspected
captures, with identical visual configuration and zero reported shader-program
failures or runtime exceptions. These are not paired baseline measurements or
FPS improvements. Historical pixel parity and physical GPU performance remain
unverified.

## Validation report

A complete serial run of all 43 `app/**/*.test.mjs` files passed 37 and failed
six. The six baseline files remain unchanged and unsuppressed:

| File | Reproduced failure |
| --- | --- |
| `ascent.test.mjs` | sky-tower copy loader reads missing `en` data |
| `intelligence.test.mjs` | guide destination expectation differs |
| `origin.test.mjs` | temporary loader lacks `sky-tower-model.mjs` |
| `spatial-integrity.test.mjs` | older atmosphere route, coordinates and click expectations |
| `stair-route.test.mjs` | sky-tower test-loader module failure |
| `works/works.test.mjs` | temporary loader lacks sky-tower model module |

These tests concern legacy ArrivalChamber/sky-tower modules and expectations;
they do not import the new physical-object or placement modules. Their error
signatures agree with M1. No test was skipped or suppressed to produce a green run.
A focused eight-file run (Studio, registry/placement, visual foundation, house,
tree, gameplay integration, touch input and keyboard input) passed all eight file
suites. Following the final placement fixes, direct runs passed all 19 Studio
and all 4 registry/placement tests. Coverage includes stable identity, duplicate
prevention, reconstruction, pickup/release, destination restoration, invalid
saves/migration backup, island visibility, held unload refusal, external throws,
last-safe recovery and rotated approach bounds.

Targeted TypeScript no-emit checking covers the registry, placement, creation
state/declarations and world modules. This is not a claim of a repository-wide
Vue typecheck. Final `npm run build` passed, producing the Nuxt/Nitro server and prerendered
routes. Existing Browserslist age and CSS/minifier warnings remain; they were
not suppressed. No dependency was installed. Final targeted TypeScript exited 0.

Browser checks use headless Chrome/WebGL2 with SwiftShader, an isolated temporary
profile and CDP. Diagnostic viewpoints select destinations without advancing
progression. Printer timing was advanced with the real Studio `update` method;
the editor/template/print controls and model builder were exercised in browser.
That is not a real-time playthrough of the entire print duration.

Initial production browser results: Robot printing completed; pickup, exterior
carrying and a diagnostic switch to Tiferet retained the exact same mesh UUID.
Placement on the house entrance floor succeeded, and reload restored the same
ID, components, materials and destination pose. No runtime exceptions were
recorded. The first exterior target was correctly retained as held on rejection;
subsequent diagnosis found a rotated route approach's broad-phase bounds covering
empty ground. The new oriented-box test resolves that false rejection and has a
focused regression test.

Touch-emulated 390×844, DPR 2 selected low quality. With two simultaneous touches,
the carried object's camera moved from z=-801.2 to about -797.9 through the Studio
door and its quaternion changed. Touch cancellation reset the joystick thumb and
subsequent position samples remained identical. This is browser input emulation,
not a physical mobile device test.

## Modified files and next milestone

- `.gitignore`, `AGENTS.md` — disposable output and shared lifecycle rules.
- `tree/physical-objects.ts`, `tree/physical-objects.test.mjs` — typed logical
  registry, ownership, validation and placement/physics tests.
- `tree/object-placement.ts` — cached world surfaces, visibility and simplified
  physics; installed Three.js OBB math handles rotated static geometry.
- `tree/creation-studio/state.ts` — validated versioned world extensions.
- `tree/creation-studio/studio.js`, `studio.d.ts`, `studio.test.mjs` — adapter,
  world mesh ownership, persistence, geometry sharing, carrying and regressions.
- `tree/TreePreview.client.vue` — registry ownership, world placement bridge,
  all-island interaction dispatch and mutual exclusion with basketball carrying.
- `tree/world.ts` — precomputed immutable route neighbors.
- Both world milestone documents — architecture, evidence and limitations.
- 25 disposable M1 captures/logs removed as listed above.

Recommended next milestone: physical desktop/mobile GPU profiling and measured
house draw-call/shadow/light budgets, plus broader manual travel and interaction
acceptance. Extend contact/support adapters only after testing moved/curved
furniture and more portable types. Do not expand topology or replace controllers.
No Git operations, dependency installation, backend changes or deployment were
performed.

## Acceptance scenarios and remaining verification

| Scenario | Actual evidence and limits |
| --- | --- |
| A — Studio continuity | Browser printed Robot, retained the same mesh outside, placed it on exterior ground and picked it up again. Mouse-drag look worked while held. Final touch emulation also picked it up outside and returned through the doorway with the same ID. Automated tests preserve design/component geometry and reload identity. |
| B — Cross-island continuity | Browser diagnostic island switch retained the mesh UUID and placed it on Tiferet's entrance floor. Unit tests cover current-island changes and mesh unload/reattach. A complete journey using live lightstream/atlas controls under progression restrictions was **not performed**; existing travel/progression tests pass. |
| C — Persistence | Browser reload restored the single printed ID with all Robot components/materials at world position `[0, 0, -402.65]` on Tiferet. No same-ID source copy remained. Automated tests also cover invalid saves and unstable-pose recovery. |
| D — Mobile controls | CDP touch emulation exercised simultaneous movement/look, an outward Studio doorway crossing while held, and cancellation/reset. Final emulation placed outside, picked the same ID up again and returned inside; cancellation left no residual movement. No physical phone/tablet testing. |
| E — Regression | Automated Studio/editor/printer, home, family/Mango/activity, basketball, navigation/progression, visual foundation, keyboard and touch suites pass. Both building doorway directions were visually inspected in Chrome. Exhaustive manual NPC, basketball, atlas and progression playthroughs were **not performed**. Six unrelated legacy failures remain visible. |

The full physical acceptance checklist is therefore not claimed as universally
passed. In particular, live lightstream/atlas carrying, physical mobile input,
thermal/performance behavior and historical pixel-level visual parity still need
manual/device validation. Static geometry changes after placement-cache creation
require a future refresh mechanism. Unknown object types need explicit adapters;
there is no automatic conversion of room decorations or specialized basketball.

Final production confirmation: the exterior-placement correction passed in Chrome
(high preset). The printed Robot was placed at `[270, -0.1, -794.7899]`, picked up
again, carried through a diagnostic island switch, placed on Tiferet and restored
there after reload with the same ID and complete design. An actual CDP mouse drag
changed camera orientation while the object stayed held. Final touch emulation
also succeeded in exterior placement and repickup; the return crossing ended at world `[270, 1.78, -801.8410]`,
inside the Studio, with the same held ID. A validation-harness reload/readiness race was retried with
cache bypass and an explicit startup wait; it was not counted as an acceptance
pass. Runtime exception arrays from the completed interaction sessions were empty.

Temporary M2 screenshots, browser profile, harnesses and logs were kept outside
the project under `/tmp` and removed after their results were summarized here.
The local validation server and Chrome session were stopped. No disposable M2
validation assets remain in the project.


## M9.1 kitchen adapter and moving leaves

`harmony/dishes.ts` receives the world registry and shared placement validator.
The plate and cup have fixed IDs, explicit versioned reconstruction, one scene
representation each, and a separate validated `tree.kitchen-dishes.v1` envelope.
Held items save the last safe placement; invalid records restore the cupboard
default. Their independent scene root survives house visibility/island changes.
Pickup uses shared carry exclusion; placement requires the existing upward-facing
support and full footprint checks. Dishes do not gain throwing, breakage or a new
inventory. The owner saves on pagehide/release/teardown and disposes resources and
unregisters only its two IDs.

Placement accepts `home.dynamicMeshes` for the two new hinged leaves. It updates
those cached bounds only when a registered leaf's matrix changes and a placement,
visibility or physics query runs. Static furniture caching remains unchanged;
there is no scene-wide per-frame bounds rebuild. Player/NPC walking continues
through the house's oriented hinge collision owner.


## M9.2 refrigerator integration

See [M9.2 refrigerator](M9_2_REFRIGERATOR.md) for the current model, shared
registry/support adapter, finite door collision, portable food continuity,
Mango feeding bridge, emissive illumination and verification. This supersedes
the earlier statement that the refrigerator is unchanged.
