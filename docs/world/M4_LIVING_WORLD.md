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

## M6 outdoor playground

The playground sits west of the front walk, beyond the entrance planters.
Its roughly 11 × 9 metre wood-chip bed occupies house-local X −14 to −3 and
Z 22 to 32. The bed follows the flat Tiferet cap at Y −0.10, outside the cellar
opening, central approach, promenade paving and station paths. The original
east terrace, pergola and front approach retain their placements.

`harmony/home.ts` builds the static playground as a named group under the
permanent house exterior. The low timber tower has a fixed ladder and teal
slide, with an adjacent sandbox and a bench facing the play area. The builder
uses the shared house box, rounded box and cylinder geometry, the house's oak,
end grain, sage and clay finishes, and three untextured standard materials.
Use the house collider for substantial pieces and register transforms after
rotation. Clear aisles around and between the fixtures retain normal walking
support from the existing house plan, including the transition back to the
island's walking controller. The sloped slide and ladder use conservative
house-local bounds. The fixtures are scenery with solid clearance, without
dedicated traversal or interaction behavior.

The playground receives the existing exterior light. M8 removes dynamic shadows
from both worlds while retaining authored materials and illumination. The house
owns its resources and detaches the entire exterior before world disposal;
the usual house geometry and material sets dispose shared and dedicated assets
once. The playground has no texture, light, animation or update owner of its own.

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
