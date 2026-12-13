# Current architecture

[Project overview](project-brief.md) · [README](../../README.md) ·
[Historical implementation records](milestone-history.md)

## Application and routes

The lockfile resolves Nuxt 4.0.3, Vue 3.5.19, TypeScript 5.9.2, Three.js 0.186.1
(r186) and Nitro 2.12.4. Use the versions resolved by `package-lock.json`.
`app/app.vue` renders NuxtLayout/NuxtPage. `app/layouts/default.vue` provides the
Classic shell with Navbar, Footer and skip link. The gateway and standalone
world pages opt out using page metadata.

| Area | Source and ownership |
| --- | --- |
| Gateway and directory | `app/pages/index.vue` and `app/pages/site-directory.vue` own entry links. |
| Classic | `app/pages/portfolio.vue` is the Classic home. `app/pages/case-studies/` owns case studies, with separate pages for About, education, contact, experiments, AI & Automation and Ask Igal. `app/components/` holds UI and interactive tools. |
| Special | `nuxt.config.ts` registers `app/spatial-home/SpatialHome.vue` in development and production. `app/spatial-home/routes.ts` defines destinations and exits. File-based pages implement /spatial-work, /spatial-experiments, /spatial-ai-automation and /spatial-about. |
| Review routes | /design-lab is registered from `app/design-lab/Lab.vue` in both builds. /world-lab is file-based and uses `app/world-lab/`. The isolation scripts under `scripts/` check generated output and separation from the main pages. Earlier handoffs record a development-only configuration. |
| Original Arrival Lab | `app/pages/arrival-lab.vue` mounts `app/arrival-lab/ArrivalChamber.client.vue`. Its factories own architecture, activities, outdoor state, travel and interaction. `app/arrival-lab/spaces.ts` and `app/arrival-lab/world-map.ts` register destinations. |
| Inner World | `app/pages/arrival-lab-tree-preview.vue` sets the independent route and stable key and mounts `app/arrival-lab/tree/TreePreview.client.vue`. `app/arrival-lab/tree/world.ts` builds the scene. The topology registry supplies paths, and its passenger controller owns the ride camera. |
| Server and data | `server/api/` uses canonical `content/` JSON and `shared/` answer modules. See [AI backend and deployment](../AI_BACKEND_AND_DEPLOYMENT.md) for endpoint flows, configuration and verification. |

The gateway renders four full-height desktop links at 25% width each. Fine-pointer
hover or keyboard focus expands one panel to about 46% over 900 ms and contracts
the other three. Equal widths return when neither hover nor focus is active. At
760 px and below the links stack into horizontal bands, with vertical scrolling on
short viewports. Touch uses a single tap to navigate. Reduced motion disables the
decorative animations. Gateway scenes use CSS and inline SVG, with prefetch
disabled on the four experience links. Each world starts on its destination route
and uses its normal direct-entry state.

## Styling and assets

Tailwind and Nuxt color mode provide the shared theme. Lucide supplies icons in
Vue components. The app shell also loads Inter, Playfair Display and a Font
Awesome stylesheet. Static assets live in `public/` and app styles in
`app/assets/`. The dependency and script inventory lives in `package.json`.

## World boundaries

Both worlds reuse Arrival modules for input, touch controls, traversal concepts,
diagnostics and entity encounters. Each route owns its renderer, camera,
simulation, event handlers and disposal. Original Arrival uses swept collision
in `app/arrival-lab/collision.ts` and its own traversal, transport and activity
systems. The Inner World uses island support and collision supplied by its scene,
a single physical-object registry, and House of Harmony support and inhabitant
navigation. See [world guides](../../AGENTS.md#read-before-changing-a-subsystem).

Arrival stores its print collection and Lagoon builds locally. Inner World
stores discoveries and subsystem-owned creation, Dune and household activity
records in browser storage. See the [continuity contract](../world/WORLD_PHYSICS_AND_OBJECT_CONTINUITY.md).
The portal hands off an entry pose through a query parameter and initializes an
independent destination scene.

Nuxt i18n uses unprefixed English and German/Russian prefixes, with root browser
language detection and a locale cookie. The stable Inner World page key retains
the scene on a locale switch. See the [localization contract](../i18n-content.md).

## Verification

The [README](../../README.md#development-and-verification) lists Node,
localization and build commands. Node suites cover deterministic world geometry,
controls, collision, transit, progression, visual contracts and shared answer
policies. Browser scripts under `scripts/` have individual inputs and scopes.

Known baseline from M1.1 includes failures in
`app/arrival-lab/intelligence.test.mjs` and
`app/arrival-lab/spatial-integrity.test.mjs`. M3 synchronized the gateway
catalogs. The public localization audit still reports untranslated template
copy outside the gateway. See the AI and lifecycle guides for checks that
depend on the provider, browser or GPU.

The M1.2 Node-server build exited successfully. Its output included CSS
minification warnings for the Living Index and transient Nuxt i18n context
errors during prerendering. Browser impact remains unverified.


M8 removes camera-frustum light masking from Arrival after reproducing shader
variant stalls, and removes dynamic shadow rendering from both worlds under
explicit user approval. Authored lights, materials, DPR and antialiasing are
retained. See [M8 investigation](../world/M8_PERFORMANCE_INVESTIGATION.md) for
matched measurements, the remaining fullscreen bottlenecks and production limits.
The final M8 serial Node run passed 43 of 46 files; intelligence, spatial
integrity and the published Tree paving conflict remain. A baseline Mango
integration assertion failed intermittently in earlier runs and passed this final
run. Locale consistency and the production build passed; the existing public-copy
localization audit still fails. No live AI provider or production deployment was
verified.
