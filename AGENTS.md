# Inner World visual work

Read `docs/world/WORLD_VISUAL_FOUNDATION.md` before changing world rendering.
The active Tree of Life world uses `tree/visual-foundation.ts` and the installed
Three.js package. Keep one renderer and one world loop. Do not import prototype
CDN runtimes, controllers or replacement islands.

Do not change global exposure, tone mapping, color management or lighting on
building entry. Keep visible interiors and exterior views stable across doors;
use architectural shadows and fixed local lamps. Preserve Creation Studio and
Tiferet quality, layouts and gameplay. Register new local lights with the visual
foundation; keep color maps sRGB and scalar maps NoColorSpace; dispose all owned
GPU resources. Use PCFShadowMap with installed r186, not removed PCFSoftShadowMap.

Run relevant Node tests and the production build. Inspect both directions and
thresholds in a real browser when possible. Report unperformed visual checks and
hardware performance limits explicitly. Developer controls stay opt-in. Honor
the user's instruction to leave all Git operations to them.

# Shared physical objects

Read `docs/world/WORLD_PHYSICS_AND_OBJECT_CONTINUITY.md` before adding portable
objects. TreePreview owns one `PhysicalObjectRegistry`; type adapters register
stable logical IDs and borrow one scene representation per ID. Portable meshes
and placement previews must live outside room visibility/cleanup groups. Never
recover or delete a held object merely because a doorway or island was crossed.
Use the existing controller and interaction dispatch. Keep specialized basketball
and domestic gameplay intact; do not make static decorations portable by default.
Persist validated reconstruction data and a last safe placement; unstable poses
recover there on reload. Preserve legacy creation records and the migration backup.
Dispose adapter resources only at world teardown or explicit deletion. New types
must own their persistence/reconstruction adapter and share the registry.
Store disposable browser captures and logs under `/tmp`, never application assets.

# Tree topology and localization

Read `docs/world/TREE_OF_LIFE_TOPOLOGY_AND_NAVIGATION.md` before changing paths.
`tree/topology.ts` owns the 22 Ari path definitions and derived route geometry;
rendering, boarding, labels and atlas must consume that registry. Keep Hebrew
letters internal. Preserve fixed landmark positions when changing station fans.
Eligible stations own E before carried-creation placement; basketball retains
its existing specialized interaction. Locale changes use Nuxt i18n and the
world page's stable key; never rebuild the scene to change language.

# Light journey visuals

Read `docs/world/LIGHT_JOURNEY_VISUALS.md` before changing stream effects.
Use the five shared families and authoritative route curves/frames; keep physical
endpoint colors independent of travel direction and passenger progress. Preserve
`passenger.ts` camera ownership. Keep exterior detail restrained, curve uniforms
per path, bounded shader displacement and foundation quality/reduced-motion
integration. Dispose curve textures as well as geometry/materials. Stream tuning
belongs only to the existing opt-in `?visuals` console API.

# Multi-level House of Harmony

Read `docs/world/M4_LIVING_WORLD.md` before editing the house levels. Keep
elevations and stair support in `tree/harmony/plan.ts`. Terrain and slab
openings must match the stair layout. The inhabitant graph must validate edges
through the same collision owner as the player in both directions.
