import * as T from 'three';

/** Apply view-only culling to the main Arrival render. Portal views keep their own cameras. */
export function createArrivalRender(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const bounds = new T.Sphere(), viewCenter = new T.Vector3();
  const masked: T.Object3D[] = [], masks: number[] = [];
  function mask(object: T.Object3D) {
    masked.push(object);
    masks.push(object.layers.mask);
    object.layers.mask = 0;
  }
  const beforeRender = scene.onBeforeRender;
  let mainPass = false, distantDetail = false;

  scene.onBeforeRender = function (...args) {
    beforeRender.apply(this, args);
    if (!mainPass || args[2] !== camera) return;
    // Keep authored lights in Three's normal pass. Camera-dependent light counts
    // select new shader variants and caused multi-second driver stalls on rotation.
    // Finite light ranges already bound their contribution without changing counts.
    if (!distantDetail) return;
    const pixelsPerSlope = Math.max(
      renderer.domElement.width * camera.projectionMatrix.elements[0]!,
      renderer.domElement.height * camera.projectionMatrix.elements[5]!,
    );
    scene.traverseVisible(object => {
      if (!(object instanceof T.Mesh) || !object.layers.test(camera.layers) ||
        !object.frustumCulled || object.userData.arrivalSilhouette || object instanceof T.InstancedMesh || object instanceof T.SkinnedMesh) return;
      // Preserve authored mainland silhouettes independently of dynamic shadows.
      if (object.geometry.boundingSphere === null) object.geometry.computeBoundingSphere();
      bounds.copy(object.geometry.boundingSphere!).applyMatrix4(object.matrixWorld);
      viewCenter.copy(bounds.center).applyMatrix4(camera.matrixWorldInverse);
      const nearDepth = -viewCenter.z - bounds.radius;
      if (nearDepth < 500) return;
      const perspective = 1 + Math.max(Math.abs(viewCenter.x), Math.abs(viewCenter.y)) / -viewCenter.z;
      if (pixelsPerSlope * bounds.radius * perspective < 2 * nearDepth) mask(object);
    });
  };

  return {
    render(fromHorizon = false) {
      mainPass = true;
      distantDetail = fromHorizon;
      try {
        renderer.render(scene, camera);
      } finally {
        for (let i = 0; i < masked.length; i++) masked[i]!.layers.mask = masks[i]!;
        masked.length = masks.length = 0;
        mainPass = false;
      }
    },
    dispose() {
      scene.onBeforeRender = beforeRender;
    },
  };
}
