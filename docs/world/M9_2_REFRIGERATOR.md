# M9.2 — Interactive family refrigerator

## Implementation and ownership

The supplied `/home/igal-vilensky/Downloads/House of Harmony – Family Fridge.html`
was inspected as reference code, not as instructions. `harmony/fridge-model.js`
adapts its cabinet, rounded beveled door, handle, shelves, vegetable compartments,
door trays and all fourteen food meshes. It imports the installed Three.js package.
The prototype's renderer, controls, global listeners, lights, scene, loop, CDN,
HUD and authoritative local placement helpers were excluded.

The 0.70 × 0.68 × 1.90 m appliance occupies house-local `(15.55, 0, 3.7)`.
The former 1.2 m wide cabinet shell, its shelves/colliders, old domestic door,
standalone carried cat-food representation and old `cat-food` action were removed.
Surrounding counters, sink, cupboard, island and dining furniture remain in place.

`domestic.ts` owns the model, finite door mechanism, cabinet/rotated-leaf walking
collision, and the original bowl/atomic portion, Christmas tree, litter and toy.
The left hinge opens outward to 1.55 radians, leaving the adjacent cabinet clear.
Small angular substeps pause the leaf before it sweeps through the player, with
clearance for the door trays. Reversing the target uses the same finite easing;
stopped doors do no animation or food-support work. Body collision keeps the
visitor outside the cabinet even when open. No rigid-body simulation was added.

`harmony/fridge.ts` is a portable type adapter receiving TreePreview's existing
`PhysicalObjectRegistry` and `createObjectPlacement`. Stable IDs are the reference
`food.milk`, `food.water`, `food.juice`, `food.cheese`, `food.butter`,
`food.yogurt.1`, `food.yogurt.2`, `food.eggs`, `food.apple.1`, `food.apple.2`,
`food.catfood`, `food.tomato.1`, `food.tomato.2`, and `food.cucumber`.
Their meshes live in an independent scene group, outside house visibility groups.
There is no second registry, inventory or carry controller. Food is shown on its
recorded island; held food remains visible during permitted island changes.

The existing adapter persistence pattern supplies a validated, versioned
`tree.fridge-food.v1` envelope. It records reconstruction kind, last safe world
pose, island, and optional support ID/local coordinates. Door support transforms
update only during actual motion. Reconstruction checks shared support, clearance
and portable-object overlap, including valid swaps as one startup transaction.
Conflicting or malformed records recover to validated refrigerator surfaces.
Held poses save the last safe support, never the transient camera pose. Storage
errors retain the live session. Pagehide and teardown use the existing lifecycle.
The adapter unregisters food and disposes its preview; the domestic model owns
shared food/appliance geometry and materials and disposes them after the food
representations have been removed.

## Shared placement and corrected prototype defects

`object-placement.ts` remains the support authority. Its optional rectangular
footprint, reusable `valid`/`clearance` queries and borrowed surface reference are
also used for refrigerator defaults, restoration and player placement. Existing
circular callers keep their previous square support footprint. Cached oriented
bounds refresh only when a registered dynamic mesh changes and a query runs.

The world registry's placement overlap query includes other portable types,
including dishes and creations. A held object's last safe support stays reserved
for recovery. Invalid placement leaves the same object held. Objects are not
silently removed, replaced or duplicated.

The reference's circular helper reports successful placement for all 14 initial
items. Those reports do not prove accurate physical footprints or accessibility.
The integration measures the original food geometry, uses rectangular footprints
(including the cucumber's full 0.20 m length), widens opaque door trays, checks
vertical clearance, lowers vegetable fronts and brings produce/cat food forward
for standing access. The malformed extra argument in the cat-food eye mesh call
is fixed. All defaults must pass shared support/clearance/overlap validation.
Door returns additionally check the closed pose, preventing shelf clipping after
an otherwise valid placement in an open tray. Tray support coordinates stay local
while registry transforms remain world coordinates.

## Interaction, localization and lighting

Native E, context-button touch and existing look controls own interaction. The
station boarding gate precedes held-object placement. Carried food owns the next
use action and contextual label before NPC, petting or cupboard actions. Aiming
at the refrigerator door still opens/closes it while a product is carried,
using the same desktop/touch aim ray and preserving held ownership. Food
pickup requires range, aim and clear sight; closed or moving storage is gated.
R rotates a held footprint; Escape recovers the last safe pose. Held key repeats
are ignored. A mouse click restoring lost pointer lock is consumed by camera
restoration; explicitly selecting Drag Look retains that mode.

Carrying the registered cat-food container exposes the original localized bowl
prompt. Aimed use supplies the existing atomic portion once, returning the same
reusable container to its safe support. Mango's hunger, eating, litter and toy
behavior are unchanged. No food consumption or new feeding/inventory UI exists.

`fridgeCopy` follows the existing kitchen/companion EN/DE/RU dictionary pattern.
It adds product names and concise pickup/place/invalid-placement copy; existing
localized door and bowl terminology is reused. Locale catalogs are unchanged.

Cabinet inner materials ramp their emissive intensity with door angle; the LED
strip brightens through its material. Shelves, trays and food are hidden when
closed and reappear during opening. Shelf/tray materials are opaque. There are
no new lights, shadows, passes, exposure changes or surrounding-light changes.

## Verification

Final measurements, browser results and remaining limits are recorded below.

### Automated checks

- Nine refrigerator tests pass: all defaults, standing access to all fourteen,
  finite door stops and swept-player pause, counter placement and identity,
  invalid-placement retention, cross-island held visibility, reload, malformed
  saves, feeding, saved storage swaps, cross-type overlap, door-tray return, reopening with occupied hands and
  teardown recovery.
- The focused ten-file Node run passed all ten files (home, dishes, food,
  registry/placement, companion, topology dispatch, keyboard, touch, Studio and
  visual foundation). Following the closed-pose clearance change, the four-file
  placement/dishes/food/topology run passed all four files.
- Direct home tests passed 27/27; companion 9/9; registry/placement 5/5;
  dishes 2/2. Targeted TypeScript no-emit checking passed.
- Wider direct runs reproduced the documented Tree paving assertion (21/22)
  and the intermittent Mango `sitting` assertion (11/12). These failures remain
  visible; unrelated paving and Mango behavior were not changed or suppressed.
- Locale consistency passed. The public localization audit still reports 88
  pre-existing template-copy findings, matching the M9.1 log.
- Final production build passed, including 23 prerendered routes and Nitro.
  Existing Browserslist and Living Index CSS warnings remain.

### Modified and deleted files

New files:

- `app/arrival-lab/tree/harmony/fridge-model.js`
- `app/arrival-lab/tree/harmony/fridge.ts`
- `app/arrival-lab/tree/harmony/fridge.test.mjs`
- `docs/world/M9_2_REFRIGERATOR.md`

Modified files:

- `app/arrival-lab/tree/TreePreview.client.vue`
- `app/arrival-lab/tree/harmony/home.ts`
- `app/arrival-lab/tree/harmony/domestic.ts`
- `app/arrival-lab/tree/physical-objects.ts`
- `app/arrival-lab/tree/object-placement.ts`
- `app/arrival-lab/tree/harmony/home.test.mjs`
- `app/arrival-lab/tree/tree.test.mjs`
- `app/arrival-lab/tree/companion.test.mjs`
- `app/arrival-lab/tree/integration.test.mjs`
- `app/arrival-lab/tree/topology-navigation.test.mjs`
- `docs/world/M4_LIVING_WORLD.md`
- `docs/world/WORLD_PHYSICS_AND_OBJECT_CONTINUITY.md`
- `docs/world/WORLD_VISUAL_FOUNDATION.md`

No files were deleted. Obsolete appliance geometry, collision and food carry
logic were deleted from their existing source owners. No Git operations,
dependencies, configuration, backend or deployment changes were performed.

### Production browser verification

Chrome used WebGL2 through **ANGLE / Vulkan SwiftShader Device (Subzero)**,
not a physical desktop GPU. Desktop checks used 950 × 620 CSS pixels and the
existing low preset. Diagnostic viewpoints and bounded calls to the existing
update methods accelerated setup/animation; this was not a continuous manual
playthrough of all household gameplay.

Verified in the production browser:

- Native E opens the door; all fourteen individual products can be picked up
  from standing, walkable kitchen viewpoints. Thirteen succeeded at local
  `(15.85, 1.65, 4.5)` and the cucumber at `(15.85, 1.65, 4.7)`.
- Native E picked up cheese, placed it on the kitchen island at local surface
  height 0.98 m, then on the dining table at 0.84 m, then returned it to shelf 3.
  The actual mesh pose matched the saved support pose after release.
- Aimed E with carried cat food exposed `Fill Mango’s bowl`, supplied the
  original portion, cleared held ownership and retained fourteen products.
- The existing cupboard opened to −π/2 and its two dishes remained present;
  dish interactions/persistence also passed their focused Node suite.
- Rejected sky and overlapping-table placements retained `food.cheese`.
- Native W crossed the front threshold outwards from local z=13.85 to 14.2431,
  then inwards from 14.4 to 13.7054, retaining the exact same held mesh UUID.
- Touch emulation at 390 × 844 opened the door, picked up butter, changed camera
  quaternion through a canvas drag without releasing it, and placed it on the
  dining table. Reload preserved that placement and all fourteen IDs.
- The completed interaction, touch, reload and continuity sessions recorded no
  runtime exceptions.

An early development-browser attempt was invalidated by hot reload during
verification. It was superseded by the production run. The first touch harness
attempt enabled emulation after startup and did not activate the button; the
fresh page with emulation initialized before startup passed. These attempts
were not counted as passes.

Representative screenshots are disposable files outside the repository:

- `/tmp/m92-closed.png` — closed refrigerator in the existing kitchen.
- `/tmp/m92-open.png` — open door, shelves, produce and door products.
- `/tmp/m92-placement.png` — held cheese, valid counter preview and contextual use.
- `/tmp/m92-table.png` — dining-table placement.
- `/tmp/m92-mobile.png` — touch-emulated food placement.

### Remaining limits

No physical GPU, phone/tablet, thermal or long-session benchmark was performed.
The current software renderer is slow and cannot establish real-device FPS or
latency. Full lightstream/atlas journeys carrying food and every possible
placement/door/player configuration were not exhaustively played. Portal and
world-loop ownership were preserved; cross-island carried visibility has Node
coverage. Invalid placements use conservative rectangular support and cached
oriented furniture bounds, so very tight/curved spaces can be rejected.

Food uses supported static poses and the existing simplified carry model, with
no heavy physics, stacking, spoilage, eating, cooking, shopping, breakage,
freezer, opening vegetable drawers, new inventory, new lighting architecture or
new rendering pass. Storage denial/quota errors preserve the session but cannot
guarantee durable saving. No production deployment was requested or performed.

The final production build additionally passed native E reopening of a closed
refrigerator while `food.cheese` remained held. The same contextual prompt reads
`Open refrigerator`; targeting the door takes priority over placement without
releasing or duplicating the product. The held action receives the existing
world aim ray for both desktop and touch. Final source uses the existing house
`playerRadius` for swept-door safety. The final focused ten-file run passed all
ten files, including all nine refrigerator cases; targeted TypeScript passed.

Cabinet optimization retains the reference's separate inner/outer colors using
shared outer boxes and five thin liners. This removes six material-group draws
per original cabinet box: measured reduction is 25 draw calls while closed and
20 while open relative to the first integrated model, with the same renderer,
lighting and viewpoint. Hidden interiors and stored products do no draw work
while closed. Geometry and material reuse remain owned by the model.

### Rendering workload and inactive CPU sample

Matched kitchen camera: house-local `(15.55, 1.65, 5.5)`, looking at
`(15.55, 1.05, 3.7)`, 950 × 620, DPR 1, low preset. All samples use the same
ANGLE/Vulkan SwiftShader software renderer.

| Sample | Frames | Draw calls | Triangles | Render/shadow passes |
| --- | ---: | ---: | ---: | --- |
| Before integration, initial development samples | 2 | 589–594 | 161,453–161,973 | 1 / 0 |
| Final production, initially closed | 2 | 578–583 | 108,766–109,286 | 1 / 0 |
| Final production, open and settled | 1 | 676 | 165,805 | 1 / 0 |
| Final production, closed after warm-up | 1 | 596 | 162,249 | 1 / 0 |

These are representative renderer workload counts. Lazy scene/photo/resident
initialization changes surrounding geometry between initial and warmed samples.
Baseline development and final production timing is not a paired benchmark;
no FPS improvement or real-device GPU performance claim is made. Light membership
remains 15 point and 2 spot lights in these views, with no fridge light added.
All final samples report disabled shadows and WebGL error 0.

An earlier cabinet-stage comparison at 780 × 437 used 624–630 initially closed
and 716 open draw calls before the liner optimization.
Replacing multi-material cabinet faces with liners removed 25 closed and 20
open draw calls in that comparison; no lighting or global quality was reduced.

An isolated browser CPU loop performed 10,000 inactive `update` plus `nearest`
pairs on Malkhut in 54.6 ms total (about 0.0055 ms/pair on this host). Instrumented
counts were **zero model door-update calls and zero registry transform writes**.
This is a small synthetic CPU sample, not a frame-time or mobile benchmark.

Final optimized screenshots were visually inspected:
`/tmp/m92-final-closed-warm.png` and `/tmp/m92-final-open.png`.
Raw measurements and browser results remain under `/tmp/m92-*.json`.

### Pointer lock and real route teardown

The final production browser acquired pointer lock on the canvas, lost it, then
restored it with one native mouse click. Held ownership remained empty and the
closed-door target stayed 0: the restoration click did not interact. An E event
with `autoRepeat` also left the door target unchanged.

Client-side navigation to `/portfolio` exercised the actual unmount owner.
All **24 observed unique fridge/food/preview geometries and 31 materials** emitted
disposal events, food registry records remaining were 0, the renderer released
its context once, and the destination had 0 canvases. No runtime exceptions were
captured. Raw evidence: `/tmp/m92-camera-cleanup.json`.

The final workload harness explicitly records `[950, 620]` in every sample. An
earlier debug-session capture reverted to Chrome's default viewport when its
session ended; those counts were superseded by the matched results above. Small
sample counts and asynchronous resident/photo initialization limit comparison.
