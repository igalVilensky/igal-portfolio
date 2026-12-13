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
Dune, domestic item or basketball prevents entry. NPC, Studio and basketball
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
| Adriel | Teal Roman blinds with gold diamond/confetti patterns |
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
There is no interactive opening/closing mechanism.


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

