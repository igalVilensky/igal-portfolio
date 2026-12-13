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
