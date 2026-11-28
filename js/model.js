// Builds the low-poly gothic anime character and every piece of jewelry, all from code (no model files).
// Faceted look = flatShading + low segment counts.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, flatShading: true, ...o });
const M = {
  skin: mat(0xf1d5cf, { roughness: 0.68 }),
  skinShade: mat(0xd9aaa6),
  blush: new THREE.MeshBasicMaterial({ color: 0xff7f9a, transparent: true, opacity: 0.28, depthWrite: false }),
  lips: mat(0x5c0f1f, { roughness: 0.45 }),
  hair: mat(0x16111e, { roughness: 0.55 }),
  hairShine: mat(0x2c2140, { roughness: 0.45 }),
  cloth: mat(0x0f0c14, { roughness: 0.85 }),
  lace: mat(0x3d1a4f, { roughness: 0.6 }),
  eyeWhite: new THREE.MeshBasicMaterial({ color: 0xf8f1f4 }),
  iris: new THREE.MeshBasicMaterial({ color: 0xa3163e }),
  irisDark: new THREE.MeshBasicMaterial({ color: 0x3b0614 }),
  pupil: new THREE.MeshBasicMaterial({ color: 0x0b0206 }),
  shine: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  liner: new THREE.MeshBasicMaterial({ color: 0x07050a }),
  stone: mat(0x1a1520, { roughness: 0.9 }),
};

// raycast helper: where a ray hits a mesh, plus the surface normal in world space
const ray = new THREE.Raycaster();
function hit(mesh, origin, dir) {
  ray.set(origin, dir.clone().normalize());
  const h = ray.intersectObject(mesh, false)[0];
  if (!h) return null;
  const n = h.face.normal.clone().transformDirection(mesh.matrixWorld).normalize();
  return { p: h.point.clone(), n };
}

export function buildScene() {
  const root = new THREE.Group();
  const HEAD_Y = 1.55;

  // ---------------------------------------------------------------- body
  const lathe = (pts, seg, m, sz = 0.78) => {
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    g.scale(1, 1, sz);
    const mesh = new THREE.Mesh(g, m);
    root.add(mesh);
    return mesh;
  };
  const torso = lathe([[0.001, -1.2], [0.4, -1.18], [0.42, -1.0], [0.36, -0.7], [0.31, -0.45], [0.33, -0.15],
                       [0.39, 0.12], [0.43, 0.38], [0.4, 0.58], [0.22, 0.72], [0.13, 0.78], [0.001, 0.8]], 10, M.skin);
  // gothic corset-style crop top + lace trim
  lathe([[0.345, -0.3], [0.35, -0.15], [0.4, 0.1], [0.445, 0.36], [0.4, 0.5]], 10, M.cloth, 0.8);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.022, 4, 10), M.lace);
  trim.rotation.x = Math.PI / 2; trim.scale.set(1, 0.8, 1); trim.position.y = -0.3; root.add(trim);
  for (let i = -2; i <= 2; i++) {                      // corset lacing on the front
    const x = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.01), M.lace);
    x.position.set(0, -0.2 + (i + 2) * 0.12, 0.29 + (i + 2) * 0.02);
    x.rotation.z = i % 2 ? 0.5 : -0.5; root.add(x);
  }
  // skirt
  lathe([[0.64, -1.42], [0.52, -1.15], [0.44, -0.95], [0.375, -0.72]], 10, M.cloth, 0.85);   // points bottom->top so faces point outward
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.635, 0.025, 4, 10), M.lace);
  skirtTrim.rotation.x = Math.PI / 2; skirtTrim.scale.set(1, 0.85, 1); skirtTrim.position.y = -1.42; root.add(skirtTrim);
  // shoulders + arms (with black arm warmers)
  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 5), M.skin);
    sh.position.set(0.42 * s, 0.56, 0); root.add(sh);
    const limb = (a, b, r1, r2, m) => {
      const len = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(r2, r1, len, 6);
      const mesh = new THREE.Mesh(g, m);
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      root.add(mesh);
    };
    const shoulder = V(0.47 * s, 0.55, 0), elbow = V(0.58 * s, -0.12, -0.02), wrist = V(0.6 * s, -0.78, 0.06);
    limb(shoulder, elbow, 0.1, 0.075, M.skin);
    limb(elbow, wrist, 0.075, 0.055, M.cloth);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), M.skin);
    hand.scale.set(0.8, 1.3, 0.6); hand.position.copy(wrist).add(V(0, -0.08, 0)); root.add(hand);
  }
  // neck + choker with a little cross
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.5, 8), M.skin);
  neck.position.y = 0.98; root.add(neck);
  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 4, 12), M.cloth);
  choker.rotation.x = Math.PI / 2; choker.position.y = 0.92; root.add(choker);

  // ---------------------------------------------------------------- head (anime proportions: pointed chin)
  const hg = new THREE.SphereGeometry(0.5, 14, 11);
  const pos = hg.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y < 0) {
      const k = Math.pow(-y / 0.5, 1.5);
      x *= 1 - 0.42 * k; z *= 1 - 0.2 * k;
      if (z > 0) z += 0.05 * k;                         // chin forward a touch
    }
    if (z < 0) z *= 1.06;                               // fuller back of head
    pos.setXYZ(i, x * 0.95, y * 1.12, z);
  }
  hg.computeVertexNormals();
  const head = new THREE.Mesh(hg, M.skin);
  head.position.y = HEAD_Y; root.add(head);
  root.updateMatrixWorld(true);

  const face = (x, y) => hit(head, V(x, y, 3), V(0, 0, -1));
  const place = (obj, h, out = 0.004) => {
    obj.position.copy(h.p).addScaledVector(h.n, out);
    obj.lookAt(h.p.clone().add(h.n));
    root.add(obj);
    return obj;
  };

  // eyes: big anime eyes with winged liner
  const EYE_Y = HEAD_Y - 0.02;
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    const white = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), M.eyeWhite); white.scale.set(1.05, 1.2, 1); e.add(white);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.064, 10), M.iris); iris.scale.set(0.85, 1.2, 1); iris.position.set(0.006 * s, -0.008, 0.002); e.add(iris);
    const irisD = new THREE.Mesh(new THREE.CircleGeometry(0.064, 10, 0, Math.PI), M.irisDark); irisD.scale.set(0.85, 0.7, 1); irisD.position.set(0.006 * s, 0.0, 0.003); e.add(irisD);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.026, 8), M.pupil); pupil.scale.set(0.8, 1.3, 1); pupil.position.set(0.006 * s, -0.01, 0.004); e.add(pupil);
    const sh1 = new THREE.Mesh(new THREE.CircleGeometry(0.016, 6), M.shine); sh1.position.set(-0.02, 0.03, 0.005); e.add(sh1);
    const sh2 = new THREE.Mesh(new THREE.CircleGeometry(0.008, 5), M.shine); sh2.position.set(0.025, -0.035, 0.005); e.add(sh2);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.026, 0.01), M.liner); lid.position.set(0, 0.098, 0.004); lid.rotation.z = -0.12 * s; e.add(lid);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.01), M.liner); wing.position.set(0.108 * s, 0.11, 0.004); wing.rotation.z = 0.5 * s; e.add(wing);
    place(e, face(0.17 * s, EYE_Y), 0.006);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.015), M.hair);
    place(brow, face(0.17 * s, EYE_Y + 0.15), 0.006).rotateZ(-0.1 * s);
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), M.blush); blush.scale.set(1.4, 0.6, 1);
    place(blush, face(0.24 * s, EYE_Y - 0.14), 0.006);
  }
  // nose + lips
  const NOSE_Y = HEAD_Y - 0.17;
  const noseHit = face(0, NOSE_Y);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 4), M.skinShade);
  nose.position.copy(noseHit.p).add(V(0, 0, 0.018)); nose.rotation.x = Math.PI * 0.62; root.add(nose);
  const noseTip = nose.position.clone().add(V(0, -0.02, 0.022));
  const LIP_Y = HEAD_Y - 0.29;
  const lipHit = face(0, LIP_Y);
  const lipU = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 4), M.lips); lipU.scale.set(1.25, 0.32, 0.45);
  lipU.position.copy(lipHit.p).add(V(0, 0.012, 0.004)); root.add(lipU);
  const lipL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 4), M.lips); lipL.scale.set(1.15, 0.42, 0.5);
  lipL.position.copy(lipHit.p).add(V(0, -0.016, 0.004)); root.add(lipL);

  // ---------------------------------------------------------------- ear (left of screen = model's right; +x side)
  const ear = new THREE.Group();
  const earHit = hit(head, V(3, HEAD_Y - 0.05, -0.04), V(-1, 0, 0));
  ear.position.copy(earHit.p).add(V(-0.02, 0, 0));
  ear.rotation.set(-0.18, 0.12, -0.12);
  root.add(ear);
  const blob = (r, scale, p, m = M.skin, wseg = 7, hseg = 5) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, wseg, hseg), m);
    s.scale.set(...scale); s.position.set(...p); ear.add(s); return s;
  };
  const tube = (pts, r, m = M.skin, seg = 18) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
    ear.add(new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, 5, false), m));
    return c;
  };
  blob(1, [0.045, 0.2, 0.15], [0.0, 0.02, -0.05]);                                  // ear shell
  blob(1, [0.02, 0.075, 0.065], [0.036, -0.01, -0.025], M.skinShade);               // concha bowl
  const helixC = tube([[0.02, 0.17, 0.09], [0.04, 0.225, 0.02], [0.05, 0.22, -0.08], [0.052, 0.16, -0.16],
                       [0.052, 0.06, -0.2], [0.05, -0.04, -0.18], [0.047, -0.12, -0.12], [0.04, -0.17, -0.06]], 0.03);
  tube([[0.048, 0.15, -0.03], [0.056, 0.09, -0.1], [0.057, 0.0, -0.125], [0.052, -0.08, -0.095]], 0.019);   // anti-helix
  tube([[0.048, 0.15, -0.03], [0.044, 0.14, 0.035]], 0.016);                                                  // upper crus
  tube([[0.02, 0.17, 0.09], [0.04, 0.1, 0.065], [0.046, 0.05, 0.03]], 0.02);                                  // helix root (daith fold)
  blob(1, [0.036, 0.068, 0.062], [0.028, -0.2, -0.03]);                             // lobe
  blob(1, [0.03, 0.04, 0.026], [0.04, -0.035, 0.072]);                              // tragus
  blob(1, [0.024, 0.03, 0.03], [0.05, -0.1, -0.075]);                               // anti-tragus
  ear.updateMatrixWorld(true);
  const E = (x, y, z) => ear.localToWorld(V(x, y, z));
  const earOut = V(1, 0, 0).transformDirection(ear.matrixWorld);           // direction pointing out of the ear

  // ---------------------------------------------------------------- hair (tucked behind the ear so every ear piercing shows)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.545, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), M.hair);
  cap.scale.set(0.97, 1.1, 1.0); cap.position.set(0, HEAD_Y + 0.02, -0.02); cap.rotation.x = -0.32; root.add(cap);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 9), M.hair);
  back.scale.set(0.86, 1.08, 0.82); back.position.set(0, HEAD_Y + 0.02, -0.14); root.add(back);
  const spike = (len, r, p, rx, rz, m = M.hair, ry = 0) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, len, 4), m);
    c.position.copy(p); c.rotation.set(Math.PI + rx, ry, rz); root.add(c); return c;
  };
  for (let a = -58; a <= 58; a += 14.5) {               // bangs
    const t = (a * Math.PI) / 180;
    const len = 0.34 - Math.abs(a) * 0.0012;
    spike(len, 0.1, V(Math.sin(t) * 0.42, HEAD_Y + 0.33, Math.cos(t) * 0.42 + 0.02), -0.28, -t * 0.35, a % 29 === 0 ? M.hairShine : M.hair);
  }
  for (let a = 118; a <= 242; a += 15.5) {              // long hair down the back, behind the ears
    const t = (a * Math.PI) / 180;
    const len = 1.55 - Math.abs(180 - a) * 0.004;
    spike(len, 0.15, V(Math.sin(t) * 0.38, HEAD_Y - 0.55, Math.cos(t) * 0.34 - 0.06), 0.08 * Math.cos(t), -0.12 * Math.sin(t), a % 31 < 8 ? M.hairShine : M.hair);
  }
  // hime-cut side locks, placed BEHIND the ear line
  for (const s of [-1, 1]) spike(0.95, 0.09, V(0.41 * s, HEAD_Y - 0.32, -0.17), 0.05, 0.1 * s);

  // ---------------------------------------------------------------- navel + collarbone
  const belly = hit(torso, V(0, -0.5, 3), V(0, 0, -1));
  const navelDip = new THREE.Mesh(new THREE.CircleGeometry(0.022, 8), M.skinShade);
  navelDip.scale.set(0.7, 1.2, 1); place(navelDip, belly, 0.003);
  const collar = hit(torso, V(0.17, 0.62, 3), V(0, 0, -1));
  // pedestal
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.18, 10), M.stone);
  ped.position.y = -1.52; root.add(ped);

  // ---------------------------------------------------------------- jewelry
  const metal = () => new THREE.MeshStandardMaterial({ color: 0xd9d4e2, metalness: 1, roughness: 0.22, flatShading: true, emissive: 0x000000 });
  const gemMat = (c = 0xb3123f) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.2, roughness: 0.15, flatShading: true, emissive: c, emissiveIntensity: 0.35 });
  const J = {};                                          // id -> meshes
  const add = (id, mesh) => { mesh.userData.pid = id; (J[id] ||= []).push(mesh); root.add(mesh); return mesh; };
  const ball = (id, p, r = 0.012) => { const m = add(id, new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), metal())); m.position.copy(p); return m; };
  const gem = (id, p, r = 0.016, c) => { const m = add(id, new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), gemMat(c))); m.position.copy(p); return m; };
  const ring = (id, center, axis, R = 0.03, t = 0.006) => {
    const m = add(id, new THREE.Mesh(new THREE.TorusGeometry(R, t, 5, 18), metal()));
    m.position.copy(center); m.quaternion.setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()); return m;
  };
  const bar = (id, a, b, r = 0.0055, ends = 0.011) => {
    const m = add(id, new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), metal()));
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    ball(id, a, ends); ball(id, b, ends);
  };
  const out = (p, k = 0.012) => p.clone().addScaledVector(earOut, k);
  const rimRing = (id, t, R) => {                       // a hoop hugging the rim of the helix curve
    const lp = helixC.getPoint(t);
    const p = ear.localToWorld(lp.clone());
    const tan = helixC.getTangent(t).transformDirection(ear.matrixWorld);       // ring axis follows the rim
    const rimOut = V(0, lp.y - 0.02, lp.z + 0.05).normalize().transformDirection(ear.matrixWorld);  // away from ear center
    ring(id, p.clone().addScaledVector(rimOut, R * 0.55), tan, R, 0.0065);
    return p;
  };

  const spots = {};
  const earView = (p, d = 1.45) => ({ focus: p, dir: earOut.clone().add(V(0, 0.12, 0.28)).normalize(), dist: d });
  const faceView = (p, d = 1.7, side = 0) => ({ focus: p, dir: V(side, 0.05, 1).normalize(), dist: d });

  // ear
  let p = E(0.068, -0.205, -0.02); gem("lobe", p, 0.014, 0x7a1fa2); spots.lobe = earView(p);
  p = E(0.066, -0.16, -0.075); ball("upper-lobe", p, 0.011); spots["upper-lobe"] = earView(p);
  p = rimRing("helix", 0.36, 0.034); spots.helix = earView(p);
  p = E(0.05, 0.155, 0.1); ball("forward-helix", out(p, 0.004), 0.009); ball("forward-helix", out(E(0.05, 0.12, 0.095), 0.004), 0.008);
  ball("forward-helix", out(E(0.048, 0.088, 0.085), 0.004), 0.007); spots["forward-helix"] = earView(p);
  const ia = out(E(0.04, 0.215, 0.05), 0.03), ib = out(E(0.052, 0.12, -0.185), 0.03);
  bar("industrial", ia, ib, 0.0055, 0.012); spots.industrial = earView(ia.clone().add(ib).multiplyScalar(0.5));
  p = E(0.06, -0.01, -0.035); gem("conch", out(p, 0.004), 0.015, 0xb3123f); spots.conch = earView(p);
  p = E(0.07, 0.115, -0.065);
  bar("rook", out(E(0.068, 0.145, -0.05), 0.012), out(E(0.07, 0.085, -0.08), 0.012), 0.005, 0.01); spots.rook = earView(p);
  p = E(0.05, 0.045, 0.03); ring("daith", out(p, 0.02).add(V(0, -0.018, 0)), earOut, 0.026, 0.0065); spots.daith = earView(p);
  p = E(0.072, -0.035, 0.075); ball("tragus", out(p, 0.002), 0.011); spots.tragus = earView(p);
  p = E(0.076, -0.1, -0.08); ball("anti-tragus", out(p, 0.002), 0.011); spots["anti-tragus"] = earView(p);
  bar("snug", out(E(0.075, 0.04, -0.12), 0.01), out(E(0.073, -0.03, -0.115), 0.01), 0.005, 0.01);
  spots.snug = earView(E(0.075, 0.005, -0.12));
  p = rimRing("orbital", 0.72, 0.045); spots.orbital = earView(p);

  // face
  const tip = noseTip.clone();
  p = tip.clone().add(V(-0.036, -0.004, -0.016)); gem("nostril", p, 0.011, 0xb3123f); spots.nostril = faceView(p, 1.5, -0.35);
  p = tip.clone().add(V(0, -0.04, -0.012)); ring("septum", p, V(0, 0.25, 1), 0.028, 0.0065); spots.septum = faceView(p, 1.5, 0.15);
  const br = face(0, EYE_Y + 0.02);
  bar("bridge", br.p.clone().add(V(-0.045, 0, 0.02)), br.p.clone().add(V(0.045, 0, 0.02)), 0.005, 0.011); spots.bridge = faceView(br.p, 1.6);
  const eb = face(-0.26, EYE_Y + 0.16);
  bar("eyebrow", eb.p.clone().addScaledVector(eb.n, 0.012).add(V(0, 0.035, 0)), eb.p.clone().addScaledVector(eb.n, 0.012).add(V(0, -0.025, 0)), 0.005, 0.011);
  spots.eyebrow = faceView(eb.p, 1.6, -0.3);
  const dm = face(-0.2, LIP_Y + 0.03); gem("dimple", dm.p.clone().addScaledVector(dm.n, 0.008), 0.012, 0x7a1fa2); spots.dimple = faceView(dm.p, 1.6, -0.35);
  // mouth
  const lb = face(0, LIP_Y - 0.08); ball("labret", lb.p.clone().addScaledVector(lb.n, 0.008), 0.012); spots.labret = faceView(lb.p, 1.45);
  const md = face(0, LIP_Y + 0.05); gem("medusa", md.p.clone().addScaledVector(md.n, 0.008), 0.011, 0xb3123f); spots.medusa = faceView(md.p, 1.45);
  const mo = face(0.075, LIP_Y + 0.055); gem("monroe", mo.p.clone().addScaledVector(mo.n, 0.008), 0.011, 0xd9d4e2); spots.monroe = faceView(mo.p, 1.45, 0.2);
  for (const s of [-1, 1]) {
    const sb = face(0.052 * s, LIP_Y - 0.045);
    ring("snake-bites", sb.p.clone().addScaledVector(sb.n, 0.014), V(1, 0, 0.55 * s), 0.022, 0.0055);
  }
  spots["snake-bites"] = faceView(face(0, LIP_Y - 0.045).p, 1.45, 0.25);
  // body
  const nv = belly.p.clone();
  ball("navel", nv.clone().add(V(0, 0.05, 0.016)), 0.014);
  bar("navel", nv.clone().add(V(0, 0.045, 0.014)), nv.clone().add(V(0, -0.012, 0.016)), 0.005, 0.006);
  gem("navel", nv.clone().add(V(0, -0.05, 0.02)), 0.026, 0x8a1fb0);
  ball("navel", nv.clone().add(V(0, -0.095, 0.02)), 0.01);
  spots.navel = { focus: nv, dir: V(0.15, 0.08, 1).normalize(), dist: 2.6 };
  gem("dermal", collar.p.clone().addScaledVector(collar.n, 0.012), 0.022, 0xb3123f);
  spots.dermal = { focus: collar.p, dir: V(0.25, 0.15, 1).normalize(), dist: 2.2 };

  return { root, spots, jewelry: J, headY: HEAD_Y };
}
