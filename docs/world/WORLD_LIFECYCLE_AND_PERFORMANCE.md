# World lifecycle and performance

## Ownership and handoff

The client-only `app/arrival-lab/ArrivalChamber.client.vue` and
`app/arrival-lab/tree/TreePreview.client.vue` components own separate Three.js
scenes, renderers, cameras and requestAnimationFrame loops. Each mounts its own
systems and registers input and observers. A hidden tab suspends the world loop.
Resume resets frame timing. Preserve the existing gates for overlays,
transitions, input and specialized traversal. Visibility tiers inside a world
belong to its existing managers. Arrival’s activity manager distinguishes full,
reduced, dormant and isolated spaces and can retain distant silhouettes.

Portal activation disables outgoing input, releases pointer lock and stops the
outgoing loop before router navigation. On navigation failure, the still-mounted world
clears its transition state and restarts its loop. The destination initializes independently and
reads the portal query to establish the entry pose. Ordinary unmount and portal
unmount go through the same cleanup owner. Cleanups are guarded against repeated
execution. Cancel the frame and timers, remove listeners and observers, close
encounters, dispose input and subsystem resources, dispose the renderer, then
call forceContextLoss and remove the canvas. Release only contexts and resources
owned by the world. Inactive subsystems should share the existing world loop
and use visibility/update policies within it.

A subsystem that creates geometry, materials, textures, render targets or
other GPU resources owns their disposal. Borrowed shared assets must remain
valid for their other users. For portable objects and type adapters follow the
[continuity contract](WORLD_PHYSICS_AND_OBJECT_CONTINUITY.md). Keep physics and support with the world’s collision owner. Keep camera and
interaction authority with the existing traversal and dispatch systems.
The [visual foundation](WORLD_VISUAL_FOUNDATION.md) governs Inner World lighting,
materials and quality.

## Arrival render workload

`app/arrival-lab/arrival-render.ts` masks eligible objects for the main camera
pass and restores layers afterward. From Horizon it skips qualifying distant
meshes projected under two pixels, while keeping shadow casters, instanced and
skinned meshes outside that rule. Finite-range, non-shadow-casting point and
spot lights whose range spheres miss the main camera frustum are excluded from
that pass. Portal cameras retain their own render state. Preserve silhouettes,
collision and interactions when optimizing draw work.

Arrival disables continuous shadow-map updates. Outdoor sun changes request
updates by wrapped simulation-hour movement in the world loop. Other explicit
invalidations still cover relevant edits and scene changes. Avoid scheduling
expensive CPU/GPU work by wall time when the simulation has barely advanced.

## Historical M1 portal performance evidence

The post-Keter spike was traced to rendering from Horizon Outpost in Original
Arrival Lab. The outgoing Tree of Life frame loop had already stopped, though
its WebGL context lacked explicit release. Arrival’s old wall-time outdoor
shadow scheduling could repeatedly regenerate shadows at low frame rates.
The portal performance milestone implemented the render filtering, simulation-based shadow scheduling,
pre-navigation loop stop and explicit context release described above.

Headless Chrome with SwiftShader recorded roughly 3,240 draw calls at the
Horizon threshold before M1 and 1,527 afterward, about a 53% reduction in that
sample. A final repeated portal run observed one canvas and four outgoing
context releases across four transitions. These are historical software-rendered
observations. Physical desktop and mobile GPU performance remain unverified.

## Verification

Run the relevant Arrival and Tree Node suites and the production build.
In a real browser, compare direct entry and both portal directions, thresholds,
navigation failures if applicable, and repeated crossings. Check active canvas
and frame ownership, context release, controls, discoveries and destination
pose. Compare CPU frame work and render statistics alongside measured frame
timings under controlled view, quality, resolution and device conditions.
Use opt-in Arrival diagnostics such as `?arrivalPerf` and Inner World
`?visuals`. Store captures and logs in /tmp. Identify the browser, renderer
and hardware in results, and report untested paths and performance limits.
