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
  // The cells that stick out most are only the outer rim, the back half of the ear. Measured on her model, the whole
  // visible ear runs from that rim to 1.4 times as far forward (where it joins the face), and from a little below the
  // lowest rim cell (bottom of the lobe) to just under the highest one (top of the rim).
  const back = ear.z0, frontZ = ear.z0 + 1.4 * (ear.z1 - ear.z0);
  const bot = ear.y0 - 0.23 * (ear.y1 - ear.y0), top = ear.y0 + 0.97 * (ear.y1 - ear.y0);
  const onEar = (h) => h && h.p.x > rimX - 0.06 * H;
  // U: 0 = back rim .. 1 = front, where the ear joins the face;  W: 0 = bottom of the lobe .. 1 = top of the rim
  // (the same frame as an ear-piercing chart seen from the side). Near the back rim a side ray can slip past the
  // ear onto the side of the head (under the hair), so there a spot must land on the ear itself.
  const earAt = (U, W) => {
    const y = bot + (top - bot) * W;
    const at = (u) => sideHit(y, back + (frontZ - back) * u);
    if (U > 0.3) return at(U);
    for (let k = 0; k < 15; k++) { const h = at(U + k * 0.02); if (onEar(h)) return h; }
    return at(U);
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

  // ear: placed exactly like the pixel-art ear-piercing chart (her left ear seen from the side, face to the left).
  // Each spot is (U, W) read off that chart: U = how far from the back rim to the front, W = how far up from the lobe.
  const EW = frontZ - back;                                   // ear width, for hoop sizes
  // a ring of radius R (ear widths) whose rim runs through the hole; turned towards the viewer like on the chart
  const hoop = (id, at, axis, R, shift, t = 0.0055) => {
    const m = add(id, new THREE.Mesh(new THREE.TorusGeometry(R * EW, t * K, 4, 14), metal()));
    const ax = axis.clone().normalize();
    const inPlane = shift.clone().addScaledVector(ax, -shift.dot(ax)).normalize();   // stay in the ring's plane
    m.position.copy(lift(at, 0.004)).addScaledVector(inPlane, R * EW);
    m.quaternion.setFromUnitVectors(V(0, 0, 1), ax);
    return m;
  };
  // a curved barbell: half a ring between two holes, bulging one way, with a ball on each end
  const curved = (id, a, b, bulge, t = 0.005, ends = 0.009) => {
    const R = a.distanceTo(b) / 2, X = a.clone().sub(b).normalize();
    const Y = bulge.clone().addScaledVector(X, -bulge.dot(X)).normalize(), Z = X.clone().cross(Y);
    const m = add(id, new THREE.Mesh(new THREE.TorusGeometry(R, t * K, 4, 10, Math.PI), metal()));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    ball(id, a, ends); ball(id, b, ends);
  };
  const crystal = 0xf2e9ff;

  // lobes: three hoops hanging from the lobe (the third, highest one carries a little star gem = upper lobe)
  let h = put("lobe", earAt(0.84, 0.16), earView);
  hoop("lobe", h, V(0.7, 0, 0.7), 0.075, V(0, -1, 0));
  hoop("lobe", earAt(0.71, 0.19), V(0.7, 0, 0.7), 0.075, V(0, -1, 0), 0.0065);
  h = put("upper-lobe", earAt(0.56, 0.23), earView);
  hoop("upper-lobe", h, V(0.7, 0, 0.7), 0.075, V(0, -1, 0));
  gem("upper-lobe", lift(h, 0.008), 0.009, crystal);
  // forward helix: a trinity of three little studs at the front of the top rim
  h = put("forward-helix", earAt(0.78, 0.88), earView);
  ball("forward-helix", lift(earAt(0.78, 0.9), 0.005), 0.0065);
  ball("forward-helix", lift(earAt(0.8, 0.86), 0.005), 0.0065);
  ball("forward-helix", lift(earAt(0.76, 0.86), 0.005), 0.0065);
  // rook: curved barbell on the upper inner fold, bulging towards the front
  h = put("rook", earAt(0.68, 0.74), earView);
  curved("rook", lift(earAt(0.66, 0.77), 0.01), lift(earAt(0.69, 0.7), 0.01), V(0, 0, 1));
  // flat: a crown of five crystals on the flat upper part of the ear
  h = put("flat", earAt(0.4, 0.82), earView);
  for (let i = -2; i <= 2; i++) {
    const g = earAt(0.4 - i * 0.042, 0.82 + 0.012 * (2 - Math.abs(i)));
    const m = gem("flat", lift(g, 0.006), 0.009, crystal);
    m.scale.set(0.55, 1.5, 0.55);                              // marquise (long, pointed) shape
    m.lookAt(g.p.clone().add(g.n)); m.rotateZ(-i * 0.22); m.rotateX(Math.PI / 2);
  }
  // helix: two hoops hugging the upper back rim
  h = put("helix", earAt(0.19, 0.85), earView);
  hoop("helix", h, V(0.55, 0.75, 0.35), 0.1, V(0.2, 0.3, -1));
  hoop("helix", earAt(0.16, 0.76), V(0.55, 0.85, 0.2), 0.1, V(0.2, 0, -1), 0.0065);
  // industrial: one long bar across the top, from the front of the rim to the back
  const ia = lift(earAt(0.74, 0.95), 0.012).add(V(0.015 * K, 0, 0)), ib = lift(earAt(0.12, 0.9), 0.012).add(V(0.015 * K, 0, 0));
  bar("industrial", ia, ib, 0.005, 0.01); spots.industrial = earView(ia.clone().add(ib).multiplyScalar(0.5));
  // daith: a ring through the inner fold just above the ear canal, facing out like on the chart
  h = put("daith", earAt(0.8, 0.6), earView);
  hoop("daith", h, V(1, 0, 0.15), 0.1, V(0, -0.15, -1));
  // tragus: stud on the flap in front of the ear canal
  h = put("tragus", earAt(0.89, 0.44), earView); ball("tragus", lift(h, 0.004), 0.01);
  // conch: hoop through the bowl, wrapping round to the back rim
  h = put("conch", earAt(0.42, 0.48), earView);
  hoop("conch", h, V(0.45, 1, 0), 0.22, V(0, 0, -1), 0.006);
  // anti-tragus: small hoop on the bump above the lobe, opposite the tragus
  h = put("anti-tragus", earAt(0.6, 0.33), earView);
  hoop("anti-tragus", h, V(0.8, 0, 0.6), 0.055, V(0, -1, -0.3));
  // snug (not on the chart): short bar on the inner ridge, between the flat and the conch
  h = put("snug", earAt(0.27, 0.62), earView);
  bar("snug", lift(earAt(0.26, 0.67), 0.01), lift(earAt(0.28, 0.57), 0.01), 0.0045, 0.008);
  // orbital (not on the chart): small hoop on the lower back rim
  h = put("orbital", earAt(0.08, 0.5), earView); hoop("orbital", h, V(0.55, 1, 0.1), 0.07, V(0, 0, -1));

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
