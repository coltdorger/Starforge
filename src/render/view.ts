// Top-down 3D view of the Earth map. Reads GameState and draws it; never changes it.

import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { LINK_LIST, NODES, NODE_LIST, type MapNode } from '../data/map';
import { TERRAIN } from '../data/terrain';
import { UNITS } from '../data/units';
import { moveFraction, visibleLandings } from '../game/engine';
import type { GameState } from '../game/types';
import { getModel } from './models';

const OWNER_COLOR = { human: 0x3fa7ff, elven: 0xc04cff, none: 0x335577 };
const NODE_R = 1.8;

function pos(n: MapNode): THREE.Vector3 {
  return new THREE.Vector3(n.lon, 0, -n.lat);
}

function label(text: string, cls: string): CSS2DObject {
  const el = document.createElement('div');
  el.className = cls;
  el.textContent = text;
  return new CSS2DObject(el);
}

export class MapView {
  private renderer: THREE.WebGLRenderer;
  private labels: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: MapControls;
  private pickables: THREE.Mesh[] = [];
  private rings = new Map<string, THREE.Mesh>();
  private alerts = new Map<string, THREE.Mesh>();
  private unitLayer = new THREE.Group();
  private selection: THREE.Mesh;
  private clock = new THREE.Clock();

  constructor(private host: HTMLElement, onPick: (node: string | null, button: number) => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.appendChild(this.renderer.domElement);
    this.labels = new CSS2DRenderer();
    this.labels.domElement.className = 'label-layer';
    host.appendChild(this.labels.domElement);

    this.scene.background = new THREE.Color(0x050b14);
    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 2000);
    this.camera.position.set(10, 330, 110);
    this.controls = new MapControls(this.camera, this.renderer.domElement);
    this.controls.target.set(10, 0, -15);
    this.controls.enableRotate = false;
    this.controls.minDistance = 25;
    this.controls.maxDistance = 420;
    this.controls.zoomToCursor = true;
    this.controls.update();

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x33485e, 2.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-60, 120, 80);
    this.scene.add(sun);

    this.buildMap();
    this.scene.add(this.unitLayer);

    this.selection = new THREE.Mesh(
      new THREE.TorusGeometry(NODE_R + 0.9, 0.16, 8, 40).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe066 }),
    );
    this.selection.visible = false;
    this.scene.add(this.selection);

    // Click (not drag) picks a territory. Left = select, right = order.
    let down: { x: number; y: number } | null = null;
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      onPick(this.pick(e), e.button);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());

    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
  }

  private buildMap(): void {
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(420, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b2238, roughness: 0.9 }));
    ocean.position.set(0, -0.3, -10);
    this.scene.add(ocean);

    // Soft land shapes under each territory so the continents read at a glance.
    const landGeo = new THREE.CircleGeometry(7.5, 24).rotateX(-Math.PI / 2);
    const landMat = new THREE.MeshStandardMaterial({ color: 0x1d3b33, roughness: 1 });
    const discGeo = new THREE.CylinderGeometry(NODE_R, NODE_R, 0.3, 28);
    const seaGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.1, 28);
    const ringGeo = new THREE.TorusGeometry(NODE_R + 0.3, 0.14, 8, 36).rotateX(Math.PI / 2);
    const megaRingGeo = new THREE.TorusGeometry(NODE_R + 0.9, 0.28, 8, 40).rotateX(Math.PI / 2);
    const alertGeo = new THREE.TorusGeometry(NODE_R + 1.6, 0.22, 8, 40).rotateX(Math.PI / 2);

    for (const n of NODE_LIST) {
      const p = pos(n);
      const sea = n.kind === 'sea';
      if (!sea) {
        const land = new THREE.Mesh(landGeo, landMat);
        land.position.set(p.x, -0.2 + Math.random() * 0.01, p.z);
        this.scene.add(land);
      }
      const disc = new THREE.Mesh(sea ? seaGeo : discGeo, new THREE.MeshStandardMaterial({
        color: TERRAIN[n.terrain].color, roughness: 0.8, transparent: sea, opacity: sea ? 0.55 : 1,
      }));
      disc.position.copy(p);
      disc.userData.node = n.id;
      this.scene.add(disc);
      this.pickables.push(disc);

      if (!sea) {
        const ring = new THREE.Mesh(n.kind === 'mega' ? megaRingGeo : ringGeo, new THREE.MeshBasicMaterial({ color: OWNER_COLOR.human }));
        ring.position.set(p.x, 0.2, p.z);
        this.scene.add(ring);
        this.rings.set(n.id, ring);
      }
      if (n.kind === 'mega') this.scene.add(this.skyline(p));

      const alert = new THREE.Mesh(alertGeo, new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      alert.position.set(p.x, 0.3, p.z);
      alert.visible = false;
      this.scene.add(alert);
      this.alerts.set(n.id, alert);

      const text = label(n.name, `node-label ${n.kind}`);
      text.position.set(p.x, 0, p.z + (sea ? 0 : NODE_R + 1.1));
      this.scene.add(text);
    }

    const land: number[] = [], sea: number[] = [];
    for (const [a, b] of LINK_LIST) {
      const A = pos(NODES[a]), B = pos(NODES[b]);
      if (Math.abs(A.x - B.x) > 180) continue; // links that wrap around the map edge are not drawn
      const list = NODES[a].kind === 'sea' || NODES[b].kind === 'sea' ? sea : land;
      list.push(A.x, 0.05, A.z, B.x, 0.05, B.z);
    }
    const line = (pts: number[], color: number, opacity: number) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      this.scene.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity })));
    };
    line(land, 0xb8a77a, 0.55);
    line(sea, 0x4f86b8, 0.3);
  }

  private skyline(p: THREE.Vector3): THREE.Group {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0xaab6c8, roughness: 0.4, metalness: 0.5, emissive: 0x223344 });
    const spots: [number, number, number][] = [[0, 0, 1.6], [0.6, 0.3, 1.1], [-0.6, 0.2, 1.3], [0.2, -0.6, 0.9], [-0.4, -0.5, 1.0]];
    for (const [x, z, h] of spots) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.4), m);
      b.position.set(x, h / 2 + 0.15, z);
      g.add(b);
    }
    g.position.copy(p);
    return g;
  }

  private pick(e: PointerEvent): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(v, this.camera);
    // Territories are small from far away, so take the closest one to the clicked ground point.
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!hit) return null;
    let best: string | null = null, bestD = 4.5;
    for (const m of this.pickables) {
      const d = Math.hypot(m.position.x - hit.x, m.position.z - hit.z);
      if (d < bestD) { bestD = d; best = m.userData.node as string; }
    }
    return best;
  }

  private resize(): void {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.labels.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Rebuilds everything that depends on game state. Called a few times a second. */
  sync(s: GameState, selected: string | null): void {
    for (const [id, ring] of this.rings) {
      (ring.material as THREE.MeshBasicMaterial).color.setHex(OWNER_COLOR[s.nodes[id].owner]);
    }
    const warned = new Map(visibleLandings(s).map((l) => [l.node, l.hour - s.hour]));
    for (const [id, alert] of this.alerts) {
      const landing = warned.has(id), battle = s.battles.includes(id);
      alert.visible = landing || battle;
      (alert.material as THREE.MeshBasicMaterial).color.setHex(landing ? 0xff3b30 : 0xff9f0a);
    }
    this.selection.visible = !!selected;
    if (selected) this.selection.position.copy(pos(NODES[selected])).setY(0.35);

    this.unitLayer.clear();
    for (const [node, hours] of warned) {
      const t = label(`Landing in ${hours}h`, 'unit-label warn');
      t.position.copy(pos(NODES[node])).setY(3);
      this.unitLayer.add(t);
    }

    // One model per unit type per place, with a count.
    const groups = new Map<string, { type: string; node: string; next: string | null; frac: number; n: number }>();
    for (const u of s.units) {
      const next = u.move?.path[0] ?? null;
      const key = `${u.node}|${next}|${u.type}`;
      const g = groups.get(key);
      if (g) g.n++;
      else groups.set(key, { type: u.type, node: u.node, next, frac: moveFraction(u), n: 1 });
    }
    const slots = new Map<string, number>();
    for (const g of groups.values()) {
      const d = UNITS[g.type];
      const side = d.faction === 'human' ? 1 : -1;
      const A = pos(NODES[g.node]);
      const slotKey = `${g.node}|${g.next}|${d.faction}`;
      const slot = slots.get(slotKey) ?? 0;
      slots.set(slotKey, slot + 1);
      const col = slot % 4, row = Math.floor(slot / 4);
      const p = new THREE.Vector3(A.x + (col - 1.5) * 2.5, 0.2, A.z + side * (NODE_R + 1.8 + row * 2.6) + (side > 0 ? 1.4 : 0));
      if (d.domain === 'static') p.set(A.x + (slot % 2 ? 1 : -1) * 0.8, 0.3, A.z - side * 0.2);
      const model = getModel(g.type);
      model.scale.setScalar(1.5);
      if (g.next) {
        const B = pos(NODES[g.next]);
        let dx = B.x - A.x;
        if (dx > 180) dx -= 360;
        if (dx < -180) dx += 360;
        p.x += dx * g.frac;
        p.z += (B.z - A.z) * g.frac;
        if (p.x > 180) p.x -= 360;
        if (p.x < -180) p.x += 360;
        model.rotation.y = Math.atan2(dx, B.z - A.z);
      } else if (d.faction === 'elven') {
        model.rotation.y = 0;
      } else {
        model.rotation.y = Math.PI;
      }
      model.position.copy(p);
      this.unitLayer.add(model);
      if (g.n > 1) {
        const t = label(`×${g.n}`, `unit-label ${d.faction}`);
        t.position.set(p.x + 1.1, d.class === 'air' ? 2.6 : 1.8, p.z + 0.9);
        this.unitLayer.add(t);
      }
    }
  }

  frame(): void {
    const t = this.clock.getElapsedTime();
    const pulse = 1 + 0.12 * Math.sin(t * 5);
    for (const a of this.alerts.values()) if (a.visible) a.scale.set(pulse, 1, pulse);
    const tg = this.controls.target;
    tg.x = THREE.MathUtils.clamp(tg.x, -185, 185);
    tg.z = THREE.MathUtils.clamp(tg.z, -80, 60);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  }
}

/** Small rotating preview of one unit model, used by the unit info panel. */
export class ModelPreview {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1.6, 0.1, 50);
  private model: THREE.Object3D | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setSize(canvas.width, canvas.height, false);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 2));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(2, 4, 3);
    this.scene.add(sun);
    this.camera.position.set(0, 2.6, 4.2);
    this.camera.lookAt(0, 0.7, 0);
  }

  show(id: string): void {
    if (this.model) this.scene.remove(this.model);
    this.model = getModel(id);
    const center = new THREE.Box3().setFromObject(this.model).getCenter(new THREE.Vector3());
    this.model.position.y = .7 - center.y;
    this.scene.add(this.model);
  }

  frame(): void {
    if (!this.model) return;
    this.model.rotation.y += 0.01;
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
