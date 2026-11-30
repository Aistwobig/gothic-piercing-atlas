// Builds the gothic anime character and every piece of jewelry, all from code (no model files).
// Style: chunky "game anime" look: smooth cel (toon) shading, hand-painted face decals, choppy layered bob,
// slightly big head and chunky gloved hands.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 3-step light ramp = soft anime cel shading
const ramp = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o });

const M = {
  skin: toon(0xefc8b4),
  skinShade: toon(0xd9a491),
  hair: toon(0x1c1426),
  hairShine: toon(0x3a2a55),
  cloth: toon(0x17121d),
  lace: toon(0x4a2160),
  glove: toon(0x221a2b),
  cuff: toon(0xb3123f),
  cuffStripe: toon(0xd9d4e2),
  belt: toon(0x3a2418),
  buckle: new THREE.MeshStandardMaterial({ color: 0xcfc9d8, metalness: 1, roughness: 0.3 }),
  stone: toon(0x1a1520),
};

// ---------------------------------------------------------------- painted face decals (canvas textures)
function paint(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const eyeTex = (mirror) => paint(256, 256, (g) => {
  if (mirror) { g.translate(256, 0); g.scale(-1, 1); }
  const opening = () => {
    g.beginPath(); g.moveTo(44, 132);
    g.bezierCurveTo(70, 60, 170, 46, 214, 104);                    // upper lid
    g.bezierCurveTo(196, 196, 90, 216, 44, 132);                   // lower lid
    g.closePath();
  };
  g.save(); opening(); g.fillStyle = "#fbf3f1"; g.fill(); g.clip();
  const ir = g.createLinearGradient(0, 70, 0, 210);              // iris: deep garnet, lighter at the bottom
  ir.addColorStop(0, "#1e0410"); ir.addColorStop(0.55, "#7c1232"); ir.addColorStop(1, "#e0476d");
  g.fillStyle = ir; g.beginPath(); g.ellipse(132, 138, 50, 64, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#14020a"; g.lineWidth = 5; g.stroke();
  g.fillStyle = "#12030a"; g.beginPath(); g.ellipse(132, 142, 19, 28, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(60,15,40,.38)"; g.fillRect(0, 0, 256, 96);  // lid shadow over the top of the eye
  g.fillStyle = "#fff"; g.beginPath(); g.ellipse(110, 108, 17, 15, -0.3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(158, 172, 7, 0, Math.PI * 2); g.fill();
  g.restore();
  // thick upper lash line with a gothic flick at the outer corner
  g.strokeStyle = "#0b0610"; g.lineCap = "round"; g.lineJoin = "round";
  g.lineWidth = 15; g.beginPath(); g.moveTo(40, 136); g.bezierCurveTo(70, 60, 170, 46, 214, 104); g.stroke();
  g.fillStyle = "#0b0610"; g.beginPath(); g.moveTo(200, 86); g.lineTo(246, 66); g.lineTo(214, 112); g.closePath(); g.fill();
  g.lineWidth = 4; g.beginPath(); g.moveTo(150, 196); g.quadraticCurveTo(190, 182, 208, 140); g.stroke();   // lower lash
});
const browTex = paint(128, 40, (g) => {
  g.strokeStyle = "#1a1020"; g.lineCap = "round";
  g.lineWidth = 7; g.beginPath(); g.moveTo(10, 28); g.quadraticCurveTo(60, 8, 118, 20); g.stroke();
});
const mouthTex = paint(128, 64, (g) => {
  g.fillStyle = "#6e1230";                                        // dark plum lipstick, small closed smile
  g.beginPath(); g.moveTo(26, 26); g.quadraticCurveTo(64, 50, 102, 26); g.quadraticCurveTo(64, 38, 26, 26); g.fill();
  g.strokeStyle = "#3b0716"; g.lineWidth = 3.5; g.lineCap = "round";
  g.beginPath(); g.moveTo(24, 24); g.quadraticCurveTo(64, 46, 104, 24); g.stroke();
});
const blushTex = paint(128, 64, (g) => {
  g.save(); g.scale(1, 0.5);                               // soft oval, fading out well before the edges
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 58);
  r.addColorStop(0, "rgba(255,105,140,.5)"); r.addColorStop(1, "rgba(255,105,140,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.restore();
  g.strokeStyle = "rgba(214,70,105,.7)"; g.lineWidth = 3; g.lineCap = "round";
  for (const x of [48, 62, 76]) { g.beginPath(); g.moveTo(x + 6, 24); g.lineTo(x - 2, 40); g.stroke(); }
});
const decalMat = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
// a plane bent to follow the round face so the edges don't sink into the head
function decal(map, w, h, bend = 0.5) {
  const g = new THREE.PlaneGeometry(w, h, 8, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getX(i) ** 2 + p.getY(i) ** 2) / (2 * bend));
  return new THREE.Mesh(g, decalMat(map));
}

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
  const HEAD_Y = 1.6;
  const K = 1.12;                                         // head size: a bit big, like a game anime character

  // ---------------------------------------------------------------- body
  const lathe = (pts, seg, m, sz = 0.78, pleats = 0) => {
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    if (pleats) {                                          // ripple the skirt into pleats, deeper toward the hem
      const p = g.attributes.position, top = pts[pts.length - 1][1], bot = pts[0][1];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
        const k = 1 + pleats * ((top - y) / (top - bot)) * Math.cos(Math.atan2(z, x) * 14);
        p.setX(i, x * k); p.setZ(i, z * k);
      }
    }
    g.scale(1, 1, sz);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    root.add(mesh);
    return mesh;
  };
  const torso = lathe([[0.001, -1.2], [0.4, -1.18], [0.42, -1.0], [0.36, -0.7], [0.31, -0.45], [0.33, -0.15],
                       [0.39, 0.12], [0.43, 0.38], [0.4, 0.58], [0.22, 0.72], [0.13, 0.78], [0.001, 0.8]], 28, M.skin);
  // gothic corset crop top + lace trim
  lathe([[0.345, -0.3], [0.35, -0.15], [0.4, 0.1], [0.445, 0.36], [0.4, 0.5]], 28, M.cloth, 0.8);
  const ringAt = (r, tube, y, m, sz) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 40), m);
    t.rotation.x = Math.PI / 2; t.scale.set(1, sz, 1); t.position.y = y; root.add(t); return t;
  };
  ringAt(0.347, 0.022, -0.3, M.lace, 0.8);
  ringAt(0.405, 0.02, 0.5, M.lace, 0.8);
  for (const s of [-1, 1]) {                             // little straps over the shoulders
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 16, Math.PI), M.cloth);
    st.position.set(0.28 * s, 0.5, 0.0); st.rotation.y = Math.PI / 2; st.scale.set(1, 0.9, 1.6); root.add(st);
  }
  for (let i = -2; i <= 2; i++) {                        // corset lacing on the front
    const x = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.012), M.lace);
    x.position.set(0, -0.2 + (i + 2) * 0.12, 0.29 + (i + 2) * 0.02);
    x.rotation.z = i % 2 ? 0.5 : -0.5; root.add(x);
  }
  // pleated skirt (points bottom->top so faces point outward)
  lathe([[0.66, -1.42], [0.54, -1.15], [0.45, -0.95], [0.375, -0.72]], 84, M.cloth, 0.85, 0.06);
  ringAt(0.66, 0.025, -1.42, M.lace, 0.85);
  // chunky belt + square buckle (like a work belt, but goth)
  ringAt(0.39, 0.045, -0.74, M.belt, 0.84);
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 4, 4), M.buckle);
  buckle.rotation.z = Math.PI / 4; buckle.position.set(0, -0.74, 0.345); root.add(buckle);

  // ---------------------------------------------------------------- arms: one waving-ready at the side, one hand on the hip
  const limb = (a, b, r1, r2, m) => {
    const g = new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), 14);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    root.add(mesh); return mesh;
  };
  const joint = (p, r, m) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); s.position.copy(p); root.add(s); return s; };
  const hand = (wrist, dir, side) => {                   // chunky mitten hand with a thumb (fingerless-glove look)
    const g = new THREE.Group(); g.position.copy(wrist);
    g.quaternion.setFromUnitVectors(V(0, -1, 0), dir.clone().normalize());
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), M.glove);
    palm.scale.set(1.0, 1.15, 0.6); palm.position.y = -0.07; g.add(palm);
    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.05, 4, 10), M.skin);
    fingers.scale.set(1.25, 1, 0.65); fingers.position.y = -0.155; g.add(fingers);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), M.glove);
    thumb.position.set(0.06 * side, -0.07, 0.03); thumb.rotation.z = 0.7 * side; g.add(thumb);
    root.add(g);
  };
  for (const s of [-1, 1]) {
    joint(V(0.42 * s, 0.56, 0), 0.15, M.skin);
    const shoulder = V(0.47 * s, 0.55, 0);
    const onHip = s === -1;
    const elbow = onHip ? V(-0.74, -0.05, -0.04) : V(0.58, -0.12, -0.02);
    const wrist = onHip ? V(-0.47, -0.52, 0.08) : V(0.6, -0.78, 0.06);
    limb(shoulder, elbow, 0.1, 0.08, M.skin);
    joint(elbow, 0.08, M.cloth);
    limb(elbow, wrist, 0.082, 0.062, M.cloth);           // black arm warmer
    const cdir = wrist.clone().sub(elbow).normalize();   // striped cuff at the wrist
    const c1 = limb(wrist.clone().addScaledVector(cdir, -0.09), wrist.clone().addScaledVector(cdir, -0.01), 0.075, 0.075, M.cuff);
    const c2 = limb(wrist.clone().addScaledVector(cdir, -0.06), wrist.clone().addScaledVector(cdir, -0.04), 0.078, 0.078, M.cuffStripe);
    c1.userData.deco = c2.userData.deco = true;
    hand(wrist, onHip ? V(0.35, -0.6, 0.1) : V(0, -1, 0.05), s);
  }
  // neck + choker with a little cross
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.5, 16), M.skin);
  neck.position.y = 0.98; root.add(neck);
  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.022, 8, 24), M.cloth);
  choker.rotation.x = Math.PI / 2; choker.position.y = 0.93; root.add(choker);
  for (const [w, h, y] of [[0.016, 0.07, 0.885], [0.045, 0.016, 0.895]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), M.buckle); b.position.set(0, y, 0.135); root.add(b);
  }

  // ---------------------------------------------------------------- head (big, round cheeks, small pointed chin)
  const hg = new THREE.SphereGeometry(0.5, 40, 30);
  const pos = hg.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y < 0) {
      const k = Math.pow(-y / 0.5, 1.6);
      x *= 1 - 0.4 * k; z *= 1 - 0.18 * k;
      if (z > 0) z += 0.04 * k;
    }
    if (z < 0) z *= 1.06;
    pos.setXYZ(i, x * 0.96 * K, y * 1.08 * K, z * K);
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

  // painted anime face
  const EYE_Y = HEAD_Y - 0.04;
  for (const s of [-1, 1]) {
    place(decal(eyeTex(s === -1), 0.25, 0.25, 0.55), face(0.185 * s, EYE_Y), 0.006);
    const brow = place(decal(browTex, 0.17, 0.053, 0.55), face(0.19 * s, EYE_Y + 0.17), 0.006);
    if (s === -1) brow.scale.x = -1, brow.material.side = THREE.DoubleSide;
    place(decal(blushTex, 0.16, 0.08, 0.55), face(0.27 * s, EYE_Y - 0.15), 0.005);
  }
  // tiny anime nose (just a soft bump, mostly read through its shadow)
  const NOSE_Y = HEAD_Y - 0.19;
  const noseHit = face(0, NOSE_Y);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), M.skin);
  nose.scale.set(0.8, 1.1, 0.8); nose.position.copy(noseHit.p).add(V(0, 0.004, 0.006)); root.add(nose);
  const noseTip = nose.position.clone().add(V(0, -0.012, 0.02));
  const LIP_Y = HEAD_Y - 0.31;
  place(decal(mouthTex, 0.13, 0.065, 0.55), face(0, LIP_Y), 0.005);

  // ---------------------------------------------------------------- ear (left of screen = model's right; +x side)
  const ear = new THREE.Group();
  const earHit = hit(head, V(3, HEAD_Y - 0.06, -0.04), V(-1, 0, 0));
  ear.position.copy(earHit.p).add(V(-0.02, 0, 0));
  ear.rotation.set(-0.18, 0.12, -0.12);
  root.add(ear);
  const blob = (r, scale, p, m = M.skin) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m);
    s.scale.set(...scale); s.position.set(...p); ear.add(s); return s;
  };
  const tube = (pts, r, m = M.skin, seg = 24) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
    ear.add(new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, 8, false), m));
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

  // ---------------------------------------------------------------- hair: choppy layered bob, tucked behind the pierced ear
  const R = 0.5 * K;
  // hair shell: a slightly bigger copy of the head, with the face and the pierced ear cut out
  {
    const src = hg.attributes.position, idx = hg.index.array, keep = [];
    for (let t = 0; t < idx.length; t += 3) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) { x += src.getX(idx[t + k]) / 3; y += src.getY(idx[t + k]) / 3; z += src.getZ(idx[t + k]) / 3; }
      const face = z > 0.02 && y < 0.25 && x > -0.43;            // forehead hairline + face
      const earZone = x > 0.22 && y < 0.16 && z > -0.27;          // keep the pierced ear and its surroundings clear
      const neck = y < -0.3;
      if (!face && !earZone && !neck) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", src.clone()); sg.setIndex(keep);
    sg.scale(1.05, 1.07, 1.06); sg.translate(0, 0.02, -0.01); sg.computeVertexNormals();
    const shell = new THREE.Mesh(sg, M.hair); shell.position.y = HEAD_Y; root.add(shell);
  }

  // one flat pointed lock hanging from `base`, facing angle t. It curves: out from the head first (A),
  // then back in toward the tips (B), so it hugs the head instead of sticking out like a spike.
  const lock = (base, t, len, width, A, B, m = M.hair, twist = 0) => {
    const g = new THREE.ConeGeometry(width, len, 12, 8);
    g.rotateX(Math.PI); g.translate(0, -len / 2, 0); g.scale(1.9, 1, 0.5);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const d = -p.getY(k) / len;
      p.setZ(k, p.getZ(k) + len * (A * d - B * d * d));
    }
    g.computeVertexNormals();
    const grp = new THREE.Group(); grp.rotation.order = "YXZ";
    grp.position.copy(base); grp.rotation.set(0, t, twist);
    grp.add(new THREE.Mesh(g, m)); root.add(grp); return grp;
  };
  const jit = (i) => [0.0, 0.05, -0.03, 0.06, 0.02, -0.04, 0.04, -0.02, 0.05, 0.0, 0.03, -0.03][i % 12];   // choppy lengths
  let i = 0;
  for (let a = -64; a <= 64; a += 10.6, i++) {           // bangs: end around the eyebrows
    const t = (a * Math.PI) / 180;
    lock(V(Math.sin(t) * R * 0.84, HEAD_Y + 0.36, Math.cos(t) * R * 0.84), t, 0.3 + jit(i) * 0.6 - Math.abs(a) * 0.0012,
         0.075, 0.55, 0.3, i % 4 === 1 ? M.hairShine : M.hair, -t * 0.2);
  }
  i = 0;
  for (let a = 128; a <= 300; a += 12, i++) {          // the bob: shoulder length all round, behind the pierced (+x) ear
    const t = (a * Math.PI) / 180;
    lock(V(Math.sin(t) * R * 0.9, HEAD_Y + 0.2, Math.cos(t) * R * 0.86 - 0.08), t, 0.82 + jit(i + 3),
         0.13, 0.42, 0.12, i % 3 === 0 ? M.hairShine : M.hair);
  }
  // side lock in front of the hidden (-x) ear, framing the face
  lock(V(-R * 0.86, HEAD_Y + 0.18, 0.14), -Math.PI / 2 + 0.3, 0.72, 0.09, 0.3, 0.1);
  // little red cross hair clip
  for (const [w, h] of [[0.03, 0.12], [0.09, 0.03]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.025), M.cuff);
    b.position.set(-0.38, HEAD_Y + 0.27, 0.32); b.rotation.set(-0.3, -0.6, 0.35); root.add(b);
  }

  // ---------------------------------------------------------------- navel + collarbone
  const belly = hit(torso, V(0, -0.5, 3), V(0, 0, -1));
  const navelDip = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), M.skinShade);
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
  const ball = (id, p, r = 0.012) => { const m = add(id, new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), metal())); m.position.copy(p); return m; };
  const gem = (id, p, r = 0.016, c) => { const m = add(id, new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), gemMat(c))); m.position.copy(p); return m; };
  const ring = (id, center, axis, R = 0.03, t = 0.006) => {
    const m = add(id, new THREE.Mesh(new THREE.TorusGeometry(R, t, 6, 24), metal()));
    m.position.copy(center); m.quaternion.setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()); return m;
  };
  const bar = (id, a, b, r = 0.0055, ends = 0.011) => {
    const m = add(id, new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), metal()));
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
  const earView = (p, d = 1.65) => ({ focus: p, dir: earOut.clone().add(V(0, 0.12, 0.28)).normalize(), dist: d });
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
  p = E(0.056, 0.12, -0.1); gem("flat", out(p, 0.004), 0.013, 0xe8e0ff); spots.flat = earView(p);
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
  p = tip.clone().add(V(-0.026, -0.004, -0.012)); gem("nostril", p, 0.01, 0xb3123f); spots.nostril = faceView(p, 1.5, -0.35);
  p = tip.clone().add(V(0, -0.03, -0.01)); ring("septum", p, V(0, 0.25, 1), 0.024, 0.006); spots.septum = faceView(p, 1.5, 0.15);
  const br = face(0, EYE_Y + 0.03);
  bar("bridge", br.p.clone().add(V(-0.04, 0, 0.018)), br.p.clone().add(V(0.04, 0, 0.018)), 0.005, 0.011); spots.bridge = faceView(br.p, 1.6);
  const eb = face(-0.29, EYE_Y + 0.17);
  bar("eyebrow", eb.p.clone().addScaledVector(eb.n, 0.012).add(V(0, 0.035, 0)), eb.p.clone().addScaledVector(eb.n, 0.012).add(V(0, -0.025, 0)), 0.005, 0.011);
  spots.eyebrow = faceView(eb.p, 1.6, -0.3);
  const dm = face(-0.2, LIP_Y + 0.02); gem("dimple", dm.p.clone().addScaledVector(dm.n, 0.008), 0.012, 0x7a1fa2); spots.dimple = faceView(dm.p, 1.6, -0.35);
  // mouth
  const lb = face(0, LIP_Y - 0.065); ball("labret", lb.p.clone().addScaledVector(lb.n, 0.008), 0.012); spots.labret = faceView(lb.p, 1.45);
  const md = face(0, LIP_Y + 0.055); gem("medusa", md.p.clone().addScaledVector(md.n, 0.008), 0.011, 0xb3123f); spots.medusa = faceView(md.p, 1.45);
  const mo = face(0.08, LIP_Y + 0.05); gem("monroe", mo.p.clone().addScaledVector(mo.n, 0.008), 0.011, 0xd9d4e2); spots.monroe = faceView(mo.p, 1.45, 0.2);
  for (const s of [-1, 1]) {
    const sb = face(0.058 * s, LIP_Y - 0.03);
    ring("snake-bites", sb.p.clone().addScaledVector(sb.n, 0.014), V(1, 0, 0.55 * s), 0.02, 0.0055);
  }
  spots["snake-bites"] = faceView(face(0, LIP_Y - 0.03).p, 1.45, 0.25);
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
