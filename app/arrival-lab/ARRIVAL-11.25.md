# Arrival 11.25 review handoff

This is a historical milestone record. In M7 the Print Atelier entrance moved to
the Origin promenade at (-68, 1.65, 76) when Loop District was removed.


The three existing activities now have separate retained scene roots, local collision arrays and a single mutually exclusive owner in `activity-environments.ts`. No renderer or animation loop was added. The existing Print panel preview renderer is unchanged.

## Physical entrances

Coordinates are world metres (X, eye Y, Z). Map selection guides walking to the entrance and does not activate the interior.

- Creation Studio: **(-82, 1.65, 62)**, western Origin promenade. A 48 × 40 metre workshop with a 14 metre structural ceiling, bronze ribs, a grid floor and dedicated lighting.
- Print Atelier: **(267, 1.65, 65)**, adjoining the eastern house beside the Loop District plaza. This is the neighboring island reached over the eastern footbridge, with the Impossible House and unusual doors.
- Living Lagoon: **(-120, 1.65, 62)**, the existing western bridge. The original aquarium reef and dry observation passage remain in their own environment.

The outdoor lagoon basin, aquatic props, construction grid, construction station and yard decoration no longer render outdoors. The former Print Lab pavilion is isolated too. A continuous dry terrace and simple paving retain the western approaches and former activity footprints. The star foundation and other destinations are unchanged.

## Lifecycle and performance behavior

Entry rejects conflicting traversal, flight, swimming, jumping and legacy isolated worlds. A brief fade masks the switch. The owner snapshots scene-child visibility, fog, background, camera position and orientation. It reveals one activity root. Return restores the snapshot and resets the existing swimming, jump and look controllers. Local movement handles walking, construction support, and lagoon swimming without running outdoor collision queries.

The shared animation loop branches before the outdoor pipeline. While inside, legacy portal visibility writers, transport presentation, NPCs, climate, installations and outdoor collisions do not update. Outside, aquarium simulation and printer animation do not run. The existing activity registry reports interior zones as DORMANT outdoors, the selected interior as FULL inside, and unrelated zones as ISOLATED. Ordinary outdoor walking retains normal island activity tiers.

World clocks and transports pause while visiting these destinations and resume from retained state. Print jobs pause outside the atelier and resume on return. Resources remain allocated between visits to preserve state; they are disposed on component teardown. This reduces inactive rendering/simulation work, not startup allocation or retained GPU memory. No FPS improvement has been measured.

## Persistence and controls

Builder coordinates, placement bounds, the version-1 format and `arrival-creation-yard-v1` are unchanged. The workshop surrounds those coordinates, so no migration or automatic rewrite is needed. All builder tools and keyboard/pointer handlers remain in place, including selection, moving, rotation, color, delete, undo and reset.

Print designs and collection use the unchanged `arrival-print-lab-v1` key. The existing options, preview, six-second printing feedback and display remain. Carrying stays within the atelier. Leaving explicitly returns a held object to its pickup transform; the UI explains this. Placed toy transforms retain the existing session behavior: they are not saved across reloads, and rebuilding the display after another print restores its numbered positions. No new placement persistence is claimed.

Living Lagoon uses the existing fish, rays, sharks, vegetation, reef geometry and swimming model. Its dry passage is still walking space. Abyssal Labyrinth and the subterranean destinations retain their existing modules and lifecycle.

## Validation and review

No browser, screenshot, video or profiling tools were used. Focused lifecycle tests cover activation, non-nesting ownership, visibility/atmosphere/pose restoration, entrance coordinates, retained construction data, print round-trips, carry cancellation, dry/swimming classification, disposal and activity tiers. Navigation tests construct the outdoor fixture without the relocated installations.

Manual review is required for architectural composition, entrance visibility, touch/Pointer Lock editing, loading existing saved constructions, all print options and carry placement, dry tunnel ramps and swim/beach transitions, repeated returns, and the existing rides/secret doors. Check the restored terrace and coaster supports visually. The new spaces are retained isolated environments sharing authored coordinates, rather than independently loaded assets.

## Changed files

- `ArrivalChamber.client.vue`: entry/return UI, traversal and shared-frame integration.
- `activity-environments.ts`: entrance geometry, studio architecture, local collision and exclusive lifecycle.
- `creation-yard.ts`, `print-lab.ts`, `lagoon.ts`: expose/reparent existing activity roots, separate ownership, remove outdoor-only decoration, retain original functions and content.
- `world-activity.ts`: explicit retained-interior activity tiers.
- `spaces.ts`, `world-map.ts`, `map-travel.ts`: entrance metadata, reciprocal connections and walkable terrace routes.
- `lagoon-copy.ts`, `arrival.css`: studio naming, localized directions and transition fade.
- `activity-environments.test.mjs`, `world-activity.test.mjs`: lifecycle, persistence, carry and activity ownership tests.
- `navigation.test.mjs`, `horizon.test.mjs`, `lagoon-builder.test.mjs`, `loop-district.test.mjs`: update relocated geography and fixtures; repair missing Loop District fixture dependencies.
- `ARRIVAL-11.25.md`: this handoff.

Validation: all eight focused test files passed together (lifecycle, navigation, Horizon, world activity, Loop District, lagoon/builder, printing, two secrets). Targeted TypeScript checks and production Nuxt build passed. `git diff --check` passed. Browser/gameplay validation remains with the user.
