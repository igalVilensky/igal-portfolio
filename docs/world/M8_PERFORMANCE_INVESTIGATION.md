# M8 — Performance regression investigation and shadow simplification

M8 fixes a confirmed camera-rotation regression and removes dynamic shadows under
explicit user approval. **It does not establish playable fullscreen performance
on the reported production device.** GPU and scene-submission costs remain high.
No Git commands, deployments, dependency changes, new attractions, content
removals, streaming framework or global DPR/antialiasing reduction were made.

## Evidence and measurement conditions

The source of all seven requested revisions was independently downloaded through
read-only GitHub source archives into `/tmp/m8-sources` and rebuilt. Historical
reports were not used as substitutes for these builds. Disposable copies expose
profiling access and factory timers; the working application does not expose
that temporary API. The installed dependency tree was reused. The pre-sequence
and M1 lockfiles differ from later lockfiles, but their locked Three 0.186.1,
Nuxt 4.0.3, Vue 3.5.19, Nitro 2.12.4 and Vite 7.1.3 versions match. These are
normalized local source comparisons, not reconstructions of hosted deployments.

Chrome 159.0.8154.58 used hardware WebGL2 on Intel UHD Graphics 620 (WHL GT2),
ANGLE/Vulkan 1.4.318 and Mesa 25.2.8. This was **not SwiftShader**. Chrome reported
Vulkan enabled, WebGL `enabled_readback`, and software GPU compositing in the
headless benchmark. The presentation path therefore differs from an ordinary
onscreen browser. Hardware GPU timer queries were available. Browser/driver
shader caches and other workstation processes were not controlled; the machine
had substantial swap usage. There were no concurrent project builds during the
shadow comparisons. Short CPU test runs overlapped part of the resolution sweep.

The physical primary display is 1920 × 1080; a dedicated X11 browser reported an
actual 1920 × 937 viewport and DPR 1. That viewport was reproduced in headless
Chrome, alongside 1366 × 768 and historical 800 × 500, all at DPR 1. Corresponding
drawing buffers match those CSS dimensions. Arrival antialiasing stayed enabled;
Tree desktop antialiasing stayed enabled. Original Arrival uses a 1536-square
primary map, plus local 1024-square gallery and alternate-world maps; Tree high
quality uses 1024-square global and local maps. M8's final build allocates none.
No physical phone, high-DPR production device or hosted deployment was verified.

[Machine-readable measurements](M8_PERFORMANCE_MEASUREMENTS.json) contain frame
median/P95/max, handler and submission costs, positive GPU samples, long tasks,
program growth, active-light counts, matrices, shadow regeneration, render
counters, resource counts and available diagnostic phase/collision summaries.
Frame intervals are recomputed between rendering callbacks, excluding unrelated
RAF callbacks. Submission time includes driver waits and is not pure CPU work.
CPU instrumentation adds overhead. GPU samples are asynchronous. Cold entry means
a new document/renderer, **not an empty driver shader cache**. The first render
is not fully covered by every injected RAF wrapper; initial long tasks and
application phase reports must be read with that limitation. Reported P95 values
from very short/stalled windows are descriptive, not stable estimates.

## Historical regression boundary

| Revision | Stationary median / P95 ms, 800 × 500 | Repeat-rotation P95 ms | New programs linked in repeat window |
| --- | ---: | ---: | ---: |
| `3a451391d2142855db52b6006ca2d6b5ea17af0a` — before sequence | 50.0 / 66.8 | 66.6 | 0 |
| `f0099e130aaf00d4a205f3b4df9ac5e1f3eba48e` — M1 | 33.3 / 50.0 | 4033.2 | 45 |
| `eab919328084d5025e0548317ce3df4eae8025f2` — migration | 33.3 / 50.0 | 950.0 | 53 |
| `4ffbb21634243f49a3e478b95b60c7dfcd04c8f9` — M2 | 33.4 / 83.4 | 599.9 | 57 |
| `f5b8c4fea33abbd61b72a508445d95b60e06c72d` — M3 | 33.4 / 50.0 on restart | renderer stopped responding | unavailable |
| `88f0c05ead3b717ab2be73689dcbef4017aa4562` — M4 | 50.0 / 66.7 on restart | not completed after browser failure | unavailable |
| `ffb085f02efe1329f33a1a5aafbd06d46dd1a172` — M7 | 50.0 / 83.3 on restart | 1033.3 in separate matched run | 44 |

Every revision has actual entry, stationary, walking and Horizon portal-view
samples. Historical walking after rotation did not reset the pose, so those
walking windows are **not a matched trajectory comparison**. The final resolution
sweep resets position and look before walking. Rotation used the same timer-based
input commands, but stalls prevented filtered builds from completing the same
angular coverage; a later time window is not necessarily a fully warmed sweep.
One migration Horizon window also overlapped screenshot capture and is unsuitable
for ranking. M3's first process became unresponsive for several minutes; a fresh
browser completed M3/M4/M7 stationary/walking/Horizon checks. The evidence supports
the M1 regression boundary, not a precise speed ranking of all later milestones.

M1 introduced camera-frustum light masking. Visible point-light counts changed
with orientation, and Three selected shader variants keyed by those counts.
For example, the M1 rotation window used 20–28 point lights with one spotlight;
pre-sequence rendering retained 39 point lights and one spotlight. Direct M7
experiments saw render submission stall for 7.16–8.28 seconds while linking new
programs. Indexed collection in M7 reduced collection overhead but did not remove
this program-variant problem. Cache growth reached hundreds of programs.

## Isolated correction: stable authored light membership

`arrival-render.ts` no longer masks local lights by camera frustum. Authored
visibility and finite light ranges remain authoritative. Portal rendering retains
its existing owner. The Horizon detail filter remains, with the same exclusions
expressed as `arrivalSilhouette` metadata after shadow flags are removed.

| Viewport | M7 repeat-rotation P95 frame / CPU ms | Light-filter correction P95 frame / CPU ms | New links, M7 → correction |
| --- | ---: | ---: | ---: |
| 800 × 500 | 1033.3 / 2023.7 | 66.8 / 35.3 | 44 → 0 |
| 1366 × 768 | 2383.2 / 2320.9 | 149.9 / 75.9 | 84 → 4 |
| 1920 × 937 | 299.9 / 254.8 | 150.1 / 50.0 | 148 → 2 |

This correction trades lower tail latency for more GPU lighting work. It does
**not** improve every median: stationary 1920 × 937 GPU time increased from about
61.6 to 83.3 ms in this run; median frame interval increased from 116.7 to about
150 ms. New programs from newly visible materials/loaded assets can still occur.
The correction removes orientation-dependent light-count churn, not all shader
creation. It is not evidence that fullscreen rendering is now fast enough.

## Separately authorized shadow simplification

The original global Tree sun used a camera-following, texel-snapped 130-unit
shadow region. Approaching Tiferet changes which house surfaces fall inside it,
explaining a source of proximity-dependent darkening. The complete workload also
includes the warm House spotlight and Studio's local directional light; the
terrarium retains its separate non-shadow spotlight. Arrival has primary sunlight,
works-gallery spotlight, coastal sunlight and Arctic-house point-light shadows.

M8 disables shadow rendering and automatic updates at both renderer owners,
removes camera-following shadow projection, shadow resolutions/configuration,
local shadow-light flags, mesh cast/receive flags and obsolete invalidations.
Sunlight direction, color management, exposure, materials, texture maps, lamp
colors/intensities and Studio's existing local-sun animation are retained.
The old `shadows:true` developer configuration is rejected; it is no longer a
preset option. Generic portal state restoration still preserves borrowed state,
but no world or portal schedules shadow work.

Controlled on/off comparisons use the light-filter-corrected build, equivalent
poses, 1366 × 768/DPR 1, and material invalidation when changing shader variants.
Screenshots freeze simulation at the same pose/time before switching shadows.
All seven comparison views returned WebGL error 0.

| Location | Median frame ms, on → off | Median handler ms, on → off | Median GPU ms, on → off | Median draws, on → off |
| --- | ---: | ---: | ---: | ---: |
| Malkhut | 33.3 → 33.3 | 12.7 → 11.6 | 6.31 → 6.30 | 1427 → 1427 |
| Tiferet approach | 66.7 → 66.6 | 30.65 → 24.0 | 27.94 → 25.33 | 5336 → 2528 |
| Tiferet exterior | 100.0 → 83.3 | 40.5 → 25.9 | 46.24 → 40.15 | 5075 → 2123 |
| House interior | 166.6 → 100.1 | 81.7 → 42.6 | 58.97 → 50.82 | 4278 → 1326 |
| Creation Studio | 33.4 → 33.4 | 9.2 → 7.95 | 17.25 → 16.01 | 535 → 157 |
| Horizon mainland | 133.3 → 116.6 | 58.1 → 41.5 | 52.61 → 51.92 | 1343 → 1343 |

Arrival's first shadow-off window contained only one 9.23-second shader-creation
frame and cannot support a warm comparison. Horizon off also included a
3.18-second initial shader stall. These cold transitions are retained in the
measurement file, not hidden by reporting only draw savings. Warm follow-up and
final-source verification are recorded below when available.

The House's handler cost fell about 48%; its median frame interval fell about
40%. Malkhut and Studio did not gain median FPS despite lower work elsewhere.
The largest proven shadow saving is House render submission, not a universal
GPU speedup. Inspected screenshots retain wood grain, warm colors, glazing and
architecture. The shadowless interior is brighter and readable; no compensating
exposure/material changes were needed.

Temporary matched screenshots:

- House interior: `/tmp/m8-house-interior-shadows.png`, `/tmp/m8-house-interior-no-shadows.png`.
- Exterior and approach: `/tmp/m8-tiferet-exterior-{shadows,no-shadows}.png`, `/tmp/m8-tiferet-approach-{shadows,no-shadows}.png`.
- Studio, Malkhut, Arrival, Horizon: corresponding `/tmp/m8-<location>-{shadows,no-shadows}.png` pairs.

## Cold initialization, matrices and inactive work

Arrival eagerly creates the architecture, three isolated activity destinations,
galleries, living spaces, transport, weather and secrets before starting its loop.
The activity owner hides Creation Studio, Print Atelier and Lagoon after their
construction; secrets and threshold destinations are also constructed before
being visited. Hidden roots still participate in ordinary matrix traversal.

An exploratory, build-contended factory sample measured about 1.4–2.1 seconds of
construction: secrets 259–341 ms, Cloudbreaker 148–219 ms, living quarters
117–185 ms, Lagoon 115–121 ms, architecture 119–153 ms, works 86–123 ms, richness
90–111 ms, and Little Explorer 60–102 ms. These are mixed JavaScript/geometry/
material/canvas costs, not independent pure-stage estimates. The dedicated cold
profile below separates supported constructor/canvas/matrix/bounds timers;
GPU submission still combines compilation, uploads and driver waits.

M7's stationary 800 × 500 phase reports averaged about 2.26 ms of matrix work,
1.25 ms NPC work, 0.61 ms interaction work and 11.06 ms submission excluding the
nested matrix phase. At 1920 × 937, corresponding phase averages were about
3.75, 5.24, 2.59 and 24.89 ms. These window summaries include diagnostic overhead
and can straddle sample boundaries. Collision work includes NPC owners, not just
the visitor: even stationary windows contain family collision queries. Its total
cost is materially smaller than submission/GPU work in these samples.

Arrival explicitly updates the whole scene before normal walking and flight;
Three updates it again during rendering. Static and hidden descendants are
traversed too. Moving wall panels, doors, transport and dynamic collider bounds
make indiscriminate freezing unsafe. M7 already skips the explicit update when
stationary. M8 makes no unmeasured collision/matrix rewrite.

Only four Arrival zones are registered: Studio, Print, Lagoon and Horizon. The
manager owns classification, not visibility/construction/collision; its generic
`schedule` has no production consumer. Lagoon uses its own analytic presentation
throttle and isolated-loop owner; Sky Weaver uses the Horizon tier. Galleries,
family, living quarters, intelligence, transport, weather and raycasts primarily
use their own gates. Works' gallery continues animation; works' matrix stops
when unchanged; Sunlit Tales has a distance gate; weather advances authoritative
time even when its presentation is inactive. The secrets owner skips inactive
simulation. Interaction picking is sampled around 10 Hz; collision uses a static
grid plus current dynamic bounds. No authoritative time or persistence was
changed to manufacture lower CPU counters.

Tree detail groups hide dormant islands, while retaining silhouettes/navigation.
Dune returns early off Tiferet unless held; family/Mango have inactive gates;
Studio returns early away from its island unless printing/free objects require
work. Domestic presentation and basketball bookkeeping still execute elsewhere.
Station-label projection and interaction targeting remain per-frame; marker
writes compare old/new values. Lightstream ownership and automatic crossing
isolation are unchanged. These are audit findings, not claims that every inactive
module is free. No further speculative throttling was added.

## Horizon and remaining bottlenecks

Historical portal-entry views face station structures. M8 additionally measures
an explicitly mainland-facing view; they must not be conflated. The mainland
retains roughly 1343 median submissions in the 1366 × 768 comparison. Removing
shadows does not remove most of that main-pass submission or GPU cost. The
projected-detail traversal still tests visible mesh bounds, ignores instanced/
skinned and authored silhouette meshes, and masks only details below two pixels
beyond 500 units. No retained building/attraction was removed or substituted.

Measured remaining priorities:

1. GPU workload at realistic resolutions: tens of milliseconds even without
   shadows; full-size Arrival is markedly slower than the 800 × 500 comparison.
   Keeping all authored lights fixes shader churn but increases that workload.
2. House and Horizon main-pass submission: approximately 1326 and 1343 draws in
   the shadow-off samples, with substantial handler time remaining.
3. Cold shader compilation/driver synchronization: multi-second first variants
   remain possible. Shader link call duration alone is insufficient attribution.
4. Matrix traversal, NPC/interaction CPU and eager construction: measurable, but
   smaller than the dominant render costs in these runs.

Proposals requiring a separate approved milestone: a stable bounded local-light
representation; owner-scoped static batching; carefully validated distant zone/
landmark representations; lazy construction of existing isolated destinations.
The hidden activity roots alone could defer some cold CPU construction, but
collision arrays, locale/theme initialization, registration, persistence and
resource disposal currently assume eager ownership. No new streaming framework
or large LOD replacement is implemented. No AA/DPR/default quality change is
approved by this report.

## Verification and limitations

The light-filter-only build passed automatic Lightstream travel in both
directions, walking immediately on arrival, Pointer Lock retention/recovery,
arrival-platform reverse-boarding protection and four portal crossings. One
canvas remained after each crossing, with four context releases/losses across
five created contexts. Rendering remained active during automatic flights.
Final shadowless-build checks are recorded below; these earlier checks do not
substitute for them.

Local compiled API checks returned 400 for an empty question and successful
**local deterministic** technology answers in English, German and Russian.
`groqChat` returned the expected missing-server-key error. No live Groq response
was verified and no credential was loaded for this investigation.

The original climate test omitted `sky.dispose()` before expecting three shared
lights. Its corrected test now verifies the owned root while active, disposes it,
and verifies the exact shared-light array remains. The Tree paving test is a real
published-baseline footprint conflict: samples of a station approach lie inside
the wood-chip bed. It remains failing; no playground geometry/assertion was
weakened. Intelligence and spatial-integrity failures remain. An additional Mango
integration expectation (`resting`) failed before M8 changes and on repeat;
its source is identical to published M7 and remains outside this correction.

Locale consistency passed. The public-copy localization audit still fails on
existing untranslated template strings. Production builds passed before and
after the light-filter correction; final shadowless build/test results follow.
No exhaustive retained-attraction playthrough, physical mobile check, production
deployment check or production-device recovery claim is made.
