import * as T from 'three';

export type ActivityTier = 'FULL' | 'REDUCED' | 'DORMANT' | 'ISOLATED';
export interface WorldZone {
  id: string;
  bounds: T.Box3;
  /** Informational only: the module retains visibility and collision ownership. */
  roots?: readonly T.Object3D[];
  fullDistance?: number;
  exitMargin?: number;
  persistent?: boolean;
  required?: () => boolean;
  /** Retained isolated interiors are dormant outdoors; only their owner runs inside. */
  isolatedActive?: () => boolean;
}

/** Retained zones; no construction, disposal, collision or scene-root visibility writes.
 * A visible silhouette is always retained by its owning module, even in DORMANT. */
export function createWorldActivity() {
  const zones = new Map<string, WorldZone>();
  const tiers = new Map<string, ActivityTier>();
  const pending = new Map<string, number>();
  const frustum = new T.Frustum(), matrix = new T.Matrix4();
  const previous = new T.Vector3(), velocity = new T.Vector3(), predicted = new T.Vector3();
  let sampled = false, isolated = false, disposed = false;
  let executed = 0, skipped = 0;
  function register(zone: WorldZone) {
    if (disposed || zones.has(zone.id)) throw new Error(`Invalid zone registration: ${zone.id}`);
    zones.set(zone.id, zone);tiers.set(zone.id, 'FULL');
  }
  function evaluate(camera: T.PerspectiveCamera, dt: number, exclusive: boolean) {
    if (disposed) return false;
    // Exclusive worlds own all visibility. Returning forces a fresh camera evaluation.
    const returning = isolated && !exclusive; isolated = exclusive;
    camera.updateWorldMatrix(true, false);
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix, camera.coordinateSystem);
    if (!sampled || returning) velocity.set(0,0,0);
    else if (dt > 0) velocity.subVectors(camera.position, previous).divideScalar(dt);
    // Bounded lookahead avoids a portal teleport activating the entire world.
    if (velocity.length() > 160) velocity.setLength(160);
    predicted.copy(camera.position).addScaledVector(velocity, .8);
    previous.copy(camera.position);sampled = !exclusive;
    let changed = false;
    for (const zone of zones.values()) {
      const old = tiers.get(zone.id)!;
      const distance = Math.min(zone.bounds.distanceToPoint(camera.position), zone.bounds.distanceToPoint(predicted));
      const full = (zone.fullDistance ?? 45) + (old === 'FULL' ? zone.exitMargin ?? 18 : 0);
      const visible = frustum.intersectsBox(zone.bounds);
      const next: ActivityTier = exclusive ? zone.isolatedActive?.() ? 'FULL' : 'ISOLATED' : zone.isolatedActive ? 'DORMANT' : zone.required?.() || distance <= full ? 'FULL'
        : visible || distance <= full + 80 + (old === 'REDUCED' ? 25 : 0) ? 'REDUCED' : 'DORMANT';
      if (old !== next) { tiers.set(zone.id, next);changed = true; }
    }
    return changed;
  }
  function tier(id: string): ActivityTier { return tiers.get(id) ?? 'FULL'; }
  /** Accumulate every logical dt; never hand a clamping movement integrator a large dt.
   * Only analytic/presentation callbacks should use this scheduler. */
  function schedule(id: string, key: string, dt: number, update: (elapsed: number) => void, authoritative = false) {
    if (disposed) return;
    const activity = tier(id), interval = authoritative || activity === 'FULL' ? 0 : activity === 'REDUCED' ? .1 : .5;
    const elapsed = (pending.get(key) ?? 0) + Math.max(0, dt);
    if (elapsed + 1e-9 < interval) { pending.set(key, elapsed);skipped++;return; }
    pending.set(key, 0);executed++;update(elapsed);
  }
  return { register, evaluate, tier, schedule,
    snapshot() { const counts = {FULL:0, REDUCED:0, DORMANT:0, ISOLATED:0};for (const t of tiers.values()) counts[t]++;
      const result = { ...counts, zoneTiers:Object.fromEntries(tiers), callbacksExecuted:executed, callbacksSkipped:skipped };
      executed=skipped=0;return result; },
    dispose() { disposed=true;zones.clear();tiers.clear();pending.clear();sampled=false; },
  };
}
