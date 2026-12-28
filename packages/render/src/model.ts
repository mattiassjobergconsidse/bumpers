import type { ModelLook } from "@bumpers/format";
import * as THREE from "three";
import { moving } from "./merge";

/** Reads a file from tools/paint/mesh.py. The layout is described there. */
function read(data: ArrayBuffer, look: ModelLook, size: readonly [number, number, number]) {
  const head = new DataView(data);
  if (head.getUint32(0, false) !== 0x424d5348) throw new Error("Not a model");
  const vertices = head.getUint32(4, true);
  const triangles = head.getUint32(8, true);
  const box = Array.from({ length: 6 }, (_, i) => head.getFloat32(12 + i * 4, true)) as number[];
  let at = 36;
  const places = new Int16Array(data.slice(at, at + vertices * 6));
  at += vertices * 6;
  const materials = new Uint8Array(data, at, vertices);
  const shades = new Uint8Array(data, at + vertices, vertices);
  at += vertices * 2;
  const corners = new Uint16Array(data.slice(at, at + triangles * 6));

  const length = [0, 1, 2].map((k) => (box[k + 3] as number) - (box[k] as number));
  const scale = Math.min(...length.map((n, k) => (size[k] as number) / n));
  const position = new Float32Array(vertices * 3);
  const color = new Float32Array(vertices * 3);
  const paints = new Map<number, THREE.Color>();
  for (let i = 0; i < vertices; i++) {
    for (let k = 0; k < 3; k++) {
      const part = ((places[i * 3 + k] as number) + 32767) / 65534;
      // Centred, with its feet on the ground.
      position[i * 3 + k] = (part - (k < 2 ? 0.5 : 0)) * (length[k] as number) * scale;
    }
    const m = materials[i] as number;
    let paint = paints.get(m);
    if (!paint) {
      paint = new THREE.Color(look.colors[m] ?? "#888888");
      paints.set(m, paint);
    }
    const shade = look.glow?.includes(m) ? 1 : 0.22 + (0.78 * (shades[i] as number)) / 255;
    color.set([paint.r * shade, paint.g * shade, paint.b * shade], i * 3);
  }
  const geometry = (wanted: (glow: boolean) => boolean) => {
    const index: number[] = [];
    for (let t = 0; t < triangles; t++) {
      const [a, b, c] = [0, 1, 2].map((k) => corners[t * 3 + k] as number) as [
        number,
        number,
        number,
      ];
      const glow = [a, b, c].every((v) => look.glow?.includes(materials[v] as number));
      if (wanted(glow)) index.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(position, 3));
    g.setAttribute("color", new THREE.BufferAttribute(color, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  return { body: geometry((glow) => !glow), light: geometry((glow) => glow) };
}

/** An empty place at once; the figure stands there as soon as its file has arrived. */
export function model(look: ModelLook, size: readonly [number, number, number]): THREE.Group {
  const place = moving(new THREE.Group());
  place.rotation.z = ((look.turn ?? 0) * Math.PI) / 180;
  fetch(look.url)
    .then((answer) => answer.arrayBuffer())
    .then((data) => {
      const { body, light } = read(data, look, look.size ?? size);
      const mesh = new THREE.Mesh(
        body,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.85 - 0.6 * (look.shine ?? 0.4),
          metalness: 0.05,
        }),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      place.add(mesh);
      if (light.index && light.index.count > 0) {
        place.add(new THREE.Mesh(light, new THREE.MeshBasicMaterial({ vertexColors: true })));
      }
    })
    .catch((problem) => console.warn("A figure is missing:", look.url, problem));
  return place;
}
