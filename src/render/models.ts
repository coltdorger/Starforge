// Model loading. Every unit is drawn through getModel(unitId).
//
// Final art: drop a file named <unitId>.glb into public/models/final/ and it replaces the
// placeholder the next time the game loads. No code changes. See docs/ASSET_SPEC.md.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { UNITS } from '../data/units';

export const MODEL_SIZE = 1.5;
const FINAL_DIR = 'models/final/';

const cache = new Map<string, THREE.Object3D>();
const finals = new Map<string, THREE.Object3D>();

const HUMAN = { main: 0x8fb8e8, dark: 0x4f6f94, light: 0xeaf2fb };
const ELVEN = { main: 0xb45fe0, dark: 0x6a2f8a, light: 0x48e0c0 };

const mats = new Map<number, THREE.MeshStandardMaterial>();
function mat(color: number, emissive = false): THREE.MeshStandardMaterial {
  const key = color + (emissive ? 0x1000000 : 0);
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.3, emissive: emissive ? color : 0, emissiveIntensity: 0.6 });
    mats.set(key, m);
  }
  return m;
}

function part(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, emissive = false): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat(color, emissive));
  m.position.set(x, y, z);
  return m;
}

function box(w: number, h: number, d: number) { return new THREE.BoxGeometry(w, h, d); }
function cyl(r1: number, r2: number, h: number, seg = 12) { return new THREE.CylinderGeometry(r1, r2, h, seg); }

/** Simple stand-in shapes, one distinct silhouette per unit, until final models arrive. */
function placeholder(id: string): THREE.Object3D {
  const d = UNITS[id];
  const c = d.faction === 'human' ? HUMAN : ELVEN;
  const g = new THREE.Group();
  switch (id) {
    case 'infantry':
    case 'special_forces':
    case 'warrior': {
      const tall = id === 'warrior' ? 0.8 : 0.55;
      for (const [x, z] of [[-0.35, 0.2], [0.35, 0.2], [0, -0.3]]) {
        g.add(part(new THREE.CapsuleGeometry(0.14, tall - 0.28, 4, 8), c.main, x, tall / 2, z));
        g.add(part(new THREE.SphereGeometry(0.11, 8, 8), id === 'special_forces' ? 0x222222 : c.light, x, tall + 0.08, z, id === 'warrior'));
      }
      break;
    }
    case 'armored_vehicle':
      g.add(part(box(0.7, 0.3, 1.2), c.main, 0, 0.3, 0));
      g.add(part(box(0.4, 0.2, 0.4), c.dark, 0, 0.55, 0.1));
      for (const x of [-0.38, 0.38]) for (const z of [-0.4, 0, 0.4]) g.add(part(cyl(0.14, 0.14, 0.1).rotateZ(Math.PI / 2), 0x222222, x, 0.14, z));
      break;
    case 'tank':
      g.add(part(box(0.9, 0.3, 1.4), c.main, 0, 0.28, 0));
      for (const x of [-0.5, 0.5]) g.add(part(box(0.2, 0.28, 1.5), 0x222222, x, 0.16, 0));
      g.add(part(cyl(0.3, 0.34, 0.24), c.dark, 0, 0.55, -0.1));
      g.add(part(cyl(0.05, 0.05, 1).rotateX(Math.PI / 2), c.dark, 0, 0.55, 0.55));
      break;
    case 'artillery':
    case 'rocket_artillery':
      g.add(part(box(0.7, 0.2, 1.1), c.main, 0, 0.25, 0));
      for (const x of [-0.4, 0.4]) g.add(part(cyl(0.2, 0.2, 0.1).rotateZ(Math.PI / 2), 0x222222, x, 0.2, -0.2));
      if (id === 'artillery') g.add(part(cyl(0.06, 0.08, 1.3).rotateX(Math.PI / 3), c.dark, 0, 0.65, 0.3));
      else g.add(part(box(0.6, 0.3, 0.8).rotateX(-Math.PI / 7), c.dark, 0, 0.6, 0.05));
      break;
    case 'aa_battery':
    case 'orbital_battery': {
      const big = id === 'orbital_battery';
      g.add(part(cyl(0.5, 0.6, 0.25, 8), c.dark, 0, 0.13, 0));
      g.add(part(box(0.5, 0.3, 0.5), c.main, 0, 0.4, 0));
      const n = big ? 1 : 2;
      for (let i = 0; i < n; i++) {
        g.add(part(cyl(big ? 0.12 : 0.05, big ? 0.12 : 0.05, big ? 1.3 : 0.9).rotateX(Math.PI / 5), c.light, n === 1 ? 0 : i * 0.3 - 0.15, big ? 0.95 : 0.8, 0.2));
      }
      break;
    }
    case 'fighter':
      g.add(part(new THREE.ConeGeometry(0.16, 1.4, 8).rotateX(Math.PI / 2), c.light, 0, 1.2, 0));
      g.add(part(box(1.2, 0.04, 0.45), c.main, 0, 1.2, -0.2));
      g.add(part(box(0.04, 0.3, 0.3), c.dark, 0, 1.35, -0.55));
      break;
    case 'helicopter':
      g.add(part(new THREE.CapsuleGeometry(0.2, 0.5, 4, 8).rotateX(Math.PI / 2), c.main, 0, 1.0, 0.1));
      g.add(part(box(0.08, 0.08, 0.8), c.dark, 0, 1.0, -0.6));
      g.add(part(box(1.5, 0.02, 0.1), c.light, 0, 1.28, 0.1));
      g.add(part(box(0.1, 0.02, 1.5), c.light, 0, 1.28, 0.1));
      break;
    case 'transport':
    case 'destroyer':
    case 'cruiser': {
      const len = id === 'cruiser' ? 1.9 : id === 'destroyer' ? 1.5 : 1.4;
      const wide = id === 'transport' ? 0.55 : 0.4;
      g.add(part(box(wide, 0.25, len), c.dark, 0, 0.15, 0));
      g.add(part(new THREE.ConeGeometry(wide / 1.42, 0.5, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), c.dark, 0, 0.15, len / 2 + 0.25));
      if (id === 'transport') g.add(part(box(0.45, 0.25, 0.8), c.light, 0, 0.4, 0.1));
      else {
        g.add(part(box(0.26, 0.3, 0.5), c.main, 0, 0.42, -0.1));
        g.add(part(cyl(0.04, 0.04, 0.5).rotateX(Math.PI / 2), c.light, 0, 0.36, len / 2 - 0.2));
        if (id === 'cruiser') g.add(part(cyl(0.05, 0.05, 0.6).rotateX(Math.PI / 2), c.light, 0, 0.36, -len / 2 + 0.3));
      }
      break;
    }
    case 'skimmer':
      g.add(part(new THREE.ConeGeometry(0.35, 1.3, 3).rotateX(Math.PI / 2), c.main, 0, 0.5, 0));
      g.add(part(new THREE.SphereGeometry(0.14, 8, 8), c.light, 0, 0.62, -0.2, true));
      break;
    case 'walker':
      g.add(part(new THREE.OctahedronGeometry(0.45), c.main, 0, 1.0, 0));
      g.add(part(new THREE.SphereGeometry(0.15, 8, 8), c.light, 0, 1.0, 0.4, true));
      for (const [x, z] of [[-0.45, 0.4], [0.45, 0.4], [-0.45, -0.4], [0.45, -0.4]]) g.add(part(cyl(0.05, 0.08, 1.0), c.dark, x, 0.5, z));
      break;
    case 'siege_caster':
      g.add(part(cyl(0.45, 0.55, 0.3, 6), c.dark, 0, 0.2, 0));
      g.add(part(new THREE.TorusGeometry(0.4, 0.06, 8, 16).rotateX(Math.PI / 3), c.main, 0, 0.75, 0));
      g.add(part(new THREE.SphereGeometry(0.18, 10, 10), c.light, 0, 0.75, 0, true));
      break;
    case 'wyvern':
      g.add(part(new THREE.ConeGeometry(0.2, 1.2, 4).rotateX(Math.PI / 2), c.main, 0, 1.2, 0));
      g.add(part(new THREE.ConeGeometry(0.5, 0.9, 3).rotateX(Math.PI / 2).rotateY(Math.PI / 2), c.light, -0.5, 1.2, -0.1, true));
      g.add(part(new THREE.ConeGeometry(0.5, 0.9, 3).rotateX(Math.PI / 2).rotateY(-Math.PI / 2), c.light, 0.5, 1.2, -0.1, true));
      break;
    case 'spire':
      g.add(part(cyl(0.5, 0.7, 0.3, 6), c.dark, 0, 0.15, 0));
      g.add(part(new THREE.ConeGeometry(0.35, 2.6, 6), c.main, 0, 1.6, 0));
      g.add(part(new THREE.OctahedronGeometry(0.22), c.light, 0, 3.1, 0, true));
      break;
    default:
      g.add(part(box(0.8, 0.8, 0.8), c.main, 0, 0.4, 0));
  }
  return g;
}

/** Scales and centers a loaded model so it sits on the ground at the standard size. */
function normalize(obj: THREE.Object3D, clearance: number, clips:THREE.AnimationClip[]): THREE.Object3D {
  // Bound the parked pose, excluding the extremes of any wing morph targets.
  const bounds = new THREE.Box3().setFromObject(obj, clips.length>0);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = MODEL_SIZE / Math.max(size.x, size.z, 0.001);
  const center = bounds.getCenter(new THREE.Vector3());
  obj.position.set(-center.x * scale, clearance * MODEL_SIZE - bounds.min.y * scale, -center.z * scale);
  obj.scale.setScalar(scale);
  const wrap = new THREE.Group();
  wrap.add(obj);
  wrap.animations=clips;
  return wrap;
}

/** Looks for final models in public/models/final/. Missing files fall back to placeholders. */
export async function loadFinalModels(): Promise<string[]> {
  const loader = new GLTFLoader();
  const found: string[] = [];
  await Promise.all(Object.values(UNITS).map(async (u) => {
    const url = `${FINAL_DIR}${u.id}.glb`;
    try {
      const head = await fetch(url, { method: 'HEAD' });
      const type = head.headers.get('content-type') ?? '';
      if (!head.ok || type.includes('text/html')) return;
      const gltf = await loader.loadAsync(url);
      const model=normalize(gltf.scene, u.domain === 'air' || u.domain === 'missile' ? .48 : u.id === 'skimmer' ? .09 : 0, gltf.animations);
      finals.set(u.id,model);
      cache.delete(u.id);
      found.push(u.id);
    } catch {
      // Keep the placeholder.
    }
  }));
  return found;
}

export function getModel(id: string): THREE.Object3D {
  let proto = finals.get(id) ?? cache.get(id);
  if (!proto) {
    proto = placeholder(id);
    cache.set(id, proto);
  }
  return proto.clone();
}
