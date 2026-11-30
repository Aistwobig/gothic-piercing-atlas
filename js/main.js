import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CATEGORIES, PIERCINGS } from "./data.js";
import { buildScene } from "./model.js";
import { loadSeika } from "./seika.js";
import { PRICES } from "./site.js";

const $ = (s) => document.querySelector(s);
const stage = $("#stage");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ------------------------------------------------------------------ renderer / scene / camera
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });      // no smoothing: PS1 had none
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b0809, 7, 16);
const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 60);
const HOME = { pos: new THREE.Vector3(0, 0.95, 7.3), target: new THREE.Vector3(0, 0.4, 0) };
camera.position.copy(HOME.pos);

const controls = new OrbitControls(camera, renderer.domElement);
if (new URLSearchParams(location.search).has("debug")) window.__view = { camera, get controls() { return controls; } };   // for testing
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.45;
controls.maxDistance = 11;
controls.enablePan = false;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 1.1;

// moody gothic lighting: cool fill, warm key, crimson + violet rims
scene.add(new THREE.HemisphereLight(0x9a8c8c, 0x1a0c10, 0.9));
const key = new THREE.DirectionalLight(0xffe2d6, 2.2); key.position.set(2.5, 4, 4); scene.add(key);
const rimR = new THREE.DirectionalLight(0xff2a55, 1.8); rimR.position.set(-4, 2, -3); scene.add(rimR);
const rimV = new THREE.DirectionalLight(0xf0e2dc, 0.8); rimV.position.set(4, 1, -4); scene.add(rimV);
const candle = new THREE.PointLight(0xff7a3c, 6, 6, 2); candle.position.set(0, -1.1, 1.3); scene.add(candle);

// her VRoid model; if it can't load (e.g. opened without a server), fall back to the built-in model
let built;
const MODEL_VERSION = 2;                              // bump this whenever models/seika.glb changes, so browsers fetch the new one
try { built = await loadSeika(`models/seika.glb?v=${MODEL_VERSION}`); }
catch (err) { console.warn("Could not load models/seika.glb, using the built-in model.", err); built = buildScene(); }
const { root, spots, jewelry } = built;
if (built.minDistance) controls.minDistance = built.minDistance;
if (built.ps1) stage.classList.add("ps1");          // low-res render scaled up with hard pixels (see resize)
scene.add(root);
// metal needs something to reflect, or it renders black: give ONLY the jewelry a studio reflection map
const envMap = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
for (const m of Object.values(jewelry).flat()) {
  m.material.envMap = envMap;
  m.material.envMapIntensity = m.material.metalness > 0.5 ? 1.6 : 0.8;
  m.userData.base = { color: m.material.emissive.getHex(), intensity: m.material.emissiveIntensity };   // resting glow
}

// glowing rune ring on the pedestal
const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.012, 4, 64),
  new THREE.MeshBasicMaterial({ color: 0xff2a55, transparent: true, opacity: 0.75 }));
runeRing.rotation.x = Math.PI / 2; runeRing.position.y = -1.42; runeRing.visible = !built.halfBody; scene.add(runeRing);

// drifting embers
const EMBERS = 260;
const eg = new THREE.BufferGeometry();
const ep = new Float32Array(EMBERS * 3), es = new Float32Array(EMBERS);
for (let i = 0; i < EMBERS; i++) {
  ep[i * 3] = (Math.random() - 0.5) * 9; ep[i * 3 + 1] = Math.random() * 6 - 2; ep[i * 3 + 2] = (Math.random() - 0.5) * 7 - 1;
  es[i] = 0.15 + Math.random() * 0.5;
}
eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
const embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xff4d6d, size: 0.035, transparent: true, opacity: 0.8,
  blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(embers);

// pulsing halo that marks the selected piercing
const halo = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0xff2a55, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(halo);

// ------------------------------------------------------------------ UI: menu
const byId = Object.fromEntries(PIERCINGS.map((p) => [p.id, p]));
const menu = $("#menu");
for (const c of CATEGORIES) {
  const items = PIERCINGS.filter((p) => p.cat === c.id);
  const sec = document.createElement("section");
  sec.className = "cat";
  sec.innerHTML = `<h3>${c.name}<span class="count">${items.length}</span></h3>`;
  const ul = document.createElement("ul");
  for (const p of items) {
    const li = document.createElement("li");
    li.innerHTML = `<button type="button" data-id="${p.id}"><span>${p.name}</span><i><svg class="i chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></i></button>`;
    ul.append(li);
  }
  sec.append(ul);
  menu.append(sec);
}
menu.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-id]");
  if (b) select(b.dataset.id);
});

// ------------------------------------------------------------------ UI: info card
const info = $("#info");
const thorns = (n) => Array.from({ length: 5 }, (_, i) =>
  `<svg class="thorn ${i < n ? "on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 14.2 9.8 22 12 14.2 14.2 12 22 9.8 14.2 2 12 9.8 9.8Z"/></svg>`).join("");

function renderInfo(p) {
  if (!p) {
    info.innerHTML = `
      <div class="card intro">
        <h2>Choose a piercing</h2>
        <p>Pick a piercing from the list, or tap a jewel on the model, to see the pain, healing time, jewelry and price.</p>
        <ul class="howto"><li><b>Drag</b> to turn her around 360°</li><li><b>Scroll / pinch</b> to zoom</li><li><b>${PIERCINGS.length}</b> piercings to explore</li></ul>
      </div>`;
    return;
  }
  const cat = CATEGORIES.find((c) => c.id === p.cat);
  const i = PIERCINGS.indexOf(p);
  info.innerHTML = `
    <article class="card" aria-live="polite">
      <p class="eyebrow">${cat.name} piercing</p>
      <h2>${p.name}</h2>
      <p class="where">${p.where}</p>
      <dl class="facts">
        <div><dt>Pain</dt><dd class="pain" aria-label="${p.pain} out of 5">${thorns(p.pain)}<span class="pain-n">${p.pain}/5</span></dd></div>
        <div><dt>Healing</dt><dd>${p.heal}</dd></div>
        <div class="wide"><dt>Jewelry</dt><dd>${p.jewelry}</dd></div>
        <div class="wide price"><dt>Price</dt><dd>${PRICES[p.id] || "Not offered"}</dd></div>
      </dl>
      <p class="tip">${p.tip}</p>
      ${PRICES[p.id] ? `<a class="book-this" href="#book" data-book="${p.id}">Book this piercing</a>` : ""}
      <nav class="step">
        <button type="button" data-step="-1"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg> ${PIERCINGS[(i - 1 + PIERCINGS.length) % PIERCINGS.length].name}</button>
        <button type="button" data-step="1">${PIERCINGS[(i + 1) % PIERCINGS.length].name} <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </nav>
    </article>`;
}
info.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-step]");
  if (!b || !current) return;
  const i = PIERCINGS.indexOf(current);
  select(PIERCINGS[(i + Number(b.dataset.step) + PIERCINGS.length) % PIERCINGS.length].id);
});

// ------------------------------------------------------------------ selection + camera flight
let current = null, flight = null, showAll = true;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function flyTo(pos, target, ms = 1400) {
  flight = { fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pos, toT: target,
             t0: performance.now(), ms: reduceMotion ? 1 : ms };
}

const phone = matchMedia("(max-width: 760px)");
function select(id, { fly = true, reveal = true } = {}) {
  const p = byId[id];
  if (!p) return;
  current = p;
  if (intro) { intro = false; introSpin = false; }
  menu.querySelectorAll("button[data-id]").forEach((b) => b.classList.toggle("active", b.dataset.id === id));
  menu.querySelector(`button[data-id="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  renderInfo(p);
  if (reveal && phone.matches) {
    const top = info.getBoundingClientRect().top;
    if (top > innerHeight * 0.8) scrollBy({ top: top - innerHeight * 0.6, behavior: reduceMotion ? "auto" : "smooth" });
  }
  setAutoRotate(false);
  applyJewelryVisibility();
  const s = spots[id];
  halo.position.copy(s.focus);
  halo.userData.base = s.dist * 0.022;
  const fit = camera.aspect < 1 ? 1 / Math.sqrt(camera.aspect) : 1;          // back off a little on tall/narrow screens
  if (fly) flyTo(s.focus.clone().addScaledVector(s.dir, s.dist * fit), s.focus.clone());
  history.replaceState(null, "", `#${id}`);
  document.title = `${p.name} · pierce.w.seika`;
}

function goHome() {
  intro = false;
  current = null;
  menu.querySelectorAll("button.active").forEach((b) => b.classList.remove("active"));
  renderInfo(null);
  applyJewelryVisibility();
  halo.material.opacity = 0;
  flyTo(HOME.pos.clone(), HOME.target.clone());
  history.replaceState(null, "", location.pathname);
  document.title = "pierce.w.seika · Piercings in San Fernando, Pampanga";
}

function applyJewelryVisibility() {
  for (const [id, meshes] of Object.entries(jewelry)) {
    const on = showAll || (current && current.id === id);
    meshes.forEach((m) => (m.visible = on));
  }
}

// ------------------------------------------------------------------ toolbar
const btnSpin = $("#btn-spin"), btnAll = $("#btn-all");
function setAutoRotate(on) {
  controls.autoRotate = on;
  btnSpin.setAttribute("aria-pressed", String(on));
}
btnSpin.addEventListener("click", () => { const on = intro ? !introSpin : !controls.autoRotate; intro = false; setAutoRotate(on); });
$("#btn-home").addEventListener("click", goHome);
btnAll.addEventListener("click", () => {
  showAll = !showAll;
  btnAll.setAttribute("aria-pressed", String(showAll));
  applyJewelryVisibility();
});
controls.addEventListener("start", () => { flight = null; endIntro(); });

// ------------------------------------------------------------------ scroll intro: starts on a close-up of her eye and
// pulls back to the full view as the 3D stage scrolls up into the screen (stops as soon as the visitor takes over)
const EYE = built.eyeView || { pos: new THREE.Vector3(0.08, 1.6, 1.75), target: new THREE.Vector3(0.02, 1.5, 0.3) };
let intro = !reduceMotion, introSpin = controls.autoRotate;
function endIntro() {
  if (!intro) return;
  intro = false;
  setAutoRotate(introSpin);
}
function introStep() {
  const r = stage.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.85)));
  const e = ease(p);
  camera.position.lerpVectors(EYE.pos, HOME.pos, e);
  controls.target.lerpVectors(EYE.target, HOME.target, e);
  if (p >= 1) endIntro();
}

// ------------------------------------------------------------------ hover + click on jewelry in 3D
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tooltip = $("#tooltip");
const pickables = Object.values(jewelry).flat();
let down = null;

function pick(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const h = raycaster.intersectObjects(pickables.filter((m) => m.visible), false)[0];
  return h ? h.object.userData.pid : null;
}
renderer.domElement.addEventListener("pointermove", (ev) => {
  const id = pick(ev);
  renderer.domElement.style.cursor = id ? "pointer" : "grab";
  if (id) {
    const r = stage.getBoundingClientRect();
    tooltip.textContent = byId[id].name;
    tooltip.style.transform = `translate(${ev.clientX - r.left + 14}px, ${ev.clientY - r.top - 10}px)`;
    tooltip.classList.add("show");
  } else tooltip.classList.remove("show");
});
renderer.domElement.addEventListener("pointerleave", () => tooltip.classList.remove("show"));
renderer.domElement.addEventListener("pointerdown", (ev) => { down = [ev.clientX, ev.clientY]; });
renderer.domElement.addEventListener("pointerup", (ev) => {
  if (!down || Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) > 5) return;   // it was a drag, not a click
  const id = pick(ev);
  if (id) select(id);
});

// ------------------------------------------------------------------ resize + loop
function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  if (built.ps1) {                                   // PS1: draw at a third of the size, the browser blows it up with hard pixels
    const k = built.ps1.pixel, rw = Math.max(1, Math.round(w / k)), rh = Math.max(1, Math.round(h / k));
    renderer.setPixelRatio(1);
    renderer.setSize(rw, rh, false);
    built.ps1.setRes(rw, rh);
  } else renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (flight) {
    const k = Math.min(1, (performance.now() - flight.t0) / flight.ms), e = ease(k);
    camera.position.lerpVectors(flight.fromP, flight.toP, e);
    controls.target.lerpVectors(flight.fromT, flight.toT, e);
    if (k >= 1) flight = null;
  } else if (intro) {
    controls.autoRotate = false;
    introStep();
  }
  controls.update();

  // selected jewelry pulses; halo breathes
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  for (const [id, meshes] of Object.entries(jewelry)) {
    const sel = current && current.id === id;
    for (const m of meshes) {
      m.material.emissive.setHex(sel ? 0xff2a55 : m.userData.base.color);
      m.material.emissiveIntensity = sel ? 0.6 + pulse * 1.4 : m.userData.base.intensity;
    }
  }
  if (current) {
    halo.material.opacity = 0.06 + pulse * 0.1;
    halo.scale.setScalar(halo.userData.base * (1 + pulse * 0.35));
  }
  runeRing.material.opacity = 0.45 + 0.3 * Math.sin(t * 1.6);
  candle.intensity = 5 + Math.sin(t * 9) * 0.6 + Math.sin(t * 23) * 0.3;

  if (!reduceMotion) {
    const a = eg.attributes.position;
    for (let i = 0; i < EMBERS; i++) {
      let y = a.getY(i) + es[i] * dt * 0.35;
      if (y > 4) y = -2;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(t * 0.6 + i) * dt * 0.03);
    }
    a.needsUpdate = true;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ start
renderInfo(null);
const fromHash = decodeURIComponent(location.hash.slice(1));
if (byId[fromHash]) select(fromHash, { reveal: false });
window.addEventListener("hashchange", () => { const id = location.hash.slice(1); if (byId[id]) select(id); });
document.body.classList.add("ready");
tick();
