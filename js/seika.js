// Loads her VRoid model (models/seika.glb, made by tools/make_lowpoly.py) and puts every piercing on it.
// Piercing spots are found on the model with raycasts (eyes, brows, mouth, nose, ear, belly), measured from
// the eye/mouth/brow parts of the face, so small changes to the model still line up.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TARGET_H = 3.62;           // her height in scene units (same size as the old model, so the camera framing fits)
const FLOOR_Y = -1.43;           // top of the pedestal

// soft 3-step toon light: with the flat-shaded faces this gives the low-poly look
const ramp = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 210, 210, 210, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

export async function loadSeika(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;
  const root = new THREE.Group();
  root.add(model);

  // ---------------------------------------------------------------- materials
  // skin, hair and clothes get toon lighting (shows the facets); eyes, lashes, brows and mouth stay crisp and unlit
  model.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const crisp = /EYE|Brow|Eyelash|Eyeline|Mouth/i.test(m.name);
    const opts = { map: m.map, transparent: m.transparent, alphaTest: m.alphaTest || (m.transparent ? 0 : 0.5),
                   depthWrite: m.depthWrite, side: m.side };
    o.material = crisp ? new THREE.MeshBasicMaterial(opts) : new THREE.MeshToonMaterial({ ...opts, gradientMap: ramp });
    o.material.name = m.name;
    o.renderOrder = m.transparent ? 2 : 0;
    m.dispose();
  });

  // ---------------------------------------------------------------- size + place on the pedestal
  const box = new THREE.Box3().setFromObject(model);
  const s = TARGET_H / (box.max.y - box.min.y);
  model.scale.setScalar(s);
  model.position.set(-((box.min.x + box.max.x) / 2) * s, FLOOR_Y - box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
  root.updateMatrixWorld(true);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.18, 10),
    new THREE.MeshToonMaterial({ color: 0x1a1520, gradientMap: ramp }));
  ped.position.y = -1.52; root.add(ped);

  const meshes = (re) => { const a = []; model.traverse((o) => o.isMesh && re.test(o.material.name) && a.push(o)); return a; };
  const boxOf = (list) => list.reduce((b, m) => b.union(new THREE.Box3().setFromObject(m)), new THREE.Box3());
  if (new URLSearchParams(location.search).has("debug")) window.__seika = { THREE, root, model, meshes, boxOf, s };

  // ---------------------------------------------------------------- landmarks
  const faceSkin = meshes(/Face_00_SKIN/), skin = meshes(/SKIN/), mouthM = meshes(/Mouth/);
  const faceB = boxOf(faceSkin), irisB = boxOf(meshes(/EyeIris/)), browB = boxOf(meshes(/Brow/)), mouthB = boxOf(mouthM);
  const H = (faceB.max.y - faceB.min.y);                     // face height, the unit for everything on the head
  const cx = (faceB.min.x + faceB.max.x) / 2;                // centre line of the face
  const eyeY = (irisB.min.y + irisB.max.y) / 2, browY = (browB.min.y + browB.max.y) / 2;
  const mouthY = (mouthB.min.y + mouthB.max.y) / 2;

  const rc = new THREE.Raycaster();
  const cast = (targets, origin, dir) => {
    rc.set(origin, dir.clone().normalize());
    const h = rc.intersectObjects(targets, false)[0];
    if (!h) return null;
    return { p: h.point.clone(), n: h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize() };
  };
  const front = (x, y) => cast([...faceSkin, ...mouthM], V(x, y, 5), V(0, 0, -1));
  const side = (y, z) => cast(skin, V(cx + 2, y, z), V(-1, 0, 0));        // her left ear (+x), seen from the side

  // nose tip = the point of the centre line that sticks out most between eyes and mouth
  let nose = null;
  for (let y = eyeY - 0.05 * H; y > mouthY + 0.02 * H; y -= 0.004 * H) {
    const h = front(cx, y);
    if (h && (!nose || h.p.z > nose.p.z)) nose = h;
  }
  // ear: the part of the head that sticks out furthest to the side
  const earPts = [];
  const v = new THREE.Vector3();
  for (const m of faceSkin) {
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (v.x > faceB.max.x - 0.06 * H) earPts.push(v.clone()); }
  }
  const earB = new THREE.Box3().setFromPoints(earPts.filter((p) => p.y > mouthY && p.y < browY + 0.05 * H));
  // ear grid: u = 0 back rim .. 1 front (by the cheek), w = 0 bottom of lobe .. 1 top of the rim
  const eu = (u) => earB.min.z + (earB.max.z - earB.min.z) * u, ew = (w) => earB.min.y + (earB.max.y - earB.min.y) * w;
  const earAt = (u, w) => side(ew(w), eu(u));
  const earOut = V(1, 0, 0);

  // ---------------------------------------------------------------- jewelry
  const K = H / 1.05;                                          // jewelry size relative to the old (bigger-headed) model
  const metal = () => new THREE.MeshStandardMaterial({ color: 0xd9d4e2, metalness: 1, roughness: 0.22, flatShading: true, emissive: 0x000000 });
  const gemMat = (c = 0xb3123f) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.2, roughness: 0.15, flatShading: true, emissive: c, emissiveIntensity: 0.35 });
  const J = {};
  const add = (id, mesh) => { mesh.userData.pid = id; (J[id] ||= []).push(mesh); root.add(mesh); return mesh; };
  const ball = (id, p, r = 0.012) => { const m = add(id, new THREE.Mesh(new THREE.IcosahedronGeometry(r * K, 1), metal())); m.position.copy(p); return m; };
  const gem = (id, p, r = 0.016, c) => { const m = add(id, new THREE.Mesh(new THREE.OctahedronGeometry(r * K, 0), gemMat(c))); m.position.copy(p); return m; };
  const ring = (id, center, axis, R = 0.03, t = 0.006) => {
    const m = add(id, new THREE.Mesh(new THREE.TorusGeometry(R * K, t * K, 6, 24), metal()));
    m.position.copy(center); m.quaternion.setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()); return m;
  };
  const bar = (id, a, b, r = 0.0055, ends = 0.011) => {
    const m = add(id, new THREE.Mesh(new THREE.CylinderGeometry(r * K, r * K, a.distanceTo(b), 8), metal()));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    ball(id, a, ends); ball(id, b, ends);
  };
  const lift = (h, k) => h.p.clone().addScaledVector(h.n, k * K);     // a little off the skin

  const spots = {};
  const earView = (p, d = 0.95) => ({ focus: p, dir: V(1, 0.14, -0.12).normalize(), dist: d * H });
  const faceView = (p, d = 1.25, sd = 0) => ({ focus: p, dir: V(sd, 0.05, 1).normalize(), dist: d * H });
  const put = (id, h, view) => { spots[id] = view(h.p); return h; };

  // ear (her left ear, +x)
  let h = put("lobe", earAt(0.5, 0.08), earView); gem("lobe", lift(h, 0.006), 0.014, 0x7a1fa2);
  h = put("upper-lobe", earAt(0.4, 0.2), earView); ball("upper-lobe", lift(h, 0.006), 0.011);
  h = put("helix", earAt(0.12, 0.88), earView);
  ring("helix", h.p.clone().addScaledVector(V(0, 0.6, -0.8).normalize(), 0.012 * K), V(0, 0.8, 0.6), 0.03, 0.0065);
  h = put("forward-helix", earAt(0.72, 0.95), earView);
  ball("forward-helix", lift(h, 0.006), 0.009); ball("forward-helix", lift(earAt(0.78, 0.86), 0.006), 0.008);
  ball("forward-helix", lift(earAt(0.82, 0.77), 0.006), 0.007);
  const ia = lift(earAt(0.66, 0.96), 0.03), ib = lift(earAt(0.06, 0.7), 0.03);
  bar("industrial", ia, ib, 0.0055, 0.012); spots.industrial = earView(ia.clone().add(ib).multiplyScalar(0.5));
  h = put("conch", earAt(0.45, 0.45), earView); gem("conch", lift(h, 0.006), 0.015, 0xb3123f);
  h = put("rook", earAt(0.5, 0.75), earView);
  bar("rook", lift(earAt(0.45, 0.8), 0.012), lift(earAt(0.55, 0.68), 0.012), 0.005, 0.01);
  h = put("daith", earAt(0.72, 0.55), earView); ring("daith", lift(h, 0.016).add(V(0, -0.01 * K, 0)), earOut, 0.019, 0.006);
  h = put("tragus", earAt(0.92, 0.35), earView); ball("tragus", lift(h, 0.004), 0.011);
  h = put("anti-tragus", earAt(0.25, 0.28), earView); ball("anti-tragus", lift(h, 0.004), 0.011);
  bar("snug", lift(earAt(0.18, 0.62), 0.01), lift(earAt(0.22, 0.48), 0.01), 0.005, 0.01); spots.snug = earView(earAt(0.2, 0.55).p);
  h = put("orbital", earAt(0.03, 0.5), earView); ring("orbital", h.p.clone().add(V(0, 0, -0.012 * K)), V(0, 1, 0), 0.03, 0.006);

  // face
  const tip = nose.p;
  h = front(cx - 0.03 * H, tip.y - 0.006 * H); spots.nostril = faceView(h.p, 1.1, -0.35); gem("nostril", lift(h, 0.004), 0.011, 0xb3123f);
  h = front(cx, tip.y - 0.016 * H); spots.septum = faceView(h.p, 1.1, 0.15);
  ring("septum", h.p.clone().add(V(0, -0.008 * K, -0.006 * K)), V(0, 0.25, 1), 0.017, 0.0055);
  h = front(cx, eyeY + 0.03 * H); spots.bridge = faceView(h.p, 1.2);
  bar("bridge", lift(h, 0.014).add(V(-0.04 * K, 0, 0)), lift(h, 0.014).add(V(0.04 * K, 0, 0)), 0.005, 0.011);
  h = front(browB.max.x - 0.06 * H, browY); spots.eyebrow = faceView(h.p, 1.2, 0.35);   // her left brow: the bangs cover the right one
  bar("eyebrow", lift(h, 0.012).add(V(0, 0.03 * K, 0)), lift(h, 0.012).add(V(0, -0.025 * K, 0)), 0.005, 0.011);
  h = front(cx - 0.17 * H, mouthY + 0.03 * H); spots.dimple = faceView(h.p, 1.2, -0.35); gem("dimple", lift(h, 0.008), 0.012, 0x7a1fa2);
  // mouth
  h = front(cx, mouthB.min.y - 0.035 * H); spots.labret = faceView(h.p, 1.1); ball("labret", lift(h, 0.008), 0.012);
  h = front(cx, mouthY + 0.014 * H); spots.medusa = faceView(h.p, 1.1); gem("medusa", lift(h, 0.008), 0.011, 0xb3123f);
  h = front(cx + 0.075 * H, mouthY + 0.02 * H); spots.monroe = faceView(h.p, 1.1, 0.2); gem("monroe", lift(h, 0.008), 0.011, 0xd9d4e2);
  for (const sd of [-1, 1]) {
    const sb = front(cx + sd * 0.055 * H, mouthB.min.y);
    ring("snake-bites", lift(sb, 0.014), V(1, 0, 0.55 * sd), 0.02, 0.0055);
  }
  spots["snake-bites"] = faceView(front(cx, mouthB.min.y).p, 1.1, 0.25);

  // body: navel on the bare belly, dermal on the bare chest inside the top's cut-out
  const all = []; model.traverse((o) => o.isMesh && all.push(o));
  // the longest stretch of heights (between y0 and y1) where the first thing seen from the front at x is bare skin
  const bareSkin = (x, y0, y1) => {
    let best = null, start = null, last = null;
    for (let y = y0; y < y1; y += 0.005) {
      rc.set(V(x, y, 5), V(0, 0, -1));
      const f = rc.intersectObjects(all, false)[0];
      const isSkin = f && /Body_00_SKIN/.test(f.object.material.name);
      if (isSkin) { start ??= y; last = y; }
      if ((!isSkin || y + 0.005 >= y1) && start !== null) {
        if (!best || last - start > best[1] - best[0]) best = [start, last];
        start = null;
      }
    }
    return best;
  };
  const bodyFront = (x, y) => cast(all, V(x, y, 5), V(0, 0, -1));
  const belly = bareSkin(cx, FLOOR_Y + 0.55 * TARGET_H, FLOOR_Y + 0.72 * TARGET_H);
  const navel = bodyFront(cx, belly ? belly[0] + 0.18 * (belly[1] - belly[0]) : FLOOR_Y + 0.635 * TARGET_H);
  if (window.__seika) Object.assign(window.__seika, { belly, navel });
  const KB = 0.55;                                            // spacing of the dangly navel piece
  const nv = navel.p;
  ball("navel", nv.clone().add(V(0, 0.05 * KB, 0.016 * KB)), 0.014);
  bar("navel", nv.clone().add(V(0, 0.045 * KB, 0.014 * KB)), nv.clone().add(V(0, -0.012 * KB, 0.016 * KB)), 0.005, 0.006);
  gem("navel", nv.clone().add(V(0, -0.05 * KB, 0.02 * KB)), 0.026, 0x8a1fb0);
  ball("navel", nv.clone().add(V(0, -0.095 * KB, 0.02 * KB)), 0.01);
  spots.navel = { focus: nv, dir: V(0.15, 0.08, 1).normalize(), dist: 1.15 };
  const cut = bareSkin(cx + 0.06, FLOOR_Y + 0.74 * TARGET_H, FLOOR_Y + 0.8 * TARGET_H);       // below the high neck
  const chest = bodyFront(cx + 0.06, cut ? (cut[0] + cut[1]) / 2 : FLOOR_Y + 0.8 * TARGET_H);
  if (window.__seika) Object.assign(window.__seika, { cut, chest });
  gem("dermal", lift(chest, 0.012), 0.022, 0xb3123f);
  spots.dermal = { focus: chest.p, dir: V(0.25, 0.15, 1).normalize(), dist: 0.95 };

  // where the scroll intro starts: a close-up of her eyes
  const eyeC = V(cx, eyeY, irisB.max.z);
  const eyeView = { pos: eyeC.clone().add(V(0.03, 0.02, 2.4 * H)), target: eyeC.clone().add(V(0, -0.02, 0)) };

  return { root, spots, jewelry: J, eyeView, minDistance: 0.25 * H };
}
