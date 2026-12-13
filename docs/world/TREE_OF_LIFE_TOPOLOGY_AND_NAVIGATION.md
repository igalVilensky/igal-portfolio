# M3.1 — Tree of Life topology and navigation

## M7 passenger controls

Lightstream travel follows the route centerline automatically. The passenger
camera follows the tangent and levels toward the destination before handing the
focused canvas back to walking. Existing Pointer Lock stays held during travel
when the browser permits it. If lock is lost, the next desktop canvas click
requests it from that gesture and consumes the click. Boarding eligibility stays
disarmed until the player walks outside the arrival platform. Re-entering the
platform enables normal deliberate boarding. Walking WASD, sprint, drag look,
arrow look and touch controls use the shared walking controller.


## Maintenance contract

`app/arrival-lab/tree/topology.ts` owns the 22 Ari definitions and derived
geometry. Rendering, boarding, labels and atlas use the registry. Keep Hebrew
letters internal and retain fixed landmark positions when changing station
fans. Eligible stations own E before carried-creation placement. Family passengers must be put down before boarding (M9 removes basketball). Switch locale through Nuxt i18n and the
stable Inner World page key so the scene stays mounted.
## Historical reference and verification limits

The implemented mapping was transcribed directly from Jerome M. Levi,
“Structuralism and Kabbalah: Sciences of Mysticism or Mystifications of Science?”,
*Anthropological Quarterly* 82(4), 2009, Figure 2, printed p.959 (PDF page 32
in the author-uploaded 57-page copy), DOI 10.1353/anq.0.0091.
[Inspected PDF](https://contravex.com/wp-content/uploads/2024/04/Levi-Strauss-Structuralism-and-Kabbalah.pdf#page=32).
The caption identifies the AriZal and credits **Cooper 1997:87**, not Kaplan.
All 22 proposed endpoint/letter assignments match this inspected Ari diagram.
This verifies the selected modern diagram, not independent historical authorship
by Isaac Luria. No Hermetic edge list or Da'at island was substituted.

Kaplan verification is **qualified**: the accessible published reproduction in
Leslie Atzmon, “A visual analysis of anthropomorphism in the Kabbalah”, Figure 2,
credits Aryeh Kaplan, *Sefer Yetzirah* (1993), p.30, with publisher permission.
[Figure and provenance](https://www.academia.edu/figures/1502554/figure-2-the-sephirotic-diagram-from-aryeh-kaplan-sefer).
That image was inspected directly. Its endpoint graph agrees, but its double-letter
assignments differ (for example, Chokhmah–Chesed is Kaf there, versus Bet in Levi).
It must not be silently presented as the same letter mapping. The English revised
edition's accessible text refers to a Tree in Figure 1, p.24; attempts to retrieve
the complete scan failed. The accessible Spanish publisher sample stops before
the relevant diagram. Consequently this milestone does **not** claim direct
verification of the exact requested Kaplan Ari plate. Levi's explicitly attributed
Ari diagram is the verified basis for the implemented letters; reconciling the
original Kaplan Ari and Gra plates against a complete edition remains a source
verification limitation. The preliminary user table alone was not treated as evidence.

## Audit and previous problems

M1 and M2 were read before changes. The active world is
`app/arrival-lab/tree/TreePreview.client.vue`, separate from the legacy Arrival Lab.
It used eleven undirected paths, all a subset of the selected 22. Rendering,
boarding and atlas already imported `topology.ts`; there was no second active
hardcoded atlas edge list. Island `connections` and `stations` were derived data,
not separate authored topology. The old route list lacked letter metadata and
half the required connections. The old projected label hardcoded “Lightstream ·”
in every language; the interaction prompt added a translated travel prefix.

Discovery has no activity prerequisites: a completed physical journey discovers
only its destination. Atlas requires prior discovery; busy/unready travel is
rejected. Legacy Arrival Lab graphs and the inhabitants' house walking graph are
separate systems and were not repurposed as world topology.

The landmark solver depended on station count/directions. Expanding the station
fan would relocate the house and several architectural courts. Existing landmark
coordinates were captured before the change and made explicit in `architecture.ts`.
Decorations continue to reserve corridors using the current station fan.

M2 preserved a held creation's mesh across current-island changes but had not
browser-tested live Lightstream carrying. Audit found that `studio.act()` consumed
E to place a held creation before station boarding. Eligible stations now receive
E first; basketball's specialized ownership still blocks boarding while held.

## Complete registry

IDs preserve the original eleven route IDs. Ordering of endpoints is identity,
not travel direction. Letters are internal metadata only.

| Stable ID | Endpoints | Letter | Name | Category |
| --- | --- | --- | --- | --- |
| `malkhut-yesod` | malkhut ↔ yesod | ת | Tav | double |
| `yesod-hod` | yesod ↔ hod | ל | Lamed | simple |
| `yesod-netzach` | yesod ↔ netzach | נ | Nun | simple |
| `hod-tiferet` | hod ↔ tiferet | ס | Samekh | simple |
| `netzach-tiferet` | netzach ↔ tiferet | י | Yod | simple |
| `tiferet-chesed` | tiferet ↔ chesed | ח | Chet | simple |
| `tiferet-gevurah` | tiferet ↔ gevurah | צ | Tzadi | simple |
| `chesed-chokhmah` | chesed ↔ chokhmah | ב | Bet | double |
| `gevurah-binah` | gevurah ↔ binah | ג | Gimel | double |
| `chokhmah-keter` | chokhmah ↔ keter | ה | Heh | simple |
| `binah-keter` | binah ↔ keter | ו | Vav | simple |
| `chokhmah-binah` | chokhmah ↔ binah | ש | Shin | mother |
| `chesed-gevurah` | chesed ↔ gevurah | א | Alef | mother |
| `netzach-hod` | netzach ↔ hod | מ | Mem | mother |
| `keter-tiferet` | keter ↔ tiferet | ד | Dalet | double |
| `chesed-netzach` | chesed ↔ netzach | כ | Kaf | double |
| `gevurah-hod` | gevurah ↔ hod | פ | Peh | double |
| `tiferet-yesod` | tiferet ↔ yesod | ר | Resh | double |
| `chokhmah-gevurah` | chokhmah ↔ gevurah | ז | Zayin | simple |
| `chokhmah-tiferet` | chokhmah ↔ tiferet | ט | Tet | simple |
| `binah-chesed` | binah ↔ chesed | ק | Kuf | simple |
| `binah-tiferet` | binah ↔ tiferet | ע | Ayin | simple |

## Registry and geometry architecture

`PathDefinition` and `paths` in `tree/topology.ts` are the sole authored registry.
Each definition owns a stable ID, two typed island IDs, Hebrew letter/name/category,
station angle controls, and an optional future `effect.preset`. `routes` derives the
straight curve, length, flight profile, duration, start/end points and island station indexes.
Physical tubes, portals, navigation availability, destination labels, world detail
neighbors and atlas SVG lines all consume these routes. `destinationFor` and
`destinationLabel` resolve destination metadata from the same endpoints.

The ten island positions, radii, ground shape, original spawns and original eleven
route IDs are preserved. No new renderer, world loop, material effect, particle,
sound or camera sequence was introduced. Existing tube/ribbon materials and
resource disposal remain in `lightstream.ts`/`world.ts`.

Endpoints default to 70% of island radius along the direction to the other island.
Per-path `fromAngle`/`toAngle` overrides retain the safe upper station fan and the
west Tiferet station that avoids the house. M3.4 preserves those station positions
and connects each pair with one `LineCurve3`. There are no lift/bend controls or
overpasses. Portal planes follow the actual chord tangent. Intersections are
intentional and have no triggers: boarding examines only stations on the current
island, within three units, after movement/modal/passenger eligibility checks.
Passengers never transfer routes at a crossing. Buildings and gameplay positions
remain fixed. Tests check straight geometry, station separation, unrelated terrain,
walkable passenger corridors, and independent intersecting routes.

M3.4 replaces quintic travel easing with the analytic integral of smoothstep
velocity ramps and a constant cruise. `flightProfile` derives distance-dependent
speed, ramp duration and total duration; `travelProgress` supplies the exact
physical coordinate to passenger and effect code. `progress` remains the camera
handoff easing function. See `LIGHT_JOURNEY_VISUALS.md` for current tuning.

## Bidirectional travel, discovery and carrying

The existing passenger reverses the selected curve for the opposite endpoint.
Straight distance and M3.4 velocity ramps drive translation; camera heading,
relative free look, reduced-motion slowdown and ownership release remain intact. Only explicit non-repeat E or touch
interaction starts a journey; proximity does not automatically start travel.
An active passenger rejects duplicate starts. Arrival resets support, updates the
current island, persists only that arrival, synchronizes look and restores input.
Remaining near the arrival station can offer a return prompt but cannot auto-board.

All physical edges are available from either endpoint under existing readiness,
modal, airborne and ownership restrictions. There are no new activity gates or
mass unlocks. New direct edges naturally shorten discovery routes; this is consistent
with the existing arrival-based rule. Atlas fast travel remains limited to visited
islands and never discovers an intermediate or target island as a side effect.

TreePreview still owns exactly one `PhysicalObjectRegistry`. Studio creations
remain in its existing world-owned portable group. Boarding/arrival never release,
unload, reconstruct or duplicate a held creation. Safe placement, legacy migration
backup and persistence remain M2 behavior. Specialized basketball is not converted
into a general portable type. M2's simplified collision/throw limitations still
apply; true island destruction/streaming is not implemented.

## Atlas and localization

`TreeMap.vue` draws all 22 derived routes with its existing SVG, ten markers,
scroll/zoom layout, discovery states and fast-travel controls. Path letters remain
internal; marker captions now use only localized names rather than additional
Hebrew names. No atlas redesign was introduced.

Projected entrances and contextual travel actions use `destinationLabel` and show
only the localized destination. All three languages share the existing island
translations; there is no prefix string to translate or new localization store.

The compact globe/EN/DE/RU selector is in the existing navigation dock, using
`useI18n().setLocale`, existing `language.label` messages and Nuxt's configured
`prefix_except_default` routes and `i18n_redirected` cookie. The world page has a
constant `key:'inner-world'`, so localized route changes retain its mounted scene.
The selector suspends look while open, closes after selection, and returns focus
to the canvas. Native details, buttons, visible active state and Escape support
keep it usable with keyboard/touch. Changing locale does not invoke travel,
recovery, world initialization or object persistence resets. Studio's existing
locale callback updates its UI and printer display in place.

The existing opt-in `?visuals` API now permits diagnostic viewpoints on all valid
islands and provides `navigation()` state. These controls are absent by default;
viewpoints deliberately do not discover islands. No test-speed control is shipped.

## Future visuals

Future visual work can attach effect presets to the same path definitions and
consume the already authoritative curve and portal frames. Preserve stable IDs,
station eligibility, current passenger animation, discovery semantics and object
ownership. Read M1/M2 requirements before adopting any prototype. Hebrew metadata
must not become current player-facing text without a separately scoped decision.

## Modified files

- `AGENTS.md` — topology, interaction and locale lifecycle guidance.
- `app/arrival-lab/tree/topology.ts` — typed registry, all 22 paths, geometry, labels.
- `app/arrival-lab/tree/architecture.ts` — preserve original landmark footprints.
- `app/arrival-lab/tree/TreePreview.client.vue` — labels, language selector, station
  priority while carrying, opt-in navigation diagnostics.
- `app/arrival-lab/tree/TreeMap.vue` — localized marker captions, shared routes retained.
- `app/pages/arrival-lab-tree-preview.vue` — stable scene key across locale routes.
- `app/arrival-lab/tree/topology-navigation.test.mjs` — focused topology/navigation tests.
- This document — sources, architecture and actual validation evidence.

## Automated validation results

Final direct Node runs passed **110 tests across ten files**:

| Suite | Passed |
| --- | ---: |
| `topology-navigation.test.mjs` | 7 |
| `tree.test.mjs` | 20 |
| `physical-objects.test.mjs` | 4 |
| `integration.test.mjs` | 11 |
| `creation-studio/studio.test.mjs` | 19 |
| `harmony/home.test.mjs` | 16 |
| `harmony/activities.test.mjs` | 23 |
| `visual-foundation.test.mjs` | 3 |
| `keyboard-input.test.mjs` | 5 |
| `touch-input.test.mjs` | 2 |

The new suite checks the independently transcribed edge/letter mapping, ten
islands, 22 unique IDs/undirected edges, valid endpoints, no self-edges, connectivity,
3/7/12 categories, Malkhut's single edge, both destination directions in three
languages, 44 passenger journeys with a held registry identity, duplicate-start
rejection, discovery restrictions, atlas consumers, locale scene-key integration,
the actual interaction dispatch priority, station separation and 201 samples per
curve for tube clearance. The former M3.1 route-pair separation check is superseded by M3.4: stream
intersections are now intentional. Clearance checks target terrain and buildings,
not unrelated streams. These are sampled checks, not a continuous collision proof.

The existing tree suite also checks every station and its full approach walking
width, safe arrivals, true shared portal/tube frames, camera ownership, stairs and
resource disposal. Existing Studio/home/activity suites cover editor/printer,
persistence, placement, family/Mango and specialized basketball regressions.

A combined `node --test --test-concurrency=1` run reported an integration file
failure without individual assertion details; the final direct integration run
passed all 11 tests. During cleanup an intermediate edit removed a corridor helper
still used for decoration clearance; direct tests and TypeScript caught it, the
helper was restored, and the final tree/integration/type checks passed. Failed
intermediate runs are not counted as passes. The full repository suite was not
rerun; the six legacy failures documented in M1/M2 are not claimed fixed.

Scoped TypeScript validation passed with installed `tsc --noEmit --skipLibCheck
--moduleResolution bundler --module esnext --target es2022`, targeting topology,
boarding, passenger, world (including architecture/home dependencies), fast travel
and physical objects. Production Nuxt/Vite compilation checks the Vue SFCs.
A full Vue semantic typecheck was not performed: `vue-tsc` is not installed.
No dependencies were installed or changed.

## Browser evidence and limits

Headless Google Chrome used installed Three.js/WebGL2 with SwiftShader. The browser
rendered all 22 streams and destination-only labels. It then exercised these new
routes in both directions using actual E input and the existing interaction/
passenger/arrival pipeline:

- Horizontal: Chokhmah ↔ Binah.
- Vertical: Tiferet ↔ Yesod.
- Diagonal: Chokhmah ↔ Tiferet.

Diagnostic viewpoints positioned the visitor at the real endpoints. A temporary
browser-only harness accelerated animation-frame timestamps and suppressed
continuous software rendering during these six journeys; the production passenger,
world update, Studio update and input dispatch still ran. Therefore these are
browser integration checks of travel, **not** six real-time visual playthroughs.
The arrival scene was rendered and captured separately. Final travel results had
correct destinations, walking ownership restored and no auto-reboarding.

One validated Studio creation save was reconstructed by the existing adapter and
picked up through `studio.act()`. The exact same mesh UUID and held ID survived
all six journeys, with exactly one registry record throughout. Initial fixture
attempts were below/behind occluding surfaces and correctly failed pickup; only
the final visible exterior fixture is counted as a carrying pass. This was an
import/reconstruction fixture, not a newly printed browser model. Printing remains
covered by the existing Studio automated tests and earlier M2 browser evidence.

EN → DE → RU → EN through the real language menu preserved exact camera position
and quaternion, renderer identity, scene identity, current island, discovery set,
held ID and mesh. Localized pathnames and `i18n_redirected` cookie matched each
selection. This verifies retention rather than a save/restore reconstruction.
A placed creation retained its mesh during the initial non-carrying language run.
No final travel/session runtime exceptions, browser log errors or non-runnable
shader diagnostics were recorded. Earlier startup attempts while rebuilding had
server/favicon errors and were discarded before the completed validation sessions.

A 390×844, DPR 2 touch-emulated session retained the held ID and renderer during
Russian selection using CDP touch input. The first menu measurement exposed
below-screen placement; the source was corrected to open upward with 44px menu
buttons. The corrected menu was inspected in Chrome before the final production
confirmation below. Touch emulation does not establish physical-device input or
performance acceptance.

Not performed: all 44 directions as manual real-time browser journeys; continuous
visual inspection of every overpass, station and building threshold; exhaustive
Studio/home/NPC/Mango/basketball playthroughs; locale changes inside every editor
or gameplay substate; new reload/drop/throw combinations beyond existing M2 tests;
physical desktop/mobile GPU profiling or thermal testing. M1/M2's house draw-call
and software-rendering performance limitations remain. No hardware FPS claims are
made. Scene retention and tests reduce regression risk but do not establish
historical pixel parity or universal object-physics support.

Disposable PDFs, browser scripts, captures, profiles and logs were kept in `/tmp`.
No Git commands, deployment, dependency changes or prototype replacement occurred.

### Final production confirmation

Final `npm run build` passed, including 23 prerendered routes and Nitro output.
Existing Browserslist age, unrelated CSS syntax/minifier and chunk-size warnings
remain; this milestone did not edit the files generating those warnings.

The final compiled build was restarted and checked again at 390×844, DPR 2.
The language menu occupied CSS bounds `[130.53, 712]` to `[274.53, 768]`, entirely
inside the viewport; each language button measured 44×44 CSS pixels. The low
visual preset was selected. Captures of the menu and atlas were visually inspected.
The real atlas DOM contained **22 lines, ten island markers and five disabled
undiscovered markers** for the test profile's five discovered islands. No Hebrew
text appeared in the atlas. This final session recorded no runtime/browser log
errors and no non-runnable shader diagnostics. The final source correction was
verified from the compiled application, without a CSS injection.

## M3.1.1 — Flight camera orientation and journey experience

### Confirmed root cause

The previous `passenger.ts` read the correct travelled curve tangent, then set
`tangent.y=0`. Its look-at quaternion therefore followed only the horizontal
projection, even on M3.1's high arches. Free look was restricted to ±0.65 radians
yaw and ±0.35 radians pitch, and faded away during approach. The flight pointer
listener accepted drag displacement but did not handle pointer-locked movement.
These were camera issues; the route curves and passenger positions were correct.

### Implementation

`flightFrame()` uses the full signed tangent at the actual arc-length position.
Reverse travel negates the tangent as well as reversing curve progress. Heading is
unwrapped across the ±π seam. When the normalized tangent's horizontal magnitude
falls below 0.025, the previous heading is retained, preventing tiny horizontal
noise from choosing an arbitrary heading at the vertical pole. Zero/non-finite
directions have a finite heading-preserving fallback. Pitch comes from the full
vertical/horizontal direction. Euler angles only construct quaternions; neither
Euler interpolation nor a singular world-up look-at operation is used.

The base orientation uses exponential quaternion interpolation with a 2.5 radian/
second angular bound. The existing 0.9-second departure position blend also blends
the walking quaternion into this frame with the existing smooth quintic easing.
Default ascent, crest and descent views now follow the stream ahead. Position,
travel duration, easing, endpoint coordinates, route graph and arrival events are
unchanged.

Mouse/touch yaw is unrestricted, and relative pitch allows ±1.45 radians. Input
has its own exponential response and composes as a local quaternion after the
trajectory frame. There is no walking pitch clamp on the flight base and no
automatic mid-flight recentering. Players can turn behind, then drag back toward
the stream. A local look offset can intentionally tilt the apparent horizon when
looking sideways from a steep flight frame; the base has no authored bank/shake.

During the final 18% of the existing journey time, the complete camera view blends
to an upright, horizontal frame facing from the arrival station into the
destination island. This matters when a bent curve has an outward-facing final
tangent: flight follows the tangent, but standing faces the destination. It retains the player's yaw
choice while gently removing pitch/roll. Arrival therefore gives the existing
walking controller a level quaternion through the unchanged `syncLook()` handoff.
The camera does not snap to a new standing orientation after ownership release.
The existing explicit boarding/non-repeat input rules prevent automatic re-entry.

`TreePreview.client.vue` routes pointer-locked `movementX/Y` to the same passenger
look method used by desktop drag and touch drag. A single captured pointer ID
prevents secondary touches or unrelated pointer releases from changing a drag's
origin. Right-click does not start a flight drag. Existing controls, pointer-lock
ownership, traversal dispatch and object lifecycle remain in place.

### Modified files

- `app/arrival-lab/tree/passenger.ts`: trajectory frame, quaternion smoothing,
  relative free look and standing transition.
- `app/arrival-lab/tree/TreePreview.client.vue`: flight mouse/touch pointer handling.
- `app/arrival-lab/tree/passenger-camera.test.mjs`: six focused camera tests.
- This document: implementation and measured validation evidence.

No topology, stream geometry/materials, endpoint, light, atlas, locale, persistence,
Studio, physical-object framework or other gameplay source was changed.

### Automated and build validation

Direct Node runs passed **116 tests across eleven suites**: camera 6, topology/
navigation 7, tree 20, physical objects 4, gameplay integration 11, Studio 19,
house 16, activities 23, visual foundation 3, keyboard 5 and touch 2.

Camera tests cover all 44 travel directions, ascent/crest/descent tangent alignment,
no departure snap, bounded frame-to-frame transition, level/roll-free landing,
full backward/forward relative yaw, positive/negative relative pitch, exact and
noisy near-vertical tangents, finite degenerate-direction handling, reduced motion,
invalid delta times and several update rates. Existing tests verify unchanged
positions, durations/ownership, portals, discovery and carrying contracts.
The pointer-lock branch is also checked in the component source integration test.

Scoped installed TypeScript validation passed for `passenger.ts` and its imported
modules (`tsc --noEmit --skipLibCheck --moduleResolution bundler --module esnext
--target es2022`). Production `npm run build` passed, including 23 prerendered
routes and Nitro output. Existing Browserslist age, unrelated CSS/minifier and
chunk-size warnings remain. Full Vue semantic checking was not performed because
`vue-tsc` is not installed. No dependency changes were made.

### Actual rendered browser validation

This milestone used **normal-timing, fully rendered** Chrome/WebGL2 journeys,
not M3.1's accelerated/suppressed-rendering harness. The real world animation loop,
passenger, input dispatch, Studio carrying update and renderer ran on every frame;
no route durations, clock values, frame timestamps or travel steps were overridden.
CDP E input started travel from diagnostic endpoint viewpoints. Screenshots of
ascent, crest, descent and arrival were inspected, and camera forward vectors,
curve-tangent alignment, ownership and held-object identity were sampled.

The first production-browser pass completed these six journeys:

| Route | Both directions | Nominal duration per direction | Observed wall time |
| --- | --- | ---: | --- |
| Malkhut ↔ Yesod | Yes | 7.00 s | 36.1 s outward, 14.8 s return |
| Chokhmah ↔ Binah | Yes | 13.99 s | 34.3 s outward, 26.2 s return |
| Keter ↔ Tiferet | Yes | 26.95 s | 45.7 s outward, 30.4 s return |

Software rendering and the existing per-frame delta cap slow travel under load;
these wall times are not intended travel-duration changes or hardware benchmarks.
The first pass rendered 2,255 frames, averaging about 85.7 ms between render
completions over the entire session, including captures and input pauses.

Default ascent/crest/descent samples aligned closely with the signed curve tangent
(typically dot product >0.999 before the standing transition). Keter's steep ascent
had forward Y about +0.91, the crest about zero, and descent about −0.83.
Desktop mouse drags turned the view backward (tangent dot about −0.982), then
returned it forward (about +0.9999). Reverse Keter–Tiferet travel accepted real
CDP touch swipes at a mobile viewport and changed the relative view while travel
continued. Relative pitch was exercised by desktop vertical drag and touch drag.
Pointer-locked movement is implemented and source-tested; a real pointer-lock
flight session was not performed.

An exterior creation fixture was reconstructed through the existing validated
Studio save adapter and picked up normally. Its held ID, exact live scene mesh
and single registry record survived all six journeys and both free-look modes.
No alternate carrying framework or travel placeholder was introduced. The fixture
was imported rather than newly printed in this browser session; printer behavior
was covered by the 19 passing Studio tests.

The first rendered pass exposed an outward-facing standing view at Tiferet on the
bent central path. Only the standing target was refined to face into the destination
island. Automated camera tests then verified inward-facing default landings in
all 44 directions, and the final build repeated both high-arched journeys below.

Browser configuration: headless Chrome with SwiftShader, the existing opt-in low
quality preset and shadows disabled through the existing developer API. Desktop
CSS viewport was 640×400, touch viewport 390×640. A temporary backing-canvas DPR
of 0.5 reduced software-rendering cost for later journeys; every frame still
rendered. No source defaults, foundation settings or application assets were
changed for this profile. Captures/profiles/scripts/logs stayed under `/tmp`.
This establishes rendered camera behavior at a reduced software-rendering profile,
not default-quality performance or physical mobile-device comfort.

### Final rendered confirmation and remaining limits

After the standing-target refinement, the final production build repeated
Keter → Tiferet and Tiferet → Keter with every frame rendered and normal timing.
Observed wall times were 44.9 s and 32.5 s respectively. The session rendered
1,338 frames, averaging about 64.4 ms between render completions under this
software profile. These measurements include input/capture pauses.

The Tiferet landing forward vector was `[1, 0, 0]`, pointing from the west station
into the island rather than following the outward final tangent. The reverse
landing had forward Y exactly zero and retained the deliberate touch yaw offset.
All final approach and arrival captures were inspected. Both completed with
walking ownership, one registry record, and the exact same live held-creation
mesh. Real W key input after landing moved the player from approximately
`[0, 1.65, -961.5]` to `[-0.989, 1.65, -964.127]`; no new journey started and the
creation remained held. The final session repeated desktop backward/forward look
and mobile touch look successfully.

Both browser passes reported no non-runnable shader diagnostics and no application
runtime exceptions or browser resource errors. The final session's collected
exception list contained one **test-harness** localStorage SecurityError from
`about:blank`: a previously installed fixture-initialization script ran on that
opaque origin. It was outside the application page, was not an application
failure, and no such script ships in the repository. The initial local server
attempt also found port 3000 occupied; completed validation used an isolated
server on port 3101 without stopping the existing service.

Limits: six representative journeys plus the two final high-path repeats were
rendered, not all 44 directions as browser journeys. Nearly vertical synthetic
curves, invalid deltas and frame partitioning were automated tests, not new world
geometry or rendered routes. Desktop drag and touch-emulated free look were
browser-tested; pointer-lock flight remains source-tested only. No physical phone,
GPU/thermal profiling, default-quality hardware benchmark, headset comfort test or
full human playthrough was performed. Low-resolution SwiftShader captures cannot
establish production FPS or motion-comfort approval. M1/M2 performance limitations
remain, as do the previously documented unrelated legacy suite failures; the full
repository suite was not rerun. No screenshots, recordings, diagnostic logs or
other disposable files were added to the repository. No Git operations occurred.

## M3.4 straight-route validation

The full topology/metadata, all 44 passenger journeys with held identity, station
eligibility, discovery/localization and camera tests were repeated for straight
routes. Existing station coordinates and landmarks are preserved. The world suite
samples 401 positions per route with center and ±0.5-unit horizontal probes against
fixed world building collisions. Browser checks and limitations are recorded in
the M3.4 section of `LIGHT_JOURNEY_VISUALS.md`. Historical M3.1/M3.1.1 browser
evidence above concerns the previous arched geometry and is not current acceptance.
