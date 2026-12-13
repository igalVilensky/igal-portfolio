# M4 and M4.1 — Living World

## Maintenance contract

Keep elevations and stair support in `app/arrival-lab/tree/harmony/plan.ts`.
Match terrain and slab openings to the stairs. Validate inhabitant navigation
edges in both directions through the same collision owner as the player.
See [world lifecycle](WORLD_LIFECYCLE_AND_PERFORMANCE.md) for route teardown.
## World portals

Keter’s existing crown ring and the Far Horizons pavilion share a small portal
effect. Approach the illuminated ring and press E or choose its contextual
button. The route transition fades out, then mounts the destination’s existing
world with its own renderer and a spawn facing away from the threshold. On
Far Horizons the arrival faces the capsule pavilion. The original Horizon
Express connects that pavilion to the main island in both directions.

The routes retain their existing storage keys and reconstruction logic. Portal
travel requires putting held items down first. No cross-world item conversion
or duplication occurs. State that was only held in scene memory still has the
destination route’s normal remount behavior.

## House support and circulation

The original house modeled ground and upper support separately with one
hardcoded staircase. The island terrain cap had no basement opening, the attic
had no usable roof volume, and the graph sampled only two elevations.

The house plan now defines four elevations, support regions and three stair
flights. The ground slab and terrain cap share the cellar opening. Stair treads
and rails use the flight dimensions. The attic floor closes the pavilion
footprint around a stair notch, and the existing roof remains around the
pavilion. The visitor collision owner samples these surfaces and stair heights.
The NPC graph samples each level, adds tread and landing nodes, then sweeps
each proposed edge in both directions through the visitor’s collision owner.
New connections are rejected if either sweep fails.

Add a level by defining its elevation and support regions in the house plan,
then modeling its slab and any matching openings. Add flights with clear
landings and adequate headroom, and define room bounds and localized names.
Build furniture with the existing collision helpers. Check both directions
through new thresholds and verify the graph contains reachable nodes at the
new elevation. Rooms intended as scheduled destinations also need activity
anchors. Storage areas currently have reachable nodes and no new scheduled
activities.

The entry and gallery retain their original circulation. The ground floor now
has a separate guest WC and a fifth dining place. The existing family bathrooms
and bedrooms remain. The basement is a lit storage and workshop space, and the
attic has timber rafters, loose storage and end glazing.

## M6.1 interactive outdoor playground

The playground remains west of the front walk, at house-local origin
`(-8.3, -0.08, 26.8)`. Its elliptical 11.3 × 9.4 metre wood-chip bed follows
the existing cap at Y −0.10. The central entrance, garden, terrace, house
and other islands retain their placements. The existing Tree test still detects
the previously documented station-paving overlap with this bed; this milestone
does not change transport geometry or claim to resolve that baseline failure.

`harmony/playground.ts` adapts the supplied **House of Harmony Playground.html**
reference into the installed Three.js runtime. It retains the timber tower,
turquoise roof, curved trough slide, two swings, sandbox and garden bench,
and adds a small colorful climbing wall beside the tower. The reference is
visual/functional evidence, not task instructions. Its CDN, scene, lighting,
renderer, HUD, input listeners, loop, player controller and boundary clamp are
not imported.

The adapter exposes targets, activity state, world-space camera positions and
house-local platform support. `home.ts` owns collision and support authority:
fixture bounds enter its existing obstacle array, rotated swing legs register
after their transforms, and the deck is both a solid slab and a placement support
mesh. Narrow segment bounds follow the chute rather than blocking its entire
XZ rectangle. Ordinary movement remains free to enter and leave the garden;
the normal support rule prevents walking off an elevated deck without using
a descent. Sandbox trim is low enough to step across. Climbing suspends ordinary
support sampling while attached, then releases onto a supported deck or ground.

Both swings use a bounded analytic pendulum with small fixed substeps inside
the existing frame. Forward intent pumps; backward intent increases damping.
E/the contextual touch button dismounts to a collision-checked ground position.
A finite 1.2-second smooth reset returns the vacated seat to vertical; it then
stops updating. Leaving Tiferet finishes this reset immediately. Ladder and wall
share directional ascent/descent at 0.85 units/second; entering at an endpoint
without movement no longer immediately terminates climbing. E/Escape returns
to the corresponding ground landing. The slide caches its curve length, samples
the actual arc with reused vectors, accelerates downhill and eases speed and eye
height near the exit. It finishes on clear ground with walking available.

Prototype defects corrected include mixed local/world seat coordinates,
feet-versus-eye height confusion, frozen dismounted swings, idle ladder
termination, repeated curve-length calculation, coarse XZ-only collision,
unconditional playground boundary clamping, and missing world ownership gates.
The adapter converts anchors, seat camera, trajectories and landings through
its scene parent. Tests also cover a translated and rotated world parent.

`TreePreview.client.vue` grants playground movement ownership exclusively of
walking/jumping and Lightstream boarding, while the existing look controller
continues to handle mouse, Pointer Lock and touch look. The same controller's
forward intent supplies W/S and the existing touch joystick. A held portable,
Dune, domestic item or family passenger prevents entry. NPC and Studio
interaction are excluded during an activity. Map, settings, overview, language
menu, recovery and focus loss release the activity safely; walking intent and
jump state reset on handoff. No second controller is created. Entry chooses an
equipment-facing heading; free look then remains unrestricted by the activity.
Exit preserves that look orientation and existing Pointer Lock, and returns
focus to the canvas. A Pointer Lock recovery click is consumed before dispatch.
Canvas clicks never start or end equipment activities: only explicit E/Enter
or the contextual button can do so. Keyboard repeat and a short cooldown prevent
held/double interaction from restarting an activity.

Localized prompts and contextual control help use `playgroundCopy` in English,
German and Russian, following the existing typed world-copy system. There is
no imported prototype HUD or new persistence/progression model.

The adapter owns shared unit geometry, eight-sided cylinders, slide buffers,
materials, the deterministic 64px sRGB bark color map and decorative instances.
Static repeated parts are instanced by geometry/material; holds share geometry.
Only active or briefly settling equipment simulates. Idle updates return
immediately; other islands perform no meaningful playground simulation. There
are no added lights, shadows, renderers, loops, shader effects, physics libraries
or per-frame geometry rebuilds. House teardown calls the adapter's idempotent
disposal before removing the house: instances and owned assets release once,
and house arrays clear their collision references. World teardown retains its
existing renderer disposal and context release.

### M6.1 verification

Validation artifacts and screenshots are kept in `/tmp/m61-*`. The final task
report records actual browser coverage, measurements and remaining limits.
Matched development-browser samples at 800 × 500 CSS pixels, DPR 1, high preset,
used Chrome WebGL2 on Intel UHD Graphics 620, ANGLE/Vulkan and Mesa. A temporary,
automatically restored geometry-only baseline used the original static
playground in the same current world runtime. These are local measurements,
not production-device guarantees. Full-scene costs dominate the small equipment
addition; no performance improvement is claimed.

| Sample | Frames | Median frame interval | Render submission | GPU sample | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original static geometry | 377 | 31.6 ms | 11.6 ms | 12.99 ms | 2,263 | 326,905 |
| Interactive geometry | 364 | 33.1 ms | 12.6 ms | 13.56 ms | 2,275 | 324,809 |
| Active swing, separate seat viewpoint | 305 | 32.2 ms | 11.9 ms | 13.15 ms | 2,295 | 328,557 |

The active sample is ten seconds of forward pumping from the seat; its viewpoint
differs from the matched idle comparison. A final repeated idle sample recorded
363 frames, 33.0 ms median interval, 12.4 ms submission and 13.54 ms GPU time
with the same draw/triangle counts. GPU queries cover renderer submission; frame intervals include the rest of the
world and browser scheduling. Warm-up preceded each 12-second sample. Prototype
CDN/demo performance is not part of this comparison. Historical M6 screenshots
and static-fixture statements elsewhere are superseded by this section.

### M6.1 rendered acceptance and limits

The stable hardware-browser pass exercised both swings, pumping/braking,
collision-safe dismounts and exact seat reset; ladder ascent/descent and waiting
at entry; wall ascent/descent; supported deck placement/walking; full slide
travel; and immediate walking after sliding. Camera checks exercised drag look,
real Pointer Lock acquisition, locked look, retained lock on dismount, loss and
recovery by a consumed canvas click. A map opened during swinging released the
activity onto ground. Touch emulation exercised contextual swing entry,
joystick pump/brake, free look, exit and seat reset at 390 × 700. Desktop captures
used 800 × 500. No physical phone or tablet was tested.

Two complete Keter ↔ Arrival portal round trips retained one canvas at each
arrival and observed four outgoing WebGL context releases. Their collected
runtime exception list was empty. The first transition harness waited for an
opt-in debug API on a normal return URL without `?visuals`; that harness timed
out despite a successful return. The corrected harness checked normal portal UI
and completed all four transitions. Earlier activity sampling interrupted by
development reloads was repeated under stable source before acceptance.

The focused house suite passes 23 tests, including five playground scenarios
for both climbing routes, swings, slide, transformed parents and disposal.
Ten additional regression files pass 77 tests for input, basketball, movement
ownership, navigation, physical objects, passenger cameras, Studio and lighting.
The Tree suite passes 20 of 21 tests; its sole failure is the existing
station-paving/bed assertion. Fixture and circulation assertions now use the
integrated equipment layout. TypeScript validation of the changed TS modules
passes. Full Vue semantic checking is unavailable (`vue-tsc` is not installed).
Locale consistency passes; the public-copy audit still reports 88 existing
violations in unrelated public templates. No live AI calls were needed.

Remaining browser limits: physical-device comfort was not exercised; touch
wall descent and every touch activity permutation were not exhaustively tested. Nearby house/NPC/portable/basketball behavior
has regression-test coverage, rather than a complete new browser playthrough.
All map/settings/language/overview permutations and blocked landing alternatives
were not exhaustively browser-tested. Local development frame samples do not
establish production/mobile performance. No improvement or 60 FPS claim is made.

A continuous rendered route additionally climbed the ladder, walked from local
X −3.4 to the eastern deck edge, activated the slide from the walking prompt,
finished the entire chute and walked along the garden edge into the approach.
It collected no runtime exceptions. Diagnostic viewpoints established starting
positions; ordinary keyboard input performed the intervening movement.

Modified source/tests: `harmony/playground.ts`, `harmony/home.ts`,
`TreePreview.client.vue`, `harmony/home.test.mjs`, `tree.test.mjs` and
`topology-navigation.test.mjs`. Owning documentation: this guide and
`WORLD_LIFECYCLE_AND_PERFORMANCE.md`. No dependencies, lighting policy, other
islands or progression records were changed. No Git operations were performed.


The production build exits successfully and prerenders 23 routes. Existing
Browserslist age, CSS/minifier/chunk warnings and transient Nuxt i18n context
errors during prerendering remain visible in `/tmp/m61-build.log`.
A locally served production build additionally passed held/repeated E input,
touch ladder waiting/ascent/descent, touch wall ascent and complete touch slide
travel, all with one canvas and shadows disabled. Its collected runtime
exception list was empty. These use emulated touch, not physical hardware.
Production direct-entry German and Russian routes displayed the correct localized
swing prompt, with no collected runtime exceptions. English was verified during
the activity runs. Representative captures: `/tmp/m61-before.png`,
`/tmp/m61-after.png`, `/tmp/m61-ladder-deck.png`, `/tmp/m61-wall-deck.png`,
`/tmp/m61-slide.png`, `/tmp/m61-touch.png` and
`/tmp/m61-production-touch.png`.

## Animals

Nataniel’s terrarium uses articulated legs, neck and tail with a slow repeated
bask, rest and walk cycle. Its warm lamp is registered with the house lighting.
Mango’s existing needs controller reserves the litter box, approaches its
entrance, enters, crouches, exits and resumes ordinary behavior. The mechanism
enforces occupancy and proximity checks before starting or continuing rotation.
The cleaning delay starts after exit and resets when Mango is near. The drum
pauses in place if approached during cleaning.

## Lightstream flight

Automatic travel remains the default. During a journey, WASD steers, Shift
boosts and R restores the forward upright view. Touch arrows offer steering
while canvas drag controls free look. Reduced motion suppresses boost and
banking. The passenger retains control of the camera and hands it back at the
original endpoint after easing displacement and banking to zero. Stream
geometry and the 22-route topology remain intact. Existing held creations
continue through Lightstream travel using the same registry and mesh.

## Validation

The nine relevant Node test files pass. These include the original route,
house, gameplay and persistence tests, as well as added four-level collision
and graph checks, the litter safety cycle, and the bounded steering and boost
test. The focused TypeScript check passes for the changed world modules.
The production build succeeds and prerenders 23 routes. The separate public
locale lint reports an English Gateway mismatch between its existing JSON
copies.

Headless Chrome with software WebGL completed the Keter and Far Horizons
button round trip. It rendered the basement, attic, guest WC, terrarium and litter enclosure at
controlled camera positions, and entered a flight with keyboard input. A touch-emulated session rendered
the steering arrows and sent touch input to one arrow. This session did not measure physical device performance
or establish a full keyboard and touch playthrough of all gameplay.

## M4.1.1 corrective work

Tiferet’s promenade is a horizontal ring mesh. Its missing arc used the
landmark’s world Z angle directly, although the mesh’s rotation maps its
local Y to negative world Z. The arc was cut on the far side of the island,
leaving pale paving above the playroom floor and across the cellar opening.
The gap now faces the residence. The existing wood slab, terrain cap opening,
basketball floor and gameplay collision retain their roles.

The attic pavilion and skylight had intersecting roof holes. They now use
one connected cutout, with the skylight glass filling the portion outside
the pavilion. The attic slab and roof share the pavilion footprint, and
the slab notch follows the attic flight. The cellar and attic flights have
closed risers and inclined handrails. The house movement check uses the
solid portions of the floor slabs for head clearance, and jumps can hit
the flat roof. Visitor and inhabitant routes still use the same tread
heights, support regions and horizontal collision owner.

Both family bathroom toilets now face west from the east wall. The guest WC
toilet and vanity face north from the south wall. Fixture footprints remain
solid, with clear wall and doorway approaches. The existing fixture models
are reused.

Flight instructions and controls occupy a row directly above the existing
dock in a shared layout. The row mounts during passenger travel and is
removed on arrival. Touch arrows have 44-pixel targets and support keyboard
press and release when focused. Existing flight steering, camera ownership,
arrival logic and all three localizations are retained.

Chrome keyboard runs completed both directions on the cellar and attic
stairs at the normal 1.65 m standing eye offset. The maximum measured
vertical change in a frame was one riser on each flight, 16.8 cm for the
cellar and 17.6 cm for the attic. The playroom captures showed the wood floor
and court markings free of the promenade band. At 1100 × 680 and 390 × 844,
the flight row was eight CSS pixels above the dock, its buttons passed
viewport hit testing, and the row disappeared when both journeys reached
Yesod. The attached screenshots described in the M4.1.1 request were
unavailable in the workspace, so the comparison used before and after
renders of the application. No physical phone or hardware benchmark was
used.

## M4.2 — Dune’s terrarium

The enclosure adapter lives in `harmony/terrarium.ts`. It adapts the supplied
prototype’s textured glass habitat, lighting, plants, rock, climbable branch,
cave, water dish and cricket tin. The black frame and hinged door sit on the
existing bedroom cabinet, turned to face into the room. The original
bedroom furniture, portrait and architecture stay in the house scene.

Dune uses the prototype’s articulated model with a segmented tail, four
two-bone legs, individually modeled toes, movable jaw, eyelids and beard.
The rig samples rock and branch height for foot placement, pitches the body
along the branch and keeps tail joints within the glass. Waypoints take
Dune through the habitat’s accessible routes, including the cave entrance.
The dish excludes the walking body, with drinking and hunting approaches
stopping short of the rim. The house movement owner also checks the
enclosure’s moving front door.

An activity scheduler uses hunger, thirst, energy, comfort and temperature
to vary exploring, climbing, basking, hiding, resting, drinking and hunting.
The lizard can live indefinitely without intervention. Crickets enter in
batches of three, with a cooldown and expiry. Drinking drains the numeric
volume, and the water surface follows that value until the player refills
the dish. Animation and the animal’s state advance less frequently away
from the enclosure, and pause when Tiferet is inactive. Spike meshes are
instanced per moving body part and the enclosure reuses geometries and
material palettes. Its two local lights go through the World Visual
Foundation. The adapter owns and disposes its textures, materials, geometry
and instances.

Approach the glass front and press E or tap **Dune’s terrarium** to open
the contextual controls. Food, handling and refilling require that the
door has finished opening. The controls only show available actions. While
holding Dune, the same control offers petting and return near the enclosure.
The shared physical-object registry reserves the carry slot for the live
rig with ID `harmony.dune`. The held rig sits in a world-level group and
follows the existing camera. The bedroom boundary, atlas, flights and
world exit use the same return-first instruction. Recovery puts the same
rig back in its enclosure.

The versioned `tree.harmony.dune.v1` record uses the house’s local storage
pattern and saves settings, water and bounded needs. It contains no prey,
held state or loose world pose. Reloading always starts Dune in a known
safe enclosure pose. Future habitat changes should update navigation
waypoints and terrain samples together, and keep new interactions in the
adapter’s action checks and existing contextual UI.

### M4.2 validation and limits

The supplied prototype was rendered in Chrome using its pinned r128 runtime
from a temporary local server. The integration ran in the production world
in headless Chromium at 850 × 560 and 390 × 844 with touch emulation.
The rendered walkthroughs covered the open door, climb, drinking, refill,
feeding, hunting, lamp toggle, petting and the held and returned poses.
The browser harness advanced longer autonomous sequences through the normal
terrarium update method. Water fell from 1.00 to 0.81 before refill, and
Dune ate all three released crickets.

A seven-frame-per-condition SwiftShader sample at 780 × 437, low quality
with shadows disabled, measured 361 whole-scene draw calls and 133,231
triangles with the terrarium visible. At the same viewpoint with its render
group hidden, the scene had 200 calls and 93,195 triangles. Mean frame
intervals were 2.61 and 1.87 seconds respectively. The short software
rendering sample gives neither physical phone performance nor a production
frame-rate target. The enclosure follows authored terrain and clearance
rather than solving arbitrary rigid-body contacts. New rocks or branches
need updated routes, support sampling and a fresh visual check.

Twelve relevant Node suites, six focused terrarium tests, scoped strict
TypeScript validation and the production build passed. The build prerendered
23 routes.

The final touch layout left an 18 CSS pixel gap above the dock, and the
joystick and jump controls yielded while the action list was expanded.
Keyboard movement with Dune stopped inside the bedroom boundary. The
localized return-first notice appeared, and reloading while still holding
her restored one live rig inside the enclosure with the door and water
setting intact and the shared carry slot clear.

## Bedroom Christmas decorations

Nataniel’s room has a potted fir in the corner between the bookcase and desk
and a wreath hung from the window trim above Dune’s cabinet. The terrarium
and its door clearance remain independent of the display. Adriel’s gifts
sit on the low bench, a wooden snowman shares the play table with the blocks,
and painted stars attach to the shelf back.

The bedroom displays live in the house interior and use its geometry,
materials and teardown. Repeated static shapes are instanced by room,
geometry and material. The tree pot uses the house’s existing obstacle
registration. The other decorations sit on furniture or hang above player
clearance. Adriel’s room now uses the same fixed warm fill as the other
bedrooms. The family tree downstairs retains its existing switch.

At matched 950 × 620 Chrome viewpoints on ANGLE/SwiftShader with the low
preset and shadows off, the whole-scene sample in Adriel’s room went from
587 draw calls and 487,705 triangles to 540 calls and 155,193 triangles.
Nataniel’s sample went from 435 calls and 93,590 triangles to 446 calls and
99,542 triangles. These samples describe submitted render work at the two
camera poses. They do not measure physical device frame rates.

Chrome keyboard checks crossed both bedroom thresholds in each direction.
The Dune controls opened the enclosure and exposed care actions. The
Creation Studio design desk opened its editor. The shared block activity
and downstairs tree switch responded through the house controller. The
Keter–Far Horizons round trip recorded one active canvas after each
handoff and a WebGL context release for each outgoing world.
A 390 × 844 touch-emulated production session crossed the same thresholds
in each direction with the joystick and displayed Dune’s open-door actions.

## M5 — Window treatments

`harmony/home.ts` dresses the existing glazing in its permanent exterior root,
so fabrics remain visible through windows regardless of room proximity. The
19 existing facade/courtyard glazed wall assemblies, both attic glazed ends and
the stair skylight receive treatments; the cellar and guest WC have no windows.
Long glazed walls are divided at the existing room bounds. Blinds are subdivided
into spans of at most three metres; this does not add architectural windows.
The current plan has a shared family bedroom and Igal’s office/bedroom, rather
than a separate parents’ suite.

| Space | Treatment |
| --- | --- |
| Family living/dining and open kitchen | Warm flax side drapes; narrow panels beside the terrace opening |
| Anastasia’s reflection studio | Warm greige drapes; matching raised Roman clerestory blinds |
| Shared family bedroom | Soft muted rose-taupe drapes |
| Igal’s study/bedroom | Oak Venetian upper slats, including courtyard clerestories |
| Nataniel | Navy Roman blinds with repeating gold triangular single-eye motifs inspired by Bill Cipher |
| Adriel | Teal Roman blinds with gold car motifs (M9) |
| Amelia | Blue-gray floral side drapes, with raised hems beside furniture |
| Shared playroom | Sage Roman blinds with small playful geometric motifs |
| Both family bathrooms | Pale opaque privacy rollers on high glazing |
| Halls and bathroom approach beside courtyard | Oatmeal striped Roman blinds |
| Attic | Sand-colored compact rollers at both glazed ends |
| Stair skylight | Fixed gathered shade and tracks beneath the existing glass |

`dressWall` reads glazing dimensions from `windowWall` and intersects side spans
with `homeRooms` bounds. `dressWindow` supports width, sill/head height, floor,
orientation, color, pattern and style. Its local X follows the glass, Y is up,
and Z points into the adjoining room. `fabric` caches 128-square deterministic
weave and motif color textures, in sRGB with mipmaps. Patterns follow the UVs of
static folded fabric rather than a separate illustration plane. Panel hems,
header loops, rails, brackets and blind bottom bars are static geometry. The
Nataniel blinds sit nearer the glass, behind the existing wreath ribbon and
clear of the terrarium. No furniture, decorations, targets or collisions move.

`finishTreatments` merges temporary transformed pieces by material into 14
whole-house mesh batches (11,576 triangles). Temporary buffers are disposed
immediately; final geometry, materials and texture maps use the existing house
ownership sets and idempotent `dispose`. Shared oak and bronze remain owned by
the house. The `Harmony · window treatments` group carries a `userData.windows`
inventory of 72 treatment spans; these are not counts of newly created windows.
The builder has no simulation, update method, animation, light or shadow owner.
M9 adds event-driven open/close controls for Nataniel and Adriel; other treatments remain static.


### M5 verification

Six focused Node suites pass: home, terrarium, activities, visual foundation,
inhabitant integration and topology/navigation. The added house check covers
room coverage, bounded batches/triangles, opaque non-colliding materials and
exactly-once geometry/material/texture disposal. The wider Tree suite passes
20/21 tests; its previously documented playground paving/wood-chip-bed overlap
still fails. Strict TypeScript validation of the house and imported modules
passes. The production build passes and prerenders 23 routes. Existing CSS
minifier and stale Browserslist warnings remain.

Matched diagnostic views were captured before and after at 950 × 620, DPR 1,
low quality, Chrome 159.0.8154.58/ANGLE Vulkan **SwiftShader (Subzero)**. These are local dev
world views with the same camera positions. Each short window contains only
2–7 rendered callbacks; autonomous inhabitants and other world animation were
not synchronized. The family sample includes an after-entry submission stall;
it is not a warmed performance estimate. Some baseline/family sampling overlapped
Node checks. No claim of physical GPU or production-device performance follows.

| View | Median frame interval ms, before → after | Draws, before → after | Triangles, before → after |
| --- | ---: | ---: | ---: |
| Family | 1,150 → 2,950 | 356 → 341 | 83,370 → 142,441 |
| Nataniel | 1,083 → 1,092 | 473 → 465 | 152,685 → 158,153 |
| Adriel | 1,217 → 1,225 | 407 → 367 | 139,781 → 145,745 |
| Amelia | 1,733 → 983 | 336 → 307 | 96,737 → 103,309 |
| Attic | 1,483 → 1,458 | 887 → 862 | 143,021 → 152,465 |
| Exterior | 2,058 → 2,017 | 2,486 → 2,357 | 316,237 → 326,097 |

Asynchronous software-renderer timer medians (ms) were family 1,778 → 1,751,
Nataniel 2,216 → 1,359, Adriel 1,210 → 1,238, Amelia 1,654 → 975 and attic
1,488 → 1,256. The after exterior window has no completed timer sample. These
sparse software timer results are not hardware GPU measurements. Draw savings
reflect batching; changes to whole-scene triangle totals also include animated
inhabitants. The static treatment geometry itself totals 11,576 triangles,
compared with 1,716 triangles/143 separate meshes in the previous generic
curtains and rails. The complete visible exterior adds exactly 9,860 triangles
and reduces draws by 129 in this sample.

Disposable evidence is in `/tmp/m5-{before,final}.json`,
`/tmp/m5-{before,final}-{family,nataniel,adriel,amelia,attic,exterior}.png`,
`/tmp/m5-inventory.json`, and `/tmp/m5-*-final.log`. Interior and exterior
captures retain fixed illumination and the bedroom Christmas displays. Samples
returned WebGL error zero and renderer shadows disabled. Hardware/mobile
performance and an exhaustive furniture/interaction playthrough remain unverified.


The production browser verified Dune’s contextual menu and opened the enclosure
door through its button. The Creation Studio desk opened its actual editor.
The window group contains no lights or shadow flags, one world canvas remains,
and both bedroom Christmas groups are present. Keyboard checks crossed all four
upper-floor bedroom thresholds in both directions using normal WASD input and
the existing diagnostic camera placement; they are not a complete natural-entry
playthrough. No physical touch-device test was made.

A real client-side route exit to Arrival observed all 41 unique treatment
geometry/material/map resources emit exactly one disposal event, one outgoing
WebGL context loss, removal of the Inner World developer API and one destination
canvas. Evidence: `/tmp/m5-teardown.json`, `/tmp/m5-interactions.json` and
`/tmp/m5-thresholds-*.json`.



## M9 — House and family polish

Both children's bedrooms have a wall switch beside the door. E or the contextual
mobile button raises/lowers all blinds belonging to that room. Only those two
rooms have independently transformed fabric; the rest of the house retains its
static material batches. At construction, the panel buffers and UVs are prepared
once. Toggling changes panel scale, texture repeat and the existing fixed room
fill between 7 and 2.45. No global lighting, shadows, additional lamps, cloth
simulation or continuous curtain update is introduced. Nataniel's navy single-eye
triangle design has a restrained emissive color map; Adriel's teal fabric has
repeating cars. Curtain state is session-only and starts open.

Nataniel's three gifts occupy the south-east corner beside the doorway: to the
right when facing the east window. The terrarium, wreath, tree and design desk
remain. Adriel's bed and collision bounds rotate 180 degrees in their existing
footprint; low toy storage and wooden cars fill the east wall without closing
circulation. Dining chairs on the north side now face south toward the table.
Mango's automatic litter box moves to the west wall of the ground-floor family
bathroom at (4.7, 0, -10.4), with its entrance facing east. Its approach/entrance
are derived from its transform, preserving toilet behavior and cleaning safety;
feeding, petting and toy play keep their existing owner.

All five core humans— Igal, Anastasia, Amelia, Nataniel and Adriel—support carrying
in Inner World. E/the existing contextual button still talks. F or the separate
Pick up button reserves `harmony.family.<person>` in the shared physical-object
registry as a nonpersistent passenger. No rig is cloned. The existing camera
provides a horizontal forward/side attachment adapted to narrow screens; the existing seated pose provides
a simple bent-leg carry pose. The passenger's routines, greetings, social meetings
and locomotion pause, while other family members continue. E/Put down selects a
nearby reachable unoccupied graph node on the same level, sweeping with existing
house movement before release. If none is clear, the passenger remains held and
a localized message asks the player to move. Release clears the carry reservation,
resets seating and restarts the existing routine from that node. Recovery and
teardown restore a safe pose. Passengers cannot board Lightstreams or fast travel;
playground, Dune, domestic food and printed-creation pickup share hand exclusion.
Carrying is session-only; reload restores ordinary family home positions. Legacy
Arrival Lab does not enable carrying. This is a stylized attachment, with no IK,
ragdoll, character physics or retargeting framework.

Basketball's dedicated modules, ball/court geometry, state, simulation, input
listeners, prompts and UI are removed. Building blocks and the remaining family
and playground activities remain. Earlier basketball references in historical
validation sections describe those earlier builds, not current functionality.

The larger shared rig reverses its thigh stance sweep so feet move backward
relative to a forward-moving body. Greeting bends the forearm in the arm's plane
and uses a modest wrist wave; it no longer combines the large overhead rotation
with forearm axial twisting. All three larger characters use this correction.
The sandbox fill and timber lip now sit above the station paving skin. Other
playground equipment and its finite settling jobs remain unchanged. The wider
station-paving/wood-chip-bed overlap remains outside this small sandbox fix.

English, German and Russian curtain prompts live in `homeCopy`; carry prompts
live in `familyCarryCopy` beside the existing domestic copy. No new runtime or
render loop, renderer, dependency, shadow map or per-frame geometry is added.


### M9 verification and performance

The final focused run passes the house, family, real-rig and topology interaction
suites. Separate family-life, Mango/domestic, terrarium, visual-foundation,
integration, physical-object, passenger-camera, keyboard and touch suites pass:
13 relevant files in total. The wider Tree suite passes 20/21; its existing
station-paving/wood-chip-bed overlap assertion still fails. It is not suppressed.
Scoped strict TypeScript for the changed runtime modules passes. Locale
consistency passes; the public localization audit still reports 88 violations
in existing templates, with none reported for the changed Inner World component.

Chrome keyboard checks close/open both bedrooms' curtains and cross both bedroom
thresholds in both directions at 1.65 m standing eye height. Touch emulation at
390 × 844 closes/opens Nataniel's curtains and closes Adriel's. Rendered captures
show the navy emissive motifs, car fabric, gifts in the south-east corner,
reversed bed, low toy storage, corrected dining chairs, bathroom litter box and
exposed sandbox sand. The browser opens Nataniel's existing dialogue, picks him
up with F, walks while holding the same UUID, and puts him down with E. Browser
API checks pick up and release all five core family members. Touch-emulated
Pick up/Put down buttons also reserve and clear the shared slot; the carry
button sits above the joystick and jump controls. The Mango food-to-
bowl sequence and playground ladder entry/exit also pass through their actual
adapters. Browser checks observe one canvas, shadows disabled, WebGL error zero,
and no captured runtime exceptions. Igal's forearm greeting is visually checked;
all three larger rigs' stance direction, connected arm motion, head clearance,
return to idle and seating are covered by the real-asset Node test.

Matched local development views use 800 × 500 CSS pixels, DPR 1, low quality,
and ANGLE/Vulkan SwiftShader Device (Subzero). Each timing window has eight
callbacks; the first partial interval is discarded. The final window runs
without test/build jobs, but inhabitants and shader warmup are not synchronized.
These are sparse software-renderer observations, not physical GPU frame rates
or proof of a performance target. No shadow maps are enabled in either sample.

| View | Median callback interval ms, before → after | Draws, before → after | Triangles, before → after |
| --- | ---: | ---: | ---: |
| House exterior | 2416.6 → 2199.9 | 2064 → 2050 | 313,289 → 308,177 |
| Nataniel | 950.0 → 883.4 | 443 → 451 | 160,589 → 161,025 |
| Adriel | 1450.0 → 1366.6 | 478 → 482 | 163,617 → 161,669 |
| Kitchen / dining | 1200.0 → 1183.3 | 403 → 401 | 150,417 → 148,041 |
| Playground | 1433.2 → 1466.5 | 1476 → 1449 | 172,677 → 167,689 |

No material frame regression appears in this short matched software sample;
playground timing varies slightly upward while its submitted work falls.
The two bedrooms add a small number of independently movable panel submissions.
Physical desktop/mobile GPU, thermal behavior, long play sessions, exhaustive
playground permutations and an uninterrupted natural-entry family playthrough
remain unverified. Carry poses are stylized attachments without collision-aware
limbs; put-down remains constrained to the audited house navigation graph.
Curtain and carried-person state are intentionally not persisted.

Disposable browser harnesses, screenshots, samples and logs are under `/tmp/m9-*`.
No Git operation, dependency installation, backend change or deployment is part
of M9.

The final production build passes and prerenders 23 routes. Existing Browserslist
age and CSS minifier warnings remain. One earlier attempt was interrupted during
Nitro compilation while development/browser work was running; the final build
completed with that work stopped. The final strict runtime TypeScript check and
the carrying/real-rig rerun also pass.

### M9 modified files

- `app/arrival-lab/family.ts` — passenger reservation, pose following, routine
  suspension, collision-checked graph release and recovery.
- `app/arrival-lab/character-assets.ts`, `child-character.ts` — gait/wave corrections
  and immediate carry/release pose handling.
- `app/arrival-lab/tree/TreePreview.client.vue` — E/F and touch dispatch, shared
  hands, travel guards, carry UI and basketball removal.
- `app/arrival-lab/tree/harmony/home.ts` — curtains, room decorations, furniture
  transforms, switches and removal of the basketball owner.
- `app/arrival-lab/tree/harmony/plan.ts`, `companion-copy.ts` — localized prompts.
- `app/arrival-lab/tree/harmony/domestic.ts` — bathroom litter-box transform and bounds.
- `app/arrival-lab/tree/harmony/playground.ts` — sand surface and trim clearance.
- `app/arrival-lab/family.test.mjs`, `character-assets.test.mjs`,
  `tree/harmony/home.test.mjs`, `tree/topology-navigation.test.mjs`,
  `tree/tree.test.mjs` — relevant regression checks and obsolete fixture removal.
- Removed `app/arrival-lab/tree/harmony/activities.ts`, `activities.test.mjs`,
  `activity-copy.ts` — exclusively basketball gameplay, tests and copy.
- `docs/world/M4_LIVING_WORLD.md`, `WORLD_VISUAL_FOUNDATION.md`,
  `WORLD_LIFECYCLE_AND_PERFORMANCE.md`, `WORLD_PHYSICS_AND_OBJECT_CONTINUITY.md`,
  `TREE_OF_LIFE_TOPOLOGY_AND_NAVIGATION.md` — current subsystem contracts and M9 evidence.

A final smoke check against the built production server also opens/closes
Adriel's curtains, carries Nataniel in the final narrow-screen attachment and
releases him with the shared slot cleared. Its capture shows the greeting stopped
and the carried child centered in the phone viewport. It reports one canvas,
shadows disabled, no WebGL error and no captured runtime exception. Temporary
preview/browser processes were stopped after verification.

## M9.1 — House corrections and Tiferet garden

The existing bedroom switches now schedule finite critically damped blind jobs
through `home.updateMechanisms(dt, player)`, called by TreePreview's existing
frame. Reversals preserve velocity. Only moving blinds change vertex positions,
UVs and their own fixed fill intensity (7 → 2.45). Fabric keeps its physical motif
scale as the blind descends; Adriel's DataTexture motifs have upright wheels and
roofs. Nataniel retains the emissive cipher material. Idle jobs stop buffer and
light writes. No lights, shadows, global exposure changes or new loops are added.

The sandbox's full timber footprint is now at house-local `(-6.5, 23)`, between
the radial paths and north of the slide/swing runouts. Its geometry, batched trim
and collision bounds are constructed at that final pose, grounded on the existing
terrain. A world regression samples the entire footprint against all station
strips, the central paved plaza and the entrance walk. The previously documented
wood-chip-bed/path overlap remains; this change relocates the sandbox only.

The existing courtyard doorway at local Z −5 now has an oak door with the same
bronze/timber vocabulary as the house. It starts open to preserve the established
navigation graph. E or the existing contextual button works from either side.
The door opens inward to the hall; local oriented-leaf collision follows the
hinge, and the motor pauses when its next pose would overlap the visitor. The
main entrance retains its existing open leaf. Viewed from outside facing −Z,
right is +X: the mezuzah is on that jamb at X 1.56, with its bottom approximately
at two thirds of the 2.9m opening. Its top inclines toward the opening.
[Placement reference](https://www.chabad.org/library/article_cdo/aid/225405/jewish/Mezuzah-Placement.htm).

Outdoor potted blobs and repeated hedges are replaced by composed ground-planted
trees, branching trunks, varied crowns, restrained shrub/flower pockets and
irregular small stones. Geometry/material batches remain static and house-owned.
The island's outer Tiferet canopy gains varied heights and clustered crowns using
its existing three instance batches. Paths, stations, architecture, indoor plants
and playground activities retain their layouts.

One existing lower kitchen cupboard at X 10 now has a hinged oak front, shelves
and a plate/cup. `harmony/dishes.ts` is an explicit portable type adapter using
the world registry and `createObjectPlacement`; it owns its independent scene
root, ceramic meshes, preview ring and `tree.kitchen-dishes.v1` save envelope.
E/the contextual button picks up and places; R rotates, Escape restores the last
safe pose. Invalid placement leaves the dish held. There is no dish throw/drop
mechanic or extra inventory. The shared carry reservation excludes family,
Dune, food and printed-object pickup. Stored dishes require an open cupboard.
Registry IDs and last safe placement persist on pagehide, release and teardown.
The refrigerator and Mango's feeding owner are unchanged.

### M9.1 verification and limits

Final `npm run build` passes and produces the Nuxt/Nitro server. Targeted
TypeScript no-emit checking passes for home, dishes, placement and architecture.
Locale consistency passes. The public-template localization audit still fails on
existing literal text in unchanged Arrival/design-lab components; no new literal
Vue template text was introduced by this milestone. Existing Browserslist age and
CSS minifier warnings remain.

Twelve focused Node files pass all **100 tests**: home (27), dishes (2), terrarium
(6), physical objects (5), integration (12), Studio (19), visual foundation (3),
topology/navigation (7), companion (9), keyboard (5), touch (2), and performance
(3). A final `node --test` run also passes the dishes, registry/placement and
topology/navigation file suites. The broader Tree file passes 21/22 tests; its
existing `station paving does not cross the bed` assertion remains red. The new
sandbox footprint regression passes. No test was suppressed. An initial aggregate
home invocation emitted only a file-level failure; the complete direct final
home run passes all 27 cases.

Production Chrome uses ANGLE/Vulkan SwiftShader (Subzero software renderer),
950 × 620 CSS pixels, DPR 1 and low quality for the matched captures. Diagnostic
viewpoints seed the camera; this is not an uninterrupted natural-entry playthrough.
Real E input closes the Adriel blind, operates the courtyard door from both sides,
opens the cupboard, picks up the plate and places it on the dining table. Browser
inspection verifies blocked passage with the rear door closed and no captured
runtime exceptions. Curtain intermediate values and fills are sampled by advancing
the actual finite update method; rendered closed views show upright cars and the
preserved glowing cipher pattern. The other room's fill stays at 7 while Adriel's
fill gradually reaches 2.45. Unit tests cover reversal and idle buffer versions.

Chrome touch emulation at 390 × 844 also opens the cupboard, picks up the cup
and places it on the dining table through the contextual button using actual
CDP touch start/end events. The cup retains its registry ID and has no captured
runtime exceptions. A first touch harness attempt acted before UI readiness and
was retried with explicit waits for the expected action label. This is browser
emulation, not physical-device movement/look or performance verification.

The first table-edge target is rejected and leaves the plate held. Placement from
the unobstructed table end succeeds at house-local approximately (15.1, .84, 10.7).
Reload restores that same logical plate and pose, exactly two kitchen registry
records, one world canvas and disabled shadows. Cupboard closing is also checked
in the browser. Shared carrying exclusion, malformed saves, support footprints,
rotated door-bound refresh and disposal have Node coverage. The refrigerator and
Mango retain their existing owners and regression coverage.

Screenshots under `/tmp`: `m91-sandbox.png`, `m91-landscape.png`,
`m91-adriel-closed.png`, `m91-nataniel-closed.png`, `m91-mezuzah.png`,
`m91-rear-closed.png`, `m91-cupboard.png`, `m91-dish-table.png`, and
`m91-touch-dish.png`.
Raw browser state and workload samples use the same `m91-` prefix.

Representative submitted rendering work, same camera poses and low preset:

| View | Draw calls, before → final | Triangles, before → final |
| --- | ---: | ---: |
| Adriel | 378 → 376 | 144,249 → 160,033 |
| House exterior | 2,347 → 2,324 | 320,449 → 331,441 |

The exterior adds about 3.4% triangles while draw calls decrease about 1%; the
bedroom view includes more static outdoor geometry (about 10.9% more triangles).
The garden uses one shared 8 × 5 sphere geometry and instanced material batches.
No light or shadow pass is added. These are sparse software-renderer workload
snapshots (two baseline Adriel frames, one baseline exterior frame and one final
frame per view), not statistically meaningful FPS or GPU-time measurements.
The baseline uses local development and the final captures local production;
CPU timing, cold shader compilation and GPU stalls are not a paired benchmark.
Physical GPU/mobile performance, thermal behavior, long sessions, exhaustive
playground play and complete portal journeys remain unverified in M9.1.

### M9.1 modified files

- `app/arrival-lab/tree/harmony/home.ts` — finite blind/door mechanisms,
  cupboard shell, mezuzah and static garden.
- `app/arrival-lab/tree/harmony/playground.ts` — sandbox pose with matching trim
  and collision construction.
- `app/arrival-lab/tree/harmony/dishes.ts` — plate/cup registry adapter,
  placement, persistence, recovery and owned resources.
- `app/arrival-lab/tree/harmony/companion-copy.ts` — EN/DE/RU door/cupboard prompts.
- `app/arrival-lab/tree/TreePreview.client.vue` — shared frame, input, carry,
  pagehide and teardown integration.
- `app/arrival-lab/tree/architecture.ts` — static varied Tiferet outer canopies.
- `app/arrival-lab/tree/object-placement.ts` — registered moving-leaf bound refresh.
- `app/arrival-lab/tree/harmony/home.test.mjs`, `harmony/dishes.test.mjs`,
  `physical-objects.test.mjs`, `topology-navigation.test.mjs`, `tree.test.mjs` —
  behavior, persistence, input-dispatch and placement regressions.
- `docs/world/M4_LIVING_WORLD.md`, `WORLD_VISUAL_FOUNDATION.md`,
  `WORLD_PHYSICS_AND_OBJECT_CONTINUITY.md` — current ownership and evidence.

No Git operations, dependencies, configuration changes, backend changes or
unrelated gameplay features are part of M9.1.


## M9.2 refrigerator integration

See [M9.2 refrigerator](M9_2_REFRIGERATOR.md) for the current model, shared
registry/support adapter, finite door collision, portable food continuity,
Mango feeding bridge, emissive illumination and verification. This supersedes
the earlier statement that the refrigerator is unchanged.
