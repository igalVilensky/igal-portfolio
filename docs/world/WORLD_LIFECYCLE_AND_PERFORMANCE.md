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

`app/arrival-lab/arrival-render.ts` leaves light membership with Three and the
subsystems that own the lights. Do not mask lights by camera frustum: M8 reproduced
camera-dependent shader variants and multi-second render-submission stalls with
that M1 optimization. Finite light ranges still bound their illumination. The main
pass from Horizon traverses visible meshes to skip qualifying mainland details projected under
two pixels. Authored silhouette meshes (marked `arrivalSilhouette`), instanced and skinned
meshes remain outside that rule.
The renderer restores layers after each main pass. Portal cameras retain their own
state. Stationary walking skips the explicit pre-collision scene matrix update. Both
worlds size the canvas and update the camera projection before the first frame.

M7 removed Loop District, its bridge and door render targets, the original SkyTube
and Grand Scenic Loop, Adriel’s whale journey, and Nataniel’s Universe. Print
Atelier opens from the Origin promenade at (-68, 1.65, 76). The Tidal Archive and
Abyssal Labyrinth retain their shared transition owner in `two-secrets.ts` and
skip its simulation when inactive. Horizon Express, Cloudbreaker, Sky Explorer,
the North and Israel thresholds, and Living Lagoon retain their existing owners.

Both worlds disable shadow rendering and automatic shadow updates. M8 removes
shadow lights' map configuration, cast/receive flags and camera-following shadow
projection, while preserving the lights and authored surfaces. Weather, edits,
mechanisms and portal views no longer schedule shadow regeneration. Preserve the
existing one-renderer ownership and opt-in diagnostics.

## Historical M1 portal performance evidence

The post-Keter spike was traced to rendering from Horizon Outpost in Original
Arrival Lab. The outgoing Tree of Life frame loop had already stopped, though
its WebGL context lacked explicit release. Arrival’s old wall-time outdoor
shadow scheduling could repeatedly regenerate shadows at low frame rates.
The portal performance milestone implemented render filtering (its light filtering
was subsequently removed in M8), simulation-based shadow scheduling,
pre-navigation loop stop and explicit context release described above.

Headless Chrome with SwiftShader recorded roughly 3,240 draw calls at the
Horizon threshold before M1 and 1,527 afterward, about a 53% reduction in that
sample. A final repeated portal run observed one canvas and four outgoing
context releases across four transitions. These are historical software-rendered
observations. Physical desktop and mobile GPU performance remain unverified.

## M7 performance evidence

Matched local production previews used Chrome at 800 × 500 CSS pixels, DPR 1,
with ANGLE/Vulkan on Intel UHD Graphics 620. In the last four complete stationary
Arrival windows, the median window averaged about 42 ms per callback before M7
and 33 ms afterward. Handler CPU fell from about 18 to 12 ms and median hardware
GPU timer samples from the latter half fell from 15.8 to 14.4 ms. Render counters
averaged about 624 to 619 draws and 291,137 to 241,008 triangles per handler.
There was one main render per handler and no offscreen aperture pass at spawn.
These totals include shadow work when submitted by Three during a render.
The local pre-M7 build and the final M7 build both stalled for seconds at cold
entry. A final warm renderer, one resolution and one driver do not establish
recovery on the reported production device.

At the Horizon threshold, the warm median GPU sample fell from 35.5 to 26.4 ms
and the median window fell from roughly 1,542 to 1,335 draws. Warm callback
intervals were roughly 72 and 71 ms. The reduced submission had little effect on
measured threshold FPS. Cold threshold samples used the driver cache and are
unsuitable for comparing startup.


The Tree of Life repeat in reverse build order measured roughly 18.5 ms,
54 FPS, 1,427 draws, and 157,672 triangles for both builds at Malkhut.
The first matched Tree run was slower after M7. The repeat did not reproduce
the slowdown. End-to-end timing is sensitive to the test conditions.

The first two Arrival frames linked 32 programs before M7 and 20 afterward.
Synchronous link calls are brief because the driver can defer work. Render
submission may include compilation, resource upload, and driver waits.
Further work should trace those waits with cold and warm runs held apart.
Historical M1, M2 and M4 evidence captures individual milestone conditions.
The matched M7 comparison uses the workspace build from immediately before
the cleanup and a final M7 production build.

## M8 regression investigation

The independent pre-sequence and M1 source builds reproduce a tradeoff hidden by
stationary counters: M1 reduces stationary GPU work, but camera-dependent light
counts select new Three shader programs during rotation. A controlled M7 bypass
removed the multi-second rotation stalls while increasing GPU lighting cost.
M8 removes only that light filter; Horizon detail filtering, M7 removals, world lifecycle and Lightstream/input
ownership remain in place. The approved M8 addendum separately removes dynamic
shadow rendering and its update scheduling.
See [M8 measurements and limitations](M8_PERFORMANCE_INVESTIGATION.md). Warm
fullscreen frame rate and production-device recovery require their own evidence;
removing shader stalls is not a claim of 60 FPS.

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

## M6.1 playground ownership

The House of Harmony owns a `createPlayground` equipment adapter. Its update
runs inside the existing Tree frame only. Activity translation excludes ordinary
walking/jumping and boarding, while the existing look controller keeps camera
orientation and desktop/touch input. Overlays, recovery and focus loss release
activity ownership; explicit interaction has priority while attached. Carrying a creation, domestic item, Dune or family passenger prevents equipment entry. See the [Living World integration and
validation](M4_LIVING_WORLD.md#m61-interactive-outdoor-playground).

Inactive equipment has an immediate-return update; vacated swings run only a
finite settling job, reset immediately off Tiferet. Lengths, geometry, instance
matrices and collision bounds are prepared at construction. The adapter owns
and disposes its buffers, materials, texture and instances once through house
teardown. House collision/support arrays retain their established owner. No
light, shadow map, renderer, animation loop or new physics system is introduced.
