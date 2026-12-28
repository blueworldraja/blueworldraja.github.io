// Things too small to make out at their distance are not drawn. They move to layer 1, which the camera does not see, so nobody else's `visible` is touched.
import * as THREE from 'three';
export function buildFar(scene, k) { // k: metres away for each metre of size
  const list = [], C = new THREE.Vector3(); let at = 0, count = 0;
  const collect = () => { list.length = 0; scene.traverse(o => { if ((o.isMesh || o.isLine || o.isSprite) && (!o.isInstancedMesh || o.userData.far) && !(o.isMesh && !o.isSkinnedMesh && o.frustumCulled === false)) list.push(o); }); count = scene.children.length; }; collect();
  return cam => { // a tenth of the list each frame
    if (at >= list.length) { at = 0; if (scene.children.length !== count) collect(); }
    for (const end = Math.min(list.length, at + Math.ceil(list.length / 10)); at < end; at++) {
      const o = list[at], s = o.isSprite ? null : o.boundingSphere || o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere), r = (s ? s.radius : .5) * o.matrixWorld.getMaxScaleOnAxis();
      if (s) C.copy(s.center).applyMatrix4(o.matrixWorld); else C.setFromMatrixPosition(o.matrixWorld); o.layers.set(C.distanceTo(cam.position) - r > (o.userData.far || r * k) ? 1 : 0);
    }
  };
}
