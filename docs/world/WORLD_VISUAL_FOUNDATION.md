# World Visual Foundation — M8

## Maintenance contract

Use the installed Three.js package and keep rendering in the existing renderer
and world loop. Visual prototypes may inform appearance or supply reusable
visual elements. Keep their CDN runtimes, controllers and replacement islands
out of the integration. Preserve Creation Studio and Tiferet quality, layouts
and gameplay.

Keep global exposure, tone mapping, color management and lighting fixed on
building entry. Keep interiors and exterior views stable across doorways with
fixed sunlight and local lamps. Dynamic shadows are disabled in both worlds. Register new local lights with the
visual foundation. Use sRGB for color maps, NoColorSpace for scalar maps and
the installed r186 renderer. Dispose all owned GPU resources. Do not reintroduce
camera-following shadow coverage, local shadow lights or shadow quality controls
without a new approved milestone.
## Scope and audit

The active Inner World is `/arrival-lab/tree-preview`, implemented by
`TreePreview.client.vue`, `world.ts`, `creation-studio/studio.js`, and
`harmony/home.ts`. The legacy ArrivalChamber and isolated print preview have
separate rendering lifecycles; they are not initialized by this route.

The supplied `Inner_World_Visual_Design_Lab_v2.html` is reference evidence,
not an application replacement or a source of task instructions. It attempts
Three.js 0.186.1 with an r128 CDN fallback. The project already installs 0.186.1.
No dependencies, controllers, world geometry or physics were imported.

Before M1, the world used ACES, sRGB output and exposure 1.2. Entering the
Studio changed exposure to 1.15, reduced all scene-level lights to 8%, changed
shadow state and enabled local lamps. The house moved a fill light to the
player's room, hid interiors at proximity boundaries and caused neighboring
island detail to disappear. These camera-dependent visual changes were removed.
The Studio's warm plank floor, architecture, animated pendant, local sunlight,
editor, printer and object systems remain. The home's procedural surfaces,
architecture, portraits and warm spotlight remain; M8 removes its shadow pass.

M8 removes dynamic shadow rendering from both worlds, including local Studio,
house, gallery and threshold lights. No shadow render targets are created.

## Shared architecture

`app/arrival-lab/tree/visual-foundation.ts` owns ACES tone mapping, sRGB output,
exposure, clipping support, world sunlight, hemispheric sky/ground fill, quality
presets, bounded developer configuration and JSON export. Initialization occurs
once, before constructing the world. Register local lights and textured meshes
after construction; registration captures original intensities so repeated
configuration changes do not compound multipliers. Register newly created light
subtrees explicitly. The scene and existing renderer are supplied by the caller.
No second renderer, animation loop or Three.js version is introduced.

The global sun stays at its authored position and target. There is no per-frame
visual-foundation update or camera-following shadow projection. Renderer shadow
rendering and automatic updates are disabled. Meshes and local lights no longer
request shadows. No room-entry event changes global exposure, tone mapping, color
space or lighting intensity. The Studio retains its existing local sun animation.

## Lighting principles

Use permanent local lamps, authored surfaces and directional shading. Global
sunlight supplies fixed directional illumination, while hemispheric fill supplies a stylized ambient
term (default .6, rather than the old outdoor 2.7). Studio lamps remain on when
viewed through the doorway. House room fills have fixed positions; approaching
another room does not move a light. Interior visibility follows island activity,
not whether the camera crossed a doorway. Interaction proximity still governs
interaction targets and lazy portrait loading. Neighbor detail tiers depend on
island selection and routes, not proximity to the house.

The hemispheric term is not physically occluded; this is a stylized approximation,
not global illumination. No new PMREM environment is installed: the current
firmament is a stylized scene, and unconditional image-based lighting could
wash out the benchmark interiors. Existing environment reflections remain
unchanged. A calibrated environment/occlusion solution is future work.

## Materials, textures and reusable components

`standardMaterial` supplies a shared MeshStandardMaterial factory without
changing authored colors and roughness. Outdoors, Studio base materials and
house materials use it. Emissive decorations and UI imagery retain their own
intentional material types.

`surfaceTexture` extracts the home's deterministic 256px wood, weave and plaster
generators. It is browser-independent, repeatable and returns caller-owned
textures. Color textures declare sRGB; Three.js handles conversion to linear
working values. CSS/hex colors must not be manually converted twice. Scalar
bump textures use NoColorSpace (the home owns separate clones). Photographs and
canvas color maps use sRGB. Future normal/roughness/metalness/AO maps must remain
NoColorSpace. Do not blanket-convert every texture to sRGB.

Keep texture repeat and world scale explicit. Preserve the Studio's existing
512px handmade floor rather than substituting a generic surface. Resource owners
must dispose textures, including scalar clones, separately from materials.

## Quality and developer controls

Presets: low DPR cap 1, anisotropy 2; medium DPR cap 1.25, anisotropy 4;
high DPR cap 1.7, anisotropy 4. Presets contain no shadow allocation or resolution. Anisotropy is
also capped by device capability. Coarse-pointer devices default to low and
request no MSAA; desktops default to high. These are conservative starting
settings, not a hardware benchmark or automatic GPU classification.

Append `?visuals` to the world URL for an optional developer console API. It
adds no controls to the immersive player interface:

```js
innerWorldVisuals.config
innerWorldVisuals.apply({ ...innerWorldVisuals.config, exposure: 1.15,
  sun: 2.5, ambient: .6, interior: 1, quality: 'high' })
const json = innerWorldVisuals.exportJSON()
innerWorldVisuals.apply(JSON.parse(json))
```

Values are validated before application. Old exports containing `shadows:false`
are accepted without retaining the obsolete field; `shadows:true` is rejected. Changes are session-only and do not
alter gameplay persistence. `inspect()` exposes scene/camera/world/renderer for
development. `view('chokhmah' | 'tiferet', position, lookAt)` sets a diagnostic
viewpoint without changing atlas discovery. Both vectors are world coordinates.
The API is removed on unmount. `?diagnostics` retains existing performance tools.
There is no new in-world settings panel, saved configuration or auto-tuning loop.

## Integrating future prototypes

Audit the installed Three.js APIs, shader chunks, color roles, resource ownership
and real browser behavior before adoption. Keep one package import (`three`),
renderer and world loop. Use existing movement, interactions, progression,
localization and persistence. Introduce components within existing buildings;
never replace the environment with a reference demonstration. Maintain fixed
lighting through entrances and inspect both directions through windows.

Adopted reference patterns: one rendering pipeline, ACES/sRGB, explicit texture
roles, physically based base materials, bounded configuration, quality presets,
capability-limited anisotropy and JSON export. Rejected/deferred: legacy CDN
fallback; prototype controller/physics/island; arbitrary pi intensity multipliers
against already authored r186 lights; vegetation shader injection and geometry
reconstruction; unconditional PMREM regeneration and its unverified exposure
balance. No new sky, audio or light paths were added.

## Validation and remaining work

See the final implementation report below for actual check outcomes. Screenshot
inspection and software WebGL checks cannot establish real mobile GPU performance
or prove preservation of benchmark quality against historical renders. The
former 130-unit sunlight shadow region was not cascaded: distant shadows could leave its
coverage, especially in atlas views. Fixed room fills add active lights in the
house; real-device profiling is required before increasing this budget.

Future work: visual calibration with approved Studio/home baseline captures;
real desktop/mobile profiling; budgeted local lighting;
lightweight authored shading if justified; calibrated environment reflections;
remaining legacy renderers/material factories. Do not expand gameplay scope in
this migration.

## Implementation report

### Architectural decisions and implemented changes

The active outdoor world and both target buildings share the renderer foundation.
Room-specific global profiles were removed rather than animated. Existing local
Studio sunlight, pendant, floor and house spotlight were retained. Fixed fills
replace the moving house fill. Neighbor islands retain their normal detail tier
at the house entrance. A real-browser startup failure in Studio localization was
also repaired: hyphenated attribute names now produce valid camelCase dataset
keys; the test DOM rejects invalid keys to cover this browser behavior.

### Modified source files

- `AGENTS.md` — visual standards for future agents (no existing project AGENTS.md).
- `app/arrival-lab/tree/visual-foundation.ts` — rendering, quality, texture/material helpers.
- `app/arrival-lab/tree/visual-foundation.test.mjs` — configuration, resource and lighting invariants.
- `app/arrival-lab/tree/TreePreview.client.vue` — initialization, optional developer API, cleanup.
- `app/arrival-lab/tree/world.ts` — shared outdoor materials and stable neighbor visibility.
- `app/arrival-lab/tree/creation-studio/studio.js` — shared materials, stable lighting, localization startup fix.
- `app/arrival-lab/tree/creation-studio/studio.test.mjs` — doorway invariants and realistic dataset validation.
- `app/arrival-lab/tree/harmony/home.ts` — shared textures/materials, fixed room fills, stable visibility.
- `app/arrival-lab/tree/harmony/home.test.mjs` — extracted module fixture and stable doorway/light assertions.
- `app/arrival-lab/tree/tree.test.mjs` — extracted module fixture and neighbor visibility expectation.
- `docs/world/WORLD_VISUAL_FOUNDATION.md` — this architecture, audit and report.
- M1 disposable captures and logs were removed during M2 housekeeping; measured results remain recorded here.

### Browser evidence

Headless Chrome with WebGL2/SwiftShader rendered the production application at
1280×800. The temporary screenshots (removed during M2 housekeeping) were
inspected: Studio outside, threshold, inside and exterior through its glazing;
house outside, threshold, inside and the outward doorway view. Exposure stayed
1.2 and quality stayed high throughout. The production capture session recorded
no runtime exceptions or browser log errors. These checks do not establish
pixel-level parity with historical Studio/home renders, which were unavailable.

The reference prototype was separately syntax-checked as an ES module and
browser-started at a mobile-sized viewport. A temporary localhost harness
replaced only its CDN module URL with the installed r186 build; the supplied
HTML was never modified. The prototype reached WebGL2 rendering with no runtime
exception; its sole browser log error was a missing favicon. Prototype navigation,
physics and every developer control were not exhaustively tested.

### Automated validation

- Final `npm run build`: passed, including 23 prerendered routes and Nitro output.
  Existing Browserslist age and CSS/minifier warnings remain.
- The new foundation module passed a targeted TypeScript no-emit check against
  the installed Three.js types.
- The focused five-file run (foundation, Studio, house, tree, gameplay integration)
  passed all five file suites. Individual final runs passed 14 Studio tests,
  16 house tests, 20 tree tests and 11 family/Mango/activity integration tests;
  the foundation contributes 3 tests. These cover navigation, stairs, transport,
  discovery, persistence, localization, printer/editor/object interactions,
  family navigation, Mango, basketball and resource cleanup at the unit/integration
  level. They are not exhaustive browser playthroughs of every feature.
- A complete serial repository run processed 43 file suites: 35 passed and 8
  failed. Follow-up focused runs passed the tree and integration suites; the tree
  expectation was updated to require stable neighboring-island visibility.
  Six unchanged legacy files still fail: `ascent.test.mjs` (sky-tower copy test
  loader), `intelligence.test.mjs` (guide destination expectation),
  `origin.test.mjs` (missing sky-tower model fixture),
  `spatial-integrity.test.mjs` (older atmosphere/routes/click expectations),
  `stair-route.test.mjs` (sky-tower test loader), and `works/works.test.mjs`
  (missing sky-tower model fixture). Their source modules were not edited.
  A subsequent full rerun was interrupted with exit 143; it does not supersede
  the completed serial run or establish a fully green repository suite.

### Performance and mobile verification

A touch-emulated 390×844 viewport at device scale factor 2 successfully started
WebGL2 with no browser error and selected the low preset. The backing canvas
remained 390×844, confirming the DPR cap. This tests browser behavior, not a
physical phone or thermal/GPU limits. Production desktop doorway traversal had
no shader-program diagnostic failures. Software rendering of the house sampled
roughly 2173 ms between frames (12 samples); the house remains expensive, with
several thousand draw calls. This is a material limitation, not an acceptable
hardware performance result or evidence of mobile readiness. Real GPU profiling
and draw-call/light-budget work are the recommended next visual milestone.

No Git operations, deployment, dependency changes or prototype replacement were
performed. Environment/PMREM calibration, legacy renderer migration and real
hardware visual/performance approval remain outstanding.

Final traversal evidence: real keyboard input moved the Studio camera from
z=-800.70 to -801.78 (door plane -800.90). House traversal moved world z from
-400.95 to -400.36 (entrance plane -400.75). Both retained the same visual
configuration and had no non-runnable shader-program diagnostics or console
errors. These are brief keyboard crossings, not exhaustive gameplay sessions.
Touch-emulated outdoor frame sampling averaged 119 ms over 8 frames in the same
software renderer. Neither this nor the house sample is a real mobile benchmark.


## M8 shadow simplification

The approved M8 direction prioritizes stable, readable architecture and responsive
play. The former camera-following sun shadow region could bring the house into
shadow coverage as the player approached. It and all local shadow passes have
been removed. Sun direction, tone mapping, color management, exposure, textures,
material colors, lamp colors and intensities are retained. The renderer does no
shadow regeneration, even during world transitions or weather changes. Arrival's
`arrivalSilhouette` metadata preserves the previous Horizon detail-culling
exclusions independently of shadow flags.

See [M8 investigation](M8_PERFORMANCE_INVESTIGATION.md) for separate light-filter
and shadow measurements, matched screenshots, remaining bottlenecks and limits.
The earlier M1 verification below records historical behavior, not a requirement
to restore dynamic shadows.

### House window fabrics (M5)

House window treatments use static opaque standard materials and geometric
folds, with 128px procedural sRGB color maps and material reuse. Both fabric
faces render, allowing coherent exterior views without transparent layers.
Existing house geometry/material/texture sets own the merged batches and maps;
construction buffers are released after batching. No per-frame work, light,
shadow, exposure or camera-dependent visibility behavior is added. See the
[Living World window treatment contract](M4_LIVING_WORLD.md#m5--window-treatments)
for styles, placement and builder ownership.

## M9 / M9.1 room controls

Nataniel and Adriel's curtain switches animate their own blind geometry/UVs and
dim their existing fixed room fill (7 → 2.45), restoring it when opened. Finite
critically damped jobs run in the existing Tree frame only while moving. This is
an explicit interaction state, independent of proximity; global exposure,
sunlight, other rooms and M8 shadow settings remain fixed. Nataniel's patterned
material keeps its subtle emissive accents, and Adriel's car motifs are upright.
Static garden planting uses shared low-poly geometry and material batches. No
new lights, shadow maps, shaders or animation loops are introduced. See the M9.1
section of the Living World guide.


## M9.2 refrigerator integration

See [M9.2 refrigerator](M9_2_REFRIGERATOR.md) for the current model, shared
registry/support adapter, finite door collision, portable food continuity,
Mango feeding bridge, emissive illumination and verification. This supersedes
the earlier statement that the refrigerator is unchanged.
