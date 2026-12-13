import * as T from 'three';

/** Apply view-only culling to the main Arrival render. Portal views keep their own cameras. */
export function createArrivalRender(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const projection = new T.Matrix4(), frustum = new T.Frustum();
  const bounds = new T.Sphere(), viewCenter = new T.Vector3();
  const masked: { object: T.Object3D; mask: number }[] = [];
  const beforeRender = scene.onBeforeRender;
  let mainPass = false, distantDetail = false;

  scene.onBeforeRender = function (...args) {
    beforeRender.apply(this, args);
    if (!mainPass || args[2] !== camera) return;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const pixelsPerSlope = Math.max(
      renderer.domElement.width * camera.projectionMatrix.elements[0]!,
      renderer.domElement.height * camera.projectionMatrix.elements[5]!,
    );
    scene.traverseVisible(object => {
      if (!object.layers.test(camera.layers)) return;
      if ((object instanceof T.PointLight || object instanceof T.SpotLight) && !object.castShadow && object.distance > 0) {
        // Three includes local lights even when their entire finite range misses this view.
        bounds.center.setFromMatrixPosition(object.matrixWorld);
        bounds.radius = object.distance;
        if (frustum.intersectsSphere(bounds)) return;
      } else if (distantDetail && object instanceof T.Mesh && object.frustumCulled &&
        !object.castShadow && !(object instanceof T.InstancedMesh) && !(object instanceof T.SkinnedMesh)) {
        // Preserve the mainland silhouette from Horizon. Skip details under two pixels
        // using a conservative sphere projection, including at the edges of the view.
        if (object.geometry.boundingSphere === null) object.geometry.computeBoundingSphere();
        bounds.copy(object.geometry.boundingSphere!).applyMatrix4(object.matrixWorld);
        viewCenter.copy(bounds.center).applyMatrix4(camera.matrixWorldInverse);
        const nearDepth = -viewCenter.z - bounds.radius;
        if (nearDepth < 500) return;
        const perspective = 1 + Math.max(Math.abs(viewCenter.x), Math.abs(viewCenter.y)) / -viewCenter.z;
        if (pixelsPerSlope * bounds.radius * perspective >= 2 * nearDepth) return;
      } else {
        return;
      }
      masked.push({ object, mask: object.layers.mask });
      object.layers.mask = 0;
    });
  };

  return {
    render(fromHorizon = false) {
      mainPass = true;
      distantDetail = fromHorizon;
      try {
        renderer.render(scene, camera);
      } finally {
        for (const { object, mask } of masked) object.layers.mask = mask;
        masked.length = 0;
        mainPass = false;
      }
    },
    dispose() {
      scene.onBeforeRender = beforeRender;
    },
  };
}
