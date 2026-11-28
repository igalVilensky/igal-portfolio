# Tree of Life foundation — review handoff

Open `/arrival-lab/tree-preview` (also through the application's DE/RU locale prefixes). `/arrival-lab` retains the original experience. Nothing was migrated, removed, published, or committed.

Controls: WASD walks, dragging or arrow keys looks, E boards within three units of a station when grounded and walking, M opens the map. On-screen movement controls support touch. Follow pale radial paths to gold circular gateways. All eleven routes work in both directions. Drag during a ride for bounded look-around; arrival restores the forward heading. The overview button provides an elevated view of the whole tree. Return to Malkhut is an explicit recovery action, including during transit.

## Repository audit and implementation choice

- `ArrivalChamber.client.vue` owns the original WebGL renderer, `animate` loop, camera, `createLook` input and lifecycle cleanup. Its many world factories run at mount, so mounting it for the preview would defeat isolation.
- `camera.ts` separates look/input intent from camera translation; reused for walking. `traversal.ts` arbitrates camera-position ownership and permits a new traversal only from walking. The preview uses its existing `skytube` owner for Lightstream, independently of the legacy SkyTube instance.
- `skytube.ts` owns legacy service/scenic capsule geometry, route curves and passenger state. It imports legacy geography and was intentionally not initialized. The preview's smaller passenger controller follows the same single-owner principle.
- `star-geography.ts` defines the original stretched star polygon and distant horizon boundary. `spaces.ts` and `world-map.ts` register the old destinations. They remain independent of the preview topology.
- `two-secrets.ts` and `activity-environments.ts` demonstrate isolated roots with fog/background/visibility restoration within the original scene. A separate page is cleaner here because no shared legacy scene is needed.
- `world-activity.ts` defines FULL/REDUCED/DORMANT/ISOLATED and retains distant silhouettes. This preview follows that policy with static retained terrain/architecture, conditional garden detail, and route detail tiers; it does not instantiate the legacy activity manager. There are no interior simulations.
- `performance.ts` provides the reused CPU diagnostics (`?diagnostics=1`), phases and render statistics. No FPS improvement is claimed.
- `collision.ts` uses swept disk/triangle collision with spatial broad phase for the complex legacy world. The preview instead uses conservative island boundaries and static architectural AABBs, with bounded walking steps. This simpler collision scheme rejects blocked movement rather than sliding.
- Existing relevant tests include transport-clearance, world-activity, spatial-integrity, stabilization and freedom suites. The new deterministic suite is independent and does not initialize legacy scenery.
- Existing reduced-motion preferences and camera input conventions are retained. New UI includes localized EN/DE/RU names and concepts, Hebrew bidi text, keyboard controls, map focus, touch controls and explicit recovery.

## Modules

| File in `app/arrival-lab/tree` | Responsibility |
| --- | --- |
| `topology.ts` | IDs, three-column coordinates, names, descriptions, roles, reserved uses, map coordinates, spawns, station anchors, graph, route curves, ground predicate, easing |
| `world.ts` | Island terrain, landmark exteriors, future home foundation, gardens, paths, stations, tubes, filaments, route detail, static collision bounds, resource disposal |
| `passenger.ts` | Exclusive traversal state, smooth arc-length travel, tangent heading, bounded look-around, stable horizon, arrival release, cancellation |
| `firmament.ts` | Pearl/gold lower depth, calm horizon, distant moving curtains, upper celestial gradient, sparse light points, fog, cleanup |
| `copy.ts` | EN/DE/RU interaction and onboarding text |
| `TreePreview.client.vue` | One renderer and RAF loop, input, map, visits, overview, recovery, lifecycle and diagnostics |
| `tree.test.mjs` | Executable deterministic validation |

`app/pages/arrival-lab-tree-preview.vue` explicitly sets the preview URL. Its flat filename avoids Nuxt nesting the preview inside the legacy page without a page outlet.

## Geography

All ground surfaces are near y=0; walking eye/station anchors are y=1.65. Map north is negative Z. Dimensions are approximate X × Z extents before conservative walking margins.

| Island | Center (X, Y, Z) | Approx. dimensions | Exterior / future reservation |
| --- | --- | --- | --- |
| Keter | 0, 0, -1000 | 110 × 110 | Quiet luminous ring |
| Chokhmah | 270, 0, -790 | 156 × 137 | Asymmetric interlaced rings / creation |
| Binah | -270, 0, -790 | 160 × 160 | Ordered monumental colonnade / Living Archive |
| Chesed | 270, 0, -490 | 132 × 132 | Garden canopy / family |
| Gevurah | -270, 0, -490 | 128 × 128 | Angular terrain and precise pillars / choices |
| Tiferet | 0, 0, -370 | 210 × 210 | Radial garden and open circular foundation / home |
| Netzach | 270, 0, -100 | 160 × 144 | Repeated sweeping arches / movement |
| Hod | -270, 0, -100 | 130 × 130 | Quiet terraces and reflective disc / memory |
| Yesod | 0, 0, 80 | 136 × 125 | Layered connection rings / communication |
| Malkhut | 0, 0, 340 | 116 × 116 | Stable polygon and arrival gateway |

## Network and passenger experience

Eleven links: Malkhut–Yesod; Yesod–Hod; Yesod–Netzach; Hod–Tiferet; Netzach–Tiferet; Tiferet–Chesed; Tiferet–Gevurah; Chesed–Chokhmah; Gevurah–Binah; Chokhmah–Keter; Binah–Keter.

Each island's station anchor is generated toward its neighbor at 70% of its radius. Each route is one continuous cubic curve between anchors, rising gently above the cliff rims. The circular tube has radius 3.25. The terminal mouth is recessed into the landing plaza; its lower glass perimeter intentionally meets the terrain there. Outside those terminal mouths, the conduit rises clear of the terrain.

Nearby links use a single subtle double-sided glass surface with depth writes disabled and a single transparency pass, seventeen instanced structural rings, and six thin longitudinal perimeter strands. Shared shader time moves slow blue-white/gold pulses down strand UVs. The tube center remains open. Flow direction does not change when a passenger reverses direction. Distant links use a simple curve. The active route always keeps full detail regardless of distance.

Boarding disables walking input before passenger translation begins. A thin luminous ring accompanies the passenger. Quintic easing gives zero endpoint speed/acceleration; arc-length sampling keeps spatial speed predictable. Route tangent controls yaw with a smooth initial orientation blend, no roll, no banking and constant FOV. Look-around is limited and eases back before arrival. The endpoint is the actual destination station, not an arbitrary teleport. Ownership returns to walking only at arrival. Journey duration is based on route length with a seven-second minimum. Reduced motion freezes ambient/filament animation and lengthens the continuous ride by 60%; it does not teleport or eliminate optic flow. Hidden tabs pause motion.

## Rendering and simulation

Terrain, paths and landmark silhouettes persist. Garden detail is visible on the current island, adjacent islands and destination. Destination detail is enabled from departure. Full tube detail is enabled within 190 units of either endpoint or on the passenger route. There is no per-frame geometry reconstruction or dynamic point-light network. Only shared shader uniforms, visibility flags, player motion and the small vessel update each frame. All simple island meshes are constructed at initialization; this is detail activation, not asset streaming. No future interiors are loaded or simulated.

Firmament layers use one bounded sky sphere shader, sparse points and light fog. The lower hemisphere supplies vertical orientation, the calm horizon protects navigation contrast, low-amplitude curtains suggest distant creation forces, and a broad glow points toward Keter. No literal divine imagery or strobing lightning is used.

## Validation and remaining manual review

Commands:

- `node app/arrival-lab/tree/tree.test.mjs`: six cases covering dimensions/localization/spawns/columns, connected graph/anchors/terrain clearance, pairwise route clearance, all 22 passenger directions/ownership/arrival, shared-resource cleanup and safe station collision bounds, and preview isolation.
- Targeted `tsc --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler --lib ES2022,DOM` on the five new TypeScript modules.
- Vue SFC compilation using the installed `@vue/compiler-sfc`.
- `npm run build`: production client/server compilation. Existing unrelated CSS warnings involving `..living-index` and bundle-size warnings are present.

No browser automation, screenshots, profiling, deployment or Git operations were performed. Visual quality and legacy browser behavior have not been verified.

Please verify manually:

1. Open the preview directly, then compare the original Arrival Lab. Confirm locale-prefixed URLs too.
2. Check first spawn, readable paths, gateway activation, edge safety, architectural collision and touch walking.
3. Ride all eleven links in both directions; inspect terminal mouths, tube clearance, glass sorting, exterior visibility and arrival orientation.
4. Assess acceleration, look-around limits, the visible vessel, edge-flow light and reduced-motion comfort.
5. Inspect all ten silhouettes and reservations, especially Tiferet's home foundation and Binah's archive exterior.
6. Check the map, Hebrew, localized concepts, moving location marker, visit counter, keyboard focus, overview and return recovery during transit.
7. Watch destination-detail activation and distant-route transitions; inspect small screens and evaluate background contrast.
8. Use opt-in diagnostics if desired; no performance measurements were collected here.

Known foundation limits: static stylized landmarks, no interiors/progression/persistence; conservative collision may leave unused visible edge space and stops rather than slides; route and garden detail changes have no crossfade; the vessel is a ring rather than an enveloping shell formation; reduced motion still includes continuous physical travel. Sky curtains are abstract shader bands, not volumetric weather. All visual judgements remain for user review.


## 11.26.1 — playable first journey correction

The boarding geometry was within the island boundary and the original endpoint was not blocked by an architectural collision box. The source did expose a concrete input failure: the shared look controller rejects E while a button or other UI element retains focus. The preview relied entirely on that callback, while its prompt only checked distance and could remain actionable during map/overview blocking. There was no station destination sign, and the first passenger update snapped from the player's position to the route endpoint. These were separate input, eligibility and presentation defects; a particular focus state in the user's recording cannot be established without browser inspection.

`boarding.ts` now supplies one nearest-station/eligibility decision for activation, prompts and diagnostics. E is captured as a preview world command from the canvas/body/buttons while text inputs and dialogs retain keyboard ownership. Live checks reject unready, passenger, map, overview, airborne, editing-focus and out-of-platform states. Repeated E cannot reacquire a passenger. The interaction radius was reduced to three units to match the boarding platform, rather than expanded to conceal access problems.

Malkhut's spawn moved onto the station approach at (0, 1.65, 326), facing the gateway at Z=299.4. The existing paths now have dark mineral contrast. Stations have a low illuminated platform, perimeter rim, open ring aperture and screen-projected destination label anchored above the gateway. Labels are informational and do not intercept pointer input. No new scenery or destinations were added.

Passenger acquisition saves the actual player position. A 0.9-second eased approach joins the existing route continuously, then the original eased arc-length trip runs. Arrival updates the island/visits, resets vertical jump state, synchronizes the walking look frame, and restores input unless the map is open. Recovery cancels the ride, clears jump state and restores canvas focus. Overview return also restores focus. Shared `createJump` now handles Space, gravity, support rays, landing, overhead collision and airborne state using the preview's solid geometry. Jump requests are disabled during transit, map and overview. Horizontal island-edge and architecture collision still applies while airborne.

For diagnostics open `/arrival-lab/tree-preview?diagnostics=1`. The overlay includes current island, nearest station/destination, anchor distance, E eligibility, rejection reason, traversal owner, active route and normalized route progress. It also enables the existing console CPU diagnostics. Diagnostics are off by default.

Expanded deterministic tests cover every route's two boarding approaches, a clear Malkhut spawn-to-station corridor, live rejection reasons, no entry snap, repeated acquisition, arrival and normal owner restoration, cancellation/restart, a reduced-motion outbound and normal return, keyboard focus policy, and jumping/ceiling/disabled-transit behavior. Existing graph, localization, clearance, isolation and cleanup tests remain. Ten focused tests pass. Targeted TypeScript, Vue compilation and production build results are recorded in the task handoff; the build retains the existing CSS/chunk-size warnings.

Manual acceptance: from spawn, follow the dark path to the labeled ring, see `E · Travel to Yesod`, press E, inspect entry and transit, arrive, walk/jump, and press E at the return station. Also test returning from the map/overview, holding E, reduced motion, recovery during travel and the diagnostic rejection messages. Visual readability and ride comfort still require user review. No browser or Git operations were performed.

## 11.27 — Living Firmament and architectural exteriors

This section supersedes the prototype rendering descriptions above. Topology IDs, positions, dimensions, stations, connections, passenger control, and the original Arrival Lab are preserved.

### Lightstream 2.0

`lightstream.ts` replaces six thin tube filaments with eight broad ribbons on the 2.96-unit inner perimeter of each 3.25-unit glass conduit. Each route's ribbons are one indexed geometry and one draw submission, with shared shader source and route-specific phase/energy uniforms. Physical-distance UVs keep pulse spacing consistent along different route lengths. Blue-white and warm-gold cores, soft transverse halos, coherent moving pulse heads and short trails all render within the same surface; no bloom pipeline, texture assets, dynamic lights or per-frame geometry builds were added. The center stays empty.

Boarding eases energy upward; travel strengthens and accelerates the pulse flow in the passenger's direction; the final portion of the journey settles toward idle. Phase accumulates rather than multiplying elapsed time by changing speed. Speed changes, reversals and energy response are smoothed. The translucent peripheral vessel shell, leading arc and external bead follow the actual route tangent and fade with energy, including a short settling tail after arrival. Passenger and boarding logic were not changed.

FULL routes show one glass surface, batched instanced structural rings and ribbons. REDUCED routes retain the ribbons without the shell/rings. DORMANT routes use one narrow animated connection mesh. Distance thresholds have hysteresis; the active route always gets FULL. The far representation and detailed ribbons are mutually exclusive. Reduced motion freezes pulse phase, removes energy modulation and atmospheric movement, and retains the existing slower physical journey.

### Ten destinations

All exteriors share warm stone, mineral surfaces, bronze trim and selective reflective material. Facades face their central plazas; paths link the arrival fan to the landmark court. Each destination has an explicit named future footprint and neighbor-facing overlook paving. Existing island silhouettes and dimensions remain intact.

| Island | Exterior identity |
| --- | --- |
| Malkhut | Broad arrival paving, paired stone entrance piers, bronze lintel and restrained planting |
| Yesod | Concentric nexus courts, suspended light rings and luminous station-path inlays; Ask Igal reservation |
| Hod | Quiet roofed library colonnade, protected rear wall and shallow mineral reflection basin; memory reservation |
| Netzach | Sweeping arch sequence, directional fins and ten low walkable scenic risers; movement reservation |
| Tiferet | Radial promenade, gardens, large open home loggia, restrained vaulted roof and luminous front court |
| Gevurah | Symmetric stone pylons, precise edges and structured decision court |
| Chesed | Open garden pergola, gathering benches and the densest planted landscape |
| Binah | Tall rhythmic archive colonnade, central arch, bronze cornice and substantial rear facade |
| Chokhmah | Asymmetric interlocking bronze sculptures, angled stone fins and a reflective studio court |
| Keter | Spare luminous ring, slender supports, open paving and no planted decoration |

These are exterior compositions, not completed homes, archives, studios or migrated attractions. Reserved footprints are scene metadata and open courts rather than explanatory signage.

### Atmosphere, ownership and cost controls

The single dome shader now separates lower pearl/blue/gold currents and haze shelves, a quiet sanctuary horizon, diffuse distant curtains and a celestial canopy. A rare discharge has a broad multi-second envelope on a 42-second cycle; it stays above the navigation band. The crown glow becomes slightly more ethereal toward Keter. Sparse celestial points remain static; lighter exponential fog preserves the overview. Previous fog is restored on disposal.

Garden foliage, stems and flowers are instanced per island; ring structures are instanced per route. Geometry/material helpers are shared throughout the architectural kit. Static exteriors and terrain preserve silhouettes at every distance, while garden detail uses FULL/REDUCED/DORMANT visibility. No island animation simulations or interiors were added. Route phase and the dome maintain cheap global continuity. Diagnostics still report timing, draw calls, triangles, geometries and textures, and now include island/route activity tiers. The preview does not instantiate the legacy activity manager or claim an ISOLATED interior tier.

Collision belongs only to explicit structural solids; decorative roads, gardens and light remain nonblocking. Static broad bounds and inverse-transformed local bounds avoid large invisible barriers around rotated facades. Existing jump support handles the scenic risers. Cleanup disposes shared geometry/materials once and explicitly releases instanced-mesh resources.

### Review status

Non-browser validation covers all 22 route directions, all station corridors at three lateral offsets, all landmark approaches, the Malkhut first journey, Netzach's walkable raised overlook, inner-perimeter ribbon geometry/physical UVs, state and LOD behavior, reduced motion, activity tiers, reserved footprints, fog restoration and disposal (including instances). Fourteen deterministic tests pass. Targeted strict TypeScript and Vue script/template compilation pass. Production Nuxt build passes with the existing `..living-index` CSS syntax and large-chunk warnings. No browser, screenshots, gameplay profiling, publishing or Git mutation was performed.

Manual review is still required for inside/outside ribbon brightness, pulse speed and direction on return rides, transparent sorting, vessel comfort, arrival settling, all station/landmark paths, the ten silhouettes and proportions, Tiferet/Binah emphasis, overview/map consistency, reduced motion and distant-tier changes. Use `?diagnostics=1` for runtime measurements; no FPS result is asserted.

Known limits: glow is simulated within ribbon width rather than screen-space bloom; reflective features use a static mineral material, not real reflections; storms are abstract sky-shader forms rather than volumetric weather; detail tiers switch with hysteresis but do not crossfade; exterior architecture is intentionally static and interiors remain reserved. Visual quality, daylight contrast and actual performance await user verification.
