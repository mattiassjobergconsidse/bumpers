import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Marks something that moves or changes colour, so it is left out of merging. */
export function moving<T extends THREE.Object3D>(object: T): T {
  object.userData["moving"] = true;
  return object;
}

function signature(mesh: THREE.Mesh, m: THREE.MeshStandardMaterial): string {
  return [
    m.type,
    m.color.getHex(),
    m.metalness,
    m.roughness,
    m.emissive?.getHex(),
    m.emissiveIntensity,
    m.map?.uuid,
    m.side,
    m.toneMapped,
    m.envMapIntensity,
    mesh.castShadow,
    mesh.receiveShadow,
  ].join("|");
}

/**
 * Joins everything under `root` that never moves and has the same material into one mesh. The
 * picture stays the same, but the graphics card gets far fewer things to draw.
 */
export function mergeStatic(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const buckets = new Map<string, THREE.Mesh[]>();
  const visit = (object: THREE.Object3D) => {
    for (const child of object.children) {
      if (child.userData["moving"]) continue;
      if (
        child instanceof THREE.Mesh &&
        !(child instanceof THREE.InstancedMesh) &&
        !Array.isArray(child.material) &&
        !child.material.transparent
      ) {
        const key = signature(child, child.material);
        const bucket = buckets.get(key);
        if (bucket) bucket.push(child);
        else buckets.set(key, [child]);
      }
      visit(child);
    }
  };
  visit(root);
  for (const meshes of buckets.values()) {
    const first = meshes[0];
    if (!first || meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      const source: THREE.BufferGeometry = mesh.geometry;
      const g = source.index ? source.toNonIndexed() : source.clone();
      for (const name of Object.keys(g.attributes)) {
        if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      }
      if (!g.getAttribute("uv")) {
        const count = g.getAttribute("position").count;
        g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      g.clearGroups();
      return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld));
    });
    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    for (const old of meshes) {
      old.geometry.dispose();
      if (old.material !== first.material) (old.material as THREE.Material).dispose();
      // A mesh may carry moving children; keep them where they are.
      if (old.children.length > 0) {
        const holder = new THREE.Group();
        holder.applyMatrix4(old.matrix);
        old.parent?.add(holder);
        for (const child of [...old.children]) holder.add(child);
      }
      old.removeFromParent();
    }
    root.add(mesh);
  }
}
