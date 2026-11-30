// The sections under the 3D atlas. All the details come from site.js.
import { SITE, GALLERY, REVIEWS, MENU, peso } from "./site.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ------------------------------------------------------------------ icons
const ICON = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/>',
  facebook: '<path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8.9v3h2.6V21"/>',
  x: '<path d="M4 4l16 16M20 4 4 20"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 7 8.5-7"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 19.2z"/><path d="M9 8.5c0 3 3.5 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};
export const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

// ------------------------------------------------------------------ socials
export const SOCIALS = [
  { key: "instagram", label: "Instagram", url: (v) => `https://instagram.com/${v}`, show: (v) => `@${v}` },
  { key: "tiktok", label: "TikTok", url: (v) => `https://www.tiktok.com/@${v}`, show: (v) => `@${v}` },
  { key: "facebook", label: "Facebook", url: (v) => `https://facebook.com/${v}`, show: (v) => v },
  { key: "x", label: "X", url: (v) => `https://x.com/${v}`, show: (v) => `@${v}` },
].filter((s) => SITE[s.key]);

function renderSocials() {
  const list = $("#social-list");
  if (!SOCIALS.length) { $("#socials").hidden = true; return; }
  // big outlined icons; the piercer's own account goes last
  const big = SOCIALS.map((s) => ({ ic: s.key, label: s.label, url: s.url(SITE[s.key]), handle: s.show(SITE[s.key]) }));
  if (SITE.piercer) big.push({ ic: "instagram", label: "The piercer", url: `https://instagram.com/${SITE.piercer}`, handle: `@${SITE.piercer}` });
  list.innerHTML = big.map((s, i) => `
    <a class="social" href="${esc(s.url)}" target="_blank" rel="noopener" style="--r:${i % 2 ? 4 : -5}deg">
      <span class="s-ico">${icon(s.ic)}</span><b>${esc(s.label)}</b><small>${esc(s.handle)}</small>
    </a>`).join("");
  $("#foot-socials").innerHTML = SOCIALS.map((s) =>
    `<a href="${esc(s.url(SITE[s.key]))}" target="_blank" rel="noopener" aria-label="${s.label}">${icon(s.key)}</a>`).join("");
}

// ------------------------------------------------------------------ gallery + lightbox
function renderGallery() {
  const grid = $("#gallery-grid");
  if (!GALLERY.length) {                                  // no photos yet: empty gothic frames
    grid.innerHTML = Array.from({ length: 6 }, (_, i) => `
      <figure class="g-item empty" style="--d:${i * 70}ms"><div class="g-ph" aria-hidden="true">✠</div>
        <figcaption>Photo coming soon</figcaption></figure>`).join("");
    return;
  }
  grid.innerHTML = GALLERY.map((g, i) => `
    <figure class="g-item" style="--d:${i * 70}ms">
      <button type="button" data-i="${i}" aria-label="Open photo: ${esc(g.caption || "piercing")}">
        <img src="${esc(g.src)}" alt="${esc(g.caption || "Piercing by " + SITE.name)}" loading="lazy">
      </button>
      ${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}
    </figure>`).join("");
  const box = $("#lightbox"), img = box.querySelector("img"), cap = box.querySelector("p");
  let at = 0;
  const show = (i) => {
    at = (i + GALLERY.length) % GALLERY.length;
    img.src = GALLERY[at].src; img.alt = GALLERY[at].caption || ""; cap.textContent = GALLERY[at].caption || "";
  };
  grid.addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) { show(+b.dataset.i); box.showModal(); } });
  box.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-nav]");
    if (nav) show(at + Number(nav.dataset.nav)); else if (e.target === box || e.target.closest(".lb-close")) box.close();
  });
  box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(at + 1); if (e.key === "ArrowLeft") show(at - 1); });
}

// ------------------------------------------------------------------ reviews
const star = (on) => `<svg class="thorn ${on ? "on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 14.2 9.8 22 12 14.2 14.2 12 22 9.8 14.2 2 12 9.8 9.8Z"/></svg>`;
export const dmLink = () => (SITE.instagram ? `https://ig.me/m/${SITE.instagram}` : SITE.email ? `mailto:${SITE.email}` : "#book");

function renderReviews() {
  const real = REVIEWS.filter((r) => !r.sample);
  const sum = $("#review-summary");
  if (real.length) {
    const avg = real.reduce((a, r) => a + r.stars, 0) / real.length;
    sum.innerHTML = `<b>${avg.toFixed(1)}</b><span class="pain">${Array.from({ length: 5 }, (_, i) => star(i < Math.round(avg))).join("")}</span>
      <small>from ${real.length} review${real.length > 1 ? "s" : ""}</small>`;
  } else {
    sum.innerHTML = `<small>No reviews yet. Be the first to leave one!</small>`;
  }
  $("#review-list").innerHTML = REVIEWS.map((r, i) => `
    <figure class="review${r.sample ? " sample" : ""}" style="--d:${i * 90}ms">
      ${r.sample ? `<span class="badge">Sample</span>` : ""}
      <span class="pain" aria-label="${r.stars} out of 5">${Array.from({ length: 5 }, (_, k) => star(k < r.stars)).join("")}</span>
      <blockquote>“${esc(r.text)}”</blockquote>
      <figcaption><b>${esc(r.name)}</b><small>${esc(r.piercing || "")}</small></figcaption>
    </figure>`).join("");
  $("#review-cta").href = dmLink();
}

// ------------------------------------------------------------------ contact
function renderContact() {
  const rows = [
    SITE.location && { ic: "pin", t: "Service area", v: esc(SITE.location), sub: SITE.locationNote && esc(SITE.locationNote) },
    SITE.instagram && { ic: "instagram", t: "Message us", v: `<a href="${dmLink()}" target="_blank" rel="noopener">DM @${esc(SITE.instagram)}</a>`, sub: "Fastest way to reach us" },
    SITE.piercer && { ic: "instagram", t: "Your piercer", v: `<a href="https://instagram.com/${esc(SITE.piercer)}" target="_blank" rel="noopener">@${esc(SITE.piercer)}</a>` },
    SITE.phone && { ic: "phone", t: "Call / text", v: `<a href="tel:${esc(SITE.phone.replace(/\s/g, ""))}">${esc(SITE.phone)}</a>` },
    SITE.whatsapp && { ic: "whatsapp", t: "WhatsApp", v: `<a href="https://wa.me/${esc(SITE.whatsapp)}" target="_blank" rel="noopener">Chat on WhatsApp</a>` },
    SITE.email && { ic: "email", t: "Email", v: `<a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>` },
    SITE.hours && { ic: "clock", t: "Hours", v: esc(SITE.hours) },
  ].filter(Boolean);
  $("#contact-list").innerHTML = rows.map((r) => `
    <div class="c-item">${icon(r.ic)}<div><small>${r.t}</small><p>${r.v}</p>${r.sub ? `<em>${r.sub}</em>` : ""}</div></div>`).join("");
}

// ------------------------------------------------------------------ marquee (prices from MENU, so they always match the price list)
function renderMarquee() {
  const price = (n) => peso(MENU.flatMap((g) => g.items).find((x) => x.name === n).price);
  const bits = ["Gothic piercings in Pampanga", "San Fernando · Angeles City · Mexico",
    ...["Lobe", "Helix", "Septum"].map((n) => `${n} ${price(n)}`), "Book through Instagram"];
  const line = bits.map((b) => `✠ ${b} `).join("") + "  ";
  $("#marquee").innerHTML = `<span>${esc(line)}</span><span>${esc(line)}</span>`;
}

// ------------------------------------------------------------------ price list
function renderMenu() {
  $("#menu-grid").innerHTML = MENU.map((g) => `
    <div class="menu-col">
      <h3>${esc(g.group)}</h3>
      <ul>${g.items.map((x) => `
        <li><button type="button" data-book="${esc(x.name)}"><span>${esc(x.name)}</span><i></i><b>${peso(x.price)}</b></button></li>`).join("")}
      </ul>
    </div>`).join("");
  $("#menu-note").textContent = SITE.locationNote || "";
}

// ------------------------------------------------------------------ booking
function setupBooking() {
  const form = $("#book-form"), sel = $("#bf-piercing"), date = $("#bf-date"), done = $("#bf-done");
  const items = MENU.flatMap((g) => g.items);
  const find = (name) => items.find((x) => x.name === name);
  sel.innerHTML += MENU.map((g) => `<optgroup label="${esc(g.group)}">${g.items
    .map((x) => `<option value="${esc(x.name)}">${esc(x.name)} · ${peso(x.price)}</option>`).join("")}</optgroup>`).join("");
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  date.min = iso(new Date());
  $("#bf-area").innerHTML = (SITE.areas || []).map((a, i) =>
    `<label class="chip"><input type="radio" name="area" value="${esc(a)}"${i ? "" : " checked"}><span>${esc(a)}</span></label>`).join("");
  const total = () => {
    const p = find(sel.value);
    $("#bf-total").innerHTML = p ? `${esc(p.name)}: <b>${peso(p.price)}</b>` : "";
  };
  sel.addEventListener("change", total);

  // "Book this piercing" buttons elsewhere on the page (e.g. the atlas card)
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-book]");
    if (!b) return;
    e.preventDefault();
    const p = items.find((x) => x.id === b.dataset.book || x.name === b.dataset.book);
    if (p) sel.value = p.name;
    total(); goTo($("#book"));
  });

  let msg = "";
  const copy = () => navigator.clipboard?.writeText(msg).catch(() => {});
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    form.classList.add("tried");
    if (!form.checkValidity()) { form.querySelector(":invalid")?.focus(); return; }
    const f = new FormData(form), p = find(f.get("piercing"));
    const when = new Date(f.get("date") + "T00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
    msg = [
      `Hi ${SITE.name}! I'd like to book a piercing ✠`,
      `Name: ${f.get("name")}`,
      `Contact: ${f.get("contact")}`,
      `Piercing: ${p.name} (${peso(p.price)})`,
      f.get("area") && `Area: ${f.get("area")}`,
      `Date: ${when}, ${f.get("time")}`,
      f.get("first") && "This is my first piercing.",
      f.get("notes") && `Notes: ${f.get("notes")}`,
    ].filter(Boolean).join("\n");
    $("#bf-msg").textContent = msg;
    const link = SITE.instagram ? dmLink()
      : SITE.email ? `mailto:${SITE.email}?subject=${encodeURIComponent("Booking request: " + p.name)}&body=${encodeURIComponent(msg)}` : "#contact";
    $("#bf-open").href = link;
    $("#bf-open").textContent = SITE.instagram ? "Open Instagram DM" : "Open email";
    copy();
    window.open(link, "_blank", "noopener");
    form.hidden = true; done.hidden = false;
    done.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("#bf-copy").addEventListener("click", (e) => { copy(); e.target.textContent = "Copied ✓"; setTimeout(() => (e.target.textContent = "Copy again"), 1500); });
  $("#bf-again").addEventListener("click", () => { form.reset(); form.classList.remove("tried"); total(); done.hidden = true; form.hidden = false; });
}

// ------------------------------------------------------------------ navigation: sticky state + highlight the current section
function setupNav() {
  const nav = $("#topnav"), links = [...nav.querySelectorAll("[data-spy]")];
  const header = $("#top");
  new IntersectionObserver(([e]) => nav.classList.toggle("stuck", !e.isIntersecting)).observe(header);

  const sections = links.map((a) => document.getElementById(a.dataset.spy)).filter(Boolean)
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));   // page order, not menu order
  const mark = (id) => links.forEach((a) => {
    const on = a.dataset.spy === id;
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    if (on && a.parentElement.classList.contains("links")) a.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  // the current section is the last one whose top has passed a line a third of the way down the screen
  let ticking = false;
  const update = () => {
    ticking = false;
    const line = innerHeight / 3;
    let cur = null;
    for (const s of sections) if (s.getBoundingClientRect().top <= line) cur = s.id;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = sections.at(-1).id;   // bottom of page
    mark(cur);
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();

  // keep the URL clean (the atlas uses the #hash for the selected piercing) and close nothing else
  nav.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='#']");
    if (!a) return;
    const el = document.getElementById(a.getAttribute("href").slice(1));
    if (!el) return;
    e.preventDefault();
    goTo(el);
  });
}
// scroll so the section sits just under the sticky bar. offsetTop ignores the fade-in transform,
// so the section doesn't end up hidden under the bar once its animation finishes.
export function goTo(el) {
  let y = 0;
  for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
  const bar = $("#topnav").offsetHeight + 20;
  scrollTo({ top: el.id === "top" ? 0 : Math.max(0, y - bar), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

// ------------------------------------------------------------------ hero sparkles drift a little with the mouse
function setupHero() {
  const sp = $(".sparkles");
  if (!sp || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  addEventListener("pointermove", (e) => {
    sp.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3));
    sp.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3));
  }, { passive: true });
  $(".hero-note")?.addEventListener("click", (e) => { e.preventDefault(); goTo($("#stage")); });
  $(".btn-chunky")?.addEventListener("click", (e) => { e.preventDefault(); goTo($("#book")); });
}

// ------------------------------------------------------------------ dripping band edges
// Each band gets an SVG along its bottom edge: a wavy rim with drips of different lengths, some oozing, some dropping.
function drips() {
  document.querySelectorAll(".extra").forEach((sec, n) => {
    let seed = 7 + n * 101;
    const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
    const W = 1440, B = 14;
    let d = `M0 0H${W}V${B}`, x = W, extra = "";
    while (x > 40) {
      x -= rnd(30, 120);
      d += `L${x.toFixed(1)} ${(B + rnd(-4, 4)).toFixed(1)}`;
      if (rnd(0, 1) < 0.6 && x > 50) {
        const w = rnd(12, 30), len = rnd(16, 74), mid = x - w / 2;
        const tongue = `M${x.toFixed(1)} ${B - 2}C${x.toFixed(1)} ${(B + len * .55).toFixed(1)} ${(x - w * .05).toFixed(1)} ${(B + len).toFixed(1)} ${mid.toFixed(1)} ${(B + len).toFixed(1)}`
          + `C${(x - w * .95).toFixed(1)} ${(B + len).toFixed(1)} ${(x - w).toFixed(1)} ${(B + len * .55).toFixed(1)} ${(x - w).toFixed(1)} ${B - 2}Z`;
        const t = rnd(4, 9).toFixed(1), dl = rnd(0, 5).toFixed(1);
        extra += `<path class="ooze" style="--t:${t}s;--dl:${dl}s" d="${tongue}"/>`;
        if (len > 50 && rnd(0, 1) < 0.5) extra += `<circle style="--t:${t}s;--dl:${dl}s" cx="${mid.toFixed(1)}" cy="${(B + len + 9).toFixed(1)}" r="${(w * .28).toFixed(1)}"/>`;
        x -= w;
      }
    }
    d += `L0 ${B}Z`;
    sec.insertAdjacentHTML("beforeend",
      `<svg class="drip" viewBox="0 0 ${W} 90" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/>${extra}</svg>`);
  });
}

// reveal sections as they scroll into view
function reveal() {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
    { threshold: 0.12 });
  document.querySelectorAll(".extra").forEach((s) => io.observe(s));
}

drips();
renderSocials();
renderGallery();
renderReviews();
renderMenu();
renderMarquee();
renderContact();
setupBooking();
setupNav();
setupHero();
$("#year").textContent = new Date().getFullYear();
document.querySelectorAll(".foot-links a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); goTo(document.querySelector(a.getAttribute("href"))); }));
reveal();
