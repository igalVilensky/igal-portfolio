# M4 and M4.1 — Living World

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
