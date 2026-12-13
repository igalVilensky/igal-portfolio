import * as T from 'three';

/** Apply view-only culling to the main Arrival render. Portal views keep their own cameras. */
export function createArrivalRender(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const projection = new T.Matrix4(), frustum = new T.Frustum();
  const bounds = new T.Sphere(), viewCenter = new T.Vector3();
  const masked: T.Object3D[] = [], masks: number[] = [];
  const localLights: (T.PointLight | T.SpotLight)[] = [];
  // The world installs its fixed lighting before creating the render owner.
  // Lights added later still participate in Three's normal lighting pass.
  scene.traverse(object => {
    if (object instanceof T.PointLight || object instanceof T.SpotLight) localLights.push(object);
  });
  function mask(object: T.Object3D) {
    masked.push(object);
    masks.push(object.layers.mask);
    object.layers.mask = 0;
  }
  function isVisible(object: T.Object3D) {
    for (let node: T.Object3D | null = object; node; node = node.parent) {
      if (!node.visible) return false;
      if (node === scene) return true;
    }
    return false;
  }
  const beforeRender = scene.onBeforeRender;
  let mainPass = false, distantDetail = false;

  scene.onBeforeRender = function (...args) {
    beforeRender.apply(this, args);
    if (!mainPass || args[2] !== camera) return;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const light of localLights) {
      if (light.castShadow || light.distance <= 0 || !light.layers.test(camera.layers) || !isVisible(light)) continue;
      bounds.center.setFromMatrixPosition(light.matrixWorld);
      bounds.radius = light.distance;
      if (!frustum.intersectsSphere(bounds)) mask(light);
    }
    if (!distantDetail) return;
    const pixelsPerSlope = Math.max(
      renderer.domElement.width * camera.projectionMatrix.elements[0]!,
      renderer.domElement.height * camera.projectionMatrix.elements[5]!,
    );
    scene.traverseVisible(object => {
      if (!(object instanceof T.Mesh) || !object.layers.test(camera.layers) ||
        !object.frustumCulled || object.castShadow || object instanceof T.InstancedMesh || object instanceof T.SkinnedMesh) return;
      // Preserve the mainland silhouette from Horizon using conservative projected bounds.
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
