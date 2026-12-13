# Igal Vilensky’s portfolio

The gateway at / offers four entries. Classic Portfolio (/portfolio) presents
professional work. Special Portfolio (/spatial-home) offers spatial navigation
into portfolio content and experiments. Arrival Lab (/arrival-lab) and Tree of
Life / Inner World (/arrival-lab/tree-preview) are independent playable worlds
with direct gateway links and an in-world portal between them. See the [project overview](docs/codex/project-brief.md).

Nuxt 4, Vue 3 and TypeScript organize the UI under app/. The worlds use the
installed Three.js r186. Nitro serves native APIs in development and in the
Vercel build. Server-side Groq calls use existing knowledge, local answers and
fallbacks. See [current architecture](docs/codex/current-state.md).

## Working rules

- Inspect the implementation first. Preserve existing behavior and reuse its
  systems and components. Keep proposals separate from the authorized milestone.
  Changes to features, dependencies, configuration or architecture require scope.
- Preserve localization, desktop/mobile controls, navigation, discovery,
  persistence and progression. Follow the [content rules](docs/codex/implementation-rules.md)
  for public facts and presentation.
- All Git operations belong exclusively to the user.
- Update the owning guide when material subsystem changes affect its accuracy.

## Read before changing a subsystem

| Work | Required reference |
| --- | --- |
| World runtime, transitions, cleanup or performance | [World lifecycle and performance](docs/world/WORLD_LIFECYCLE_AND_PERFORMANCE.md) |
| Inner World rendering, lighting, materials or prototypes | [Visual foundation](docs/world/WORLD_VISUAL_FOUNDATION.md) |
| Portable objects, persistence or continuity | [Physics and object continuity](docs/world/WORLD_PHYSICS_AND_OBJECT_CONTINUITY.md) |
| Tree paths, boarding, atlas or world localization | [Topology and navigation](docs/world/TREE_OF_LIFE_TOPOLOGY_AND_NAVIGATION.md) |
| Lightstreams, passenger effects or stream tuning | [Light journey visuals](docs/world/LIGHT_JOURNEY_VISUALS.md) |
| House of Harmony levels, stairs or inhabitants | [Living world](docs/world/M4_LIVING_WORLD.md) |
| AI endpoints, knowledge, privacy or Vercel | [AI backend and deployment](docs/AI_BACKEND_AND_DEPLOYMENT.md) |
| Locale catalogs or translated structured content | [Localization contract](docs/i18n-content.md) |

Keep one renderer and one frame loop per active world. Stop outgoing rendering
and simulation on portal handoff, release the WebGL context on teardown, and
preserve camera, collision, interaction and resource ownership. Use external
prototypes as visual references or sources of reusable visual elements within
the existing architecture. Developer and visual controls stay opt-in.

M8 uses lightweight stylized lighting in both worlds. Preserve fixed sunlight
direction, authored materials and warm local lamps. Dynamic shadow rendering,
camera-following shadow coverage and local shadow maps were explicitly removed.
Do not reintroduce them through presets, prototypes or mesh helpers; follow the
[Visual Foundation](docs/world/WORLD_VISUAL_FOUNDATION.md).

Use the [README commands](README.md#development-and-verification) and relevant
subsystem checks. For world changes run relevant Node tests and a production
build, and inspect thresholds in both directions in a real browser when possible.
Keep disposable captures and logs in /tmp. Report actual test, build and browser
coverage, failures, unverified behavior and limits. Identify the GPU or software
renderer for measurements. For AI changes distinguish local answers and mocked
responses from verified live model responses.
