// Loads her VRoid model (models/seika.glb, made by tools/make_lowpoly.py) as a PS1-style half body and puts every
// piercing on it. Piercing spots are found on the model (eyes, brows, mouth, nose, ear, belly, chest), so a re-export
// still lines up.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TOP_Y = 2.2, BOTTOM_Y = -1.55;      // the bust fills the stage from here to here (scene units)

// ------------------------------------------------------------------ PS1 look
// The original PlayStation lit models per vertex, snapped vertices to whole screen pixels (the famous wobble),
// mapped textures without perspective correction (they warp), used 15-bit colour with dithering and blocky textures.
const U = {
  uRes: { value: new THREE.Vector2(320, 240) },          // the low render resolution (set by main.js on resize)
  uAmb: { value: new THREE.Color(0x5e4d74) },
  uKeyDir: { value: V(2.5, 4, 4).normalize() }, uKeyCol: { value: new THREE.Color(0xffe2d6).multiplyScalar(0.8) },
  uRimDir: { value: V(-4, 2, -3).normalize() }, uRimCol: { value: new THREE.Color(0xff2a55).multiplyScalar(0.7) },
  uRim2Dir: { value: V(4, 1, -4).normalize() }, uRim2Col: { value: new THREE.Color(0x8a4dff).multiplyScalar(0.5) },
};
const vertexShader = /* glsl */ `
  uniform vec2 uRes; uniform float uLit;
  uniform vec3 uAmb, uKeyDir, uKeyCol, uRimDir, uRimCol, uRim2Dir, uRim2Col;
  varying vec3 vLight; varying vec3 vUvw;
  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec2 g = uRes * 0.5;
    clip.xy = floor(clip.xy / clip.w * g + 0.5) / g * clip.w;     // snap to the low-res pixel grid = vertex wobble
    gl_Position = clip;
    vec3 n = normalize(mat3(modelMatrix) * normal);
    vec3 l = uAmb + uKeyCol * max(dot(n, uKeyDir), 0.0) + uRimCol * max(dot(n, uRimDir), 0.0) + uRim2Col * max(dot(n, uRim2Dir), 0.0);
    vLight = mix(vec3(1.0), min(l, vec3(1.25)), uLit);              // lighting per vertex (gouraud)
    vUvw = vec3(uv * clip.w, clip.w);                                // affine texture mapping: no perspective correction
  }`;
const fragmentShader = /* glsl */ `
  uniform sampler2D map; uniform float uAlphaTest;
  varying vec3 vLight; varying vec3 vUvw;
  float bayer(vec2 p) {
    ivec2 i = ivec2(mod(p, 4.0));
    float m[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
    return m[i.x + i.y * 4] / 16.0;
  }
  void main() {
    vec4 t = texture2D(map, vUvw.xy / vUvw.z);
    if (t.a < uAlphaTest) discard;
    vec4 c = linearToOutputTexel(vec4(t.rgb * vLight, t.a));
    c.rgb = floor(c.rgb * 31.0 + bayer(gl_FragCoord.xy)) / 31.0;   // 15-bit colour with ordered dithering
    gl_FragColor = c;
  }`;
function ps1Material(src, lit) {
  const map = src.map;
  if (map) { map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.needsUpdate = true; }
  const blend = src.transparent;
  return new THREE.ShaderMaterial({
    uniforms: { ...U, map: { value: map }, uLit: { value: lit ? 1 : 0 }, uAlphaTest: { value: blend ? 0.02 : 0.5 } },
    vertexShader, fragmentShader, transparent: blend, depthWrite: !blend, side: src.side, toneMapped: false,
  });
}

export async function loadSeika(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;
  const root = new THREE.Group();
  root.add(model);

  // ---------------------------------------------------------------- materials
  // skin, hair and clothes are lit per vertex; eyes, lashes, brows and mouth are drawn unlit so they stay readable
  model.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const lit = !/EYE|Brow|Eyelash|Eyeline|Mouth/i.test(m.name);
    o.material = ps1Material(m, lit);
    o.material.name = m.name;
    o.renderOrder = m.transparent ? 2 : 0;
    m.dispose();
  });

  // ---------------------------------------------------------------- size: the bust fills the stage
  const box = new THREE.Box3().setFromObject(model);
  const s = (TOP_Y - BOTTOM_Y) / (box.max.y - box.min.y);
  model.scale.setScalar(s);
  model.position.set(-((box.min.x + box.max.x) / 2) * s, BOTTOM_Y - box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
  root.updateMatrixWorld(true);

  const meshes = (re) => { const a = []; model.traverse((o) => o.isMesh && re.test(o.material.name) && a.push(o)); return a; };
  const boxOf = (list) => list.reduce((b, m) => b.union(new THREE.Box3().setFromObject(m)), new THREE.Box3());
  const debug = new URLSearchParams(location.search).has("debug");
  if (debug) window.__seika = { THREE, root, model, meshes, boxOf, s };

  // ---------------------------------------------------------------- landmarks
  const faceSkin = meshes(/Face_00_SKIN/), skin = meshes(/SKIN/), mouthM = meshes(/Mouth/);
  const all = []; model.traverse((o) => o.isMesh && all.push(o));
  const faceB = boxOf(faceSkin), irisB = boxOf(meshes(/EyeIris/)), browB = boxOf(meshes(/Brow/)), mouthB = boxOf(mouthM);
  const H = faceB.max.y - faceB.min.y;                       // face height: the unit for everything on the head
  const cx = (faceB.min.x + faceB.max.x) / 2;                // centre line of the face
  const eyeY = (irisB.min.y + irisB.max.y) / 2, browY = (browB.min.y + browB.max.y) / 2;
  const mouthY = (mouthB.min.y + mouthB.max.y) / 2, chinY = faceB.min.y;

  const rc = new THREE.Raycaster();
  const cast = (targets, origin, dir) => {
    rc.set(origin, dir.clone().normalize());
    const h = rc.intersectObjects(targets, false)[0];
    if (!h) return null;
    return { p: h.point.clone(), n: h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize(), name: h.object.material.name };
  };
  const front = (x, y) => cast([...faceSkin, ...mouthM], V(x, y, 9), V(0, 0, -1));

  // nose tip = the point of the centre line that sticks out most between eyes and mouth
  let nose = null;
  for (let y = eyeY - 0.05 * H; y > mouthY + 0.02 * H; y -= 0.004 * H) {
    const h = front(cx, y);
    if (h && (!nose || h.p.z > nose.p.z)) nose = h;
  }

  // ---------------------------------------------------------------- her left ear (+x side), mapped from the side
  // Cast rays from the side across the side of the head. The ear is where the skin sticks out past the head behind it.
  const sideHit = (y, z) => cast(skin, V(cx + 5, y, z), V(-1, 0, 0));
  const cells = [];
  const step = 0.01 * H;
  for (let y = mouthY; y < browY + 0.1 * H; y += step)
    for (let z = faceB.min.z; z < faceB.max.z; z += step) { const h = sideHit(y, z); if (h) cells.push({ y, z, x: h.p.x }); }
  const rimX = Math.max(...cells.map((c) => c.x));
  const earCells = cells.filter((c) => c.x > rimX - 0.06 * H);           // the head side sits ~0.08 H further in
  const ear = {
    y0: Math.min(...earCells.map((c) => c.y)), y1: Math.max(...earCells.map((c) => c.y)),
    z0: Math.min(...earCells.map((c) => c.z)), z1: Math.max(...earCells.map((c) => c.z)),
  };
  // u: 0 = back rim .. 1 = front (where it joins the face, by the tragus);  w: 0 = bottom of the lobe .. 1 = top of the rim
  // A ray from the side can slip past the ear's edge and hit the side of the head behind it (under the hair), so a spot
  // only counts if it lands on the ear itself; otherwise step towards the middle of the ear until it does.
  const onEar = (h) => h && h.p.x > rimX - 0.06 * H;
  const earAt = (u, w) => {
    const y = ear.y0 + (ear.y1 - ear.y0) * w;
    for (let k = 0; k <= 30; k++) {
      for (const sgn of [1, -1]) {
        const uu = u + sgn * k * 0.02, h = sideHit(y, ear.z0 + (ear.z1 - ear.z0) * uu);
        if (onEar(h)) return h;
      }
    }
    return sideHit(y, ear.z0 + (ear.z1 - ear.z0) * u);
  };
  const earOut = V(1, 0, 0);
  if (debug) Object.assign(window.__seika, { ear, rimX, H, cx, earAt, cells });

  // ---------------------------------------------------------------- jewelry
  const K = H / 1.05;                                          // jewelry size relative to the old (bigger-headed) model
  const metal = () => new THREE.MeshStandardMaterial({ color: 0xd9d4e2, metalness: 1, roughness: 0.22, flatShading: true, emissive: 0x000000 });
  const gemMat = (c = 0xb3123f) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.2, roughness: 0.15, flatShading: true, emissive: c, emissiveIntensity: 0.35 });
  const J = {};
  const add = (id, mesh) => { mesh.userData.pid = id; (J[id] ||= []).push(mesh); root.add(mesh); return mesh; };
  const ball = (id, p, r = 0.012) => { const m = add(id, new THREE.Mesh(new THREE.IcosahedronGeometry(r * K, 0), metal())); m.position.copy(p); return m; };
  const gem = (id, p, r = 0.016, c) => { const m = add(id, new THREE.Mesh(new THREE.OctahedronGeometry(r * K, 0), gemMat(c))); m.position.copy(p); return m; };
  const ring = (id, center, axis, R = 0.03, t = 0.006) => {
    const m = add(id, new THREE.Mesh(new THREE.TorusGeometry(R * K, t * K, 4, 12), metal()));
    m.position.copy(center); m.quaternion.setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()); return m;
  };
  const bar = (id, a, b, r = 0.0055, ends = 0.011) => {
    const m = add(id, new THREE.Mesh(new THREE.CylinderGeometry(r * K, r * K, a.distanceTo(b), 5), metal()));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    ball(id, a, ends); ball(id, b, ends);
  };
  const lift = (h, k) => h.p.clone().addScaledVector(h.n, k * K);     // a little off the skin

  const spots = {};
  const earView = (p, d = 0.95) => ({ focus: p, dir: V(1, 0.12, -0.05).normalize(), dist: d * H });
  const faceView = (p, d = 1.25, sd = 0) => ({ focus: p, dir: V(sd, 0.05, 1).normalize(), dist: d * H });
  const put = (id, h, view) => { spots[id] = view(h.p); return h; };

  // ear: positions follow a standard ear-piercing chart (her left ear seen from the side, face to the front).
  // u: 0 = back rim .. 1 = front by the face;  w: 0 = bottom of the lobe .. 1 = top of the rim
  const EW = ear.z1 - ear.z0;                                 // ear width, for hoop sizes
  // a ring of radius R (ear widths) whose rim passes through the hole. Hoops on the rim are turned a little towards
  // the viewer (an x part in the axis), like on a piercing chart, so they read as rings instead of thin slivers.
  const hoop = (id, at, axis, R, shift, t = 0.0055) => {
    const m = add(id, new THREE.Mesh(new THREE.TorusGeometry(R * EW, t * K, 4, 14), metal()));
    const ax = axis.clone().normalize();
    // move the centre within the ring's own plane, so the ring always runs through the hole (never floats off it)
    const inPlane = shift.clone().addScaledVector(ax, -shift.dot(ax)).normalize();
    m.position.copy(lift(at, 0.004)).addScaledVector(inPlane, R * EW);
    m.quaternion.setFromUnitVectors(V(0, 0, 1), ax);
    return m;
  };
  const down = V(0, -1, 0), back = V(0, 0, -1);

  // lobe: a hoop through the lower lobe; upper lobe: a small gem stud above it
  let h = put("lobe", earAt(0.62, 0.12), earView); hoop("lobe", h, V(0.25, 0, 1), 0.16, down);
  h = put("upper-lobe", earAt(0.42, 0.27), earView); gem("upper-lobe", lift(h, 0.005), 0.011, 0x7a1fa2);
  // helix: two hoops hugging the upper back rim
  h = put("helix", earAt(0.07, 0.8), earView);
  hoop("helix", h, V(0.5, 0.95, 0.3), 0.055, back); hoop("helix", earAt(0.07, 0.68), V(0.5, 1, 0.15), 0.055, back);
  // forward helix: a little triangle of three studs at the front of the top rim
  h = put("forward-helix", earAt(0.85, 0.84), earView);
  ball("forward-helix", lift(h, 0.005), 0.0075);
  ball("forward-helix", lift(earAt(0.88, 0.8), 0.005), 0.0075);
  ball("forward-helix", lift(earAt(0.82, 0.79), 0.005), 0.0075);
  // industrial: one long bar from the front of the top rim to the back of it
  const ia = lift(earAt(0.78, 0.92), 0.012).add(V(0.02 * K, 0, 0)), ib = lift(earAt(0.22, 0.86), 0.012).add(V(0.02 * K, 0, 0));
  bar("industrial", ia, ib, 0.005, 0.011); spots.industrial = earView(ia.clone().add(ib).multiplyScalar(0.5));
  // rook: small hoop hanging from the upper inner fold, behind the forward helix
  h = put("rook", earAt(0.76, 0.74), earView); hoop("rook", h, V(0.35, 0, 1), 0.08, down);
  // flat area / snug: a short bar on the inner ridge towards the back
  h = put("snug", earAt(0.32, 0.6), earView);
  bar("snug", lift(earAt(0.3, 0.67), 0.01), lift(earAt(0.34, 0.53), 0.01), 0.0045, 0.009);
  // daith: hoop through the inner fold just above the ear canal
  h = put("daith", earAt(0.76, 0.6), earView); hoop("daith", h, V(1, 0, 0.15), 0.12, V(0.2, -1, -0.5));
  // tragus: stud on the little flap in front of the ear canal
  h = put("tragus", earAt(0.93, 0.47), earView); ball("tragus", lift(h, 0.004), 0.011);
  // conch: hoop through the middle of the bowl, wrapping round the back rim
  h = put("conch", earAt(0.42, 0.5), earView); hoop("conch", h, V(0.9, 1, 0), 0.2, back, 0.006);
  // anti-tragus: small hoop on the bump above the lobe, opposite the tragus
  h = put("anti-tragus", earAt(0.64, 0.41), earView); hoop("anti-tragus", h, V(0.6, 0, 1), 0.07, V(0, -1, -0.4));
  // orbital: hoop through two holes on the lower back rim
  h = put("orbital", earAt(0.07, 0.42), earView); hoop("orbital", h, V(0.5, 1, 0.1), 0.055, back);

  // face
  const tip = nose.p;
  h = front(cx - 0.03 * H, tip.y - 0.006 * H); spots.nostril = faceView(h.p, 1.1, -0.35); gem("nostril", lift(h, 0.004), 0.011, 0xb3123f);
  h = front(cx, tip.y - 0.016 * H); spots.septum = faceView(h.p, 1.1, 0.15);
  ring("septum", h.p.clone().add(V(0, -0.008 * K, -0.006 * K)), V(0, 0.25, 1), 0.017, 0.0055);
  h = front(cx, eyeY + 0.03 * H); spots.bridge = faceView(h.p, 1.2);
  bar("bridge", lift(h, 0.014).add(V(-0.04 * K, 0, 0)), lift(h, 0.014).add(V(0.04 * K, 0, 0)), 0.005, 0.011);
  h = front(browB.max.x - 0.06 * H, browY); spots.eyebrow = faceView(h.p, 1.2, 0.35);   // her left brow: bangs cover the right one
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
  // the longest stretch of heights (y0..y1) where the first thing seen from the front at x is bare skin, not clothes
  const bareSkin = (x, y0, y1) => {
    let best = null, start = null, last = null;
    for (let y = y0; y < y1; y += 0.01 * H) {
      const f = cast(all, V(x, y, 9), V(0, 0, -1));
      const isSkin = f && /Body_00_SKIN/.test(f.name);
      if (isSkin) { start ??= y; last = y; }
      if ((!isSkin || y + 0.01 * H >= y1) && start !== null) {
        if (!best || last - start > best[1] - best[0]) best = [start, last];
        start = null;
      }
    }
    return best;
  };
  const bodyFront = (x, y) => cast(all, V(x, y, 9), V(0, 0, -1));
  const belly = bareSkin(cx, chinY - 2.8 * H, chinY - 1.0 * H);
  const navel = bodyFront(cx, belly ? belly[0] + 0.32 * (belly[1] - belly[0]) : chinY - 1.7 * H);
  const nv = navel.p, D = 0.25 * H;                           // D spaces out the dangly navel piece
  ball("navel", nv.clone().add(V(0, 0.2 * D, 0.06 * D)), 0.014);
  bar("navel", nv.clone().add(V(0, 0.18 * D, 0.055 * D)), nv.clone().add(V(0, -0.05 * D, 0.06 * D)), 0.005, 0.006);
  gem("navel", nv.clone().add(V(0, -0.2 * D, 0.08 * D)), 0.026, 0x8a1fb0);
  ball("navel", nv.clone().add(V(0, -0.38 * D, 0.08 * D)), 0.01);
  spots.navel = { focus: nv, dir: V(0.15, 0.08, 1).normalize(), dist: 2.2 * H };
  const cut = bareSkin(cx + 0.13 * H, chinY - 1.1 * H, chinY - 0.15 * H);
  const chest = bodyFront(cx + 0.13 * H, cut ? (cut[0] + cut[1]) / 2 : chinY - 0.55 * H);
  gem("dermal", lift(chest, 0.012), 0.022, 0xb3123f);
  spots.dermal = { focus: chest.p, dir: V(0.25, 0.15, 1).normalize(), dist: 1.9 * H };
  if (debug) Object.assign(window.__seika, { belly, cut, navel, chest });

  // where the scroll intro starts: a close-up of her eyes
  const eyeC = V(cx, eyeY, irisB.max.z);
  const eyeView = { pos: eyeC.clone().add(V(0.03, 0.02, 2.4 * H)), target: eyeC.clone().add(V(0, -0.02, 0)) };

  return {
    root, spots, jewelry: J, eyeView, minDistance: 0.25 * H,
    halfBody: true,
    ps1: { pixel: 3, setRes: (w, h) => U.uRes.value.set(w, h) },
  };
}
