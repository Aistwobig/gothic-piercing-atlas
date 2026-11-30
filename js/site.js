// ================================================================
//  EDIT THIS FILE to put in your real details.
//  Leave a value as "" to hide it on the site.
// ================================================================
export const SITE = {
  name: "pierce.w.seika",

  // socials: just the username, without @
  instagram: "pierce.w.seika",
  tiktok: "",
  facebook: "",            // page name from facebook.com/<this>
  x: "",

  // contact
  email: "",               // e.g. "seika@example.com"; booking requests open an email to this
  phone: "",               // e.g. "+63 912 345 6789"
  whatsapp: "",            // number with country code, digits only, e.g. "639123456789"
  location: "San Fernando, Angeles City & Mexico, Pampanga",   // service area (from the Instagram bio)
  locationNote: "Additional fee for Angeles & Mexico.",
  areas: ["San Fernando", "Angeles City (+ fee)", "Mexico (+ fee)"],   // choices on the booking form
  piercer: "seika.zcx",    // the piercer's own Instagram, without @
  hours: "",               // e.g. "Tue–Sat · 11am–7pm"
};

// ================================================================
//  MENU: the piercings Seika offers and their prices.
//  This list fills the price list, the booking form and the price on each atlas card.
//  `id` links an item to the same piercing on the 3D model (leave it out if the model doesn't show it).
//  Atlas piercings that are not on this menu show "Not offered".
// ================================================================
export const MENU = [
  { group: "Facial & Body", items: [
    { name: "Navel", price: 500, id: "navel" },
    { name: "Nostril", price: 350, id: "nostril" },
    { name: "Septum", price: 350, id: "septum" },
    { name: "Eyebrow", price: 350, id: "eyebrow" },
    { name: "Horizontal Eyebrow", price: 500 },
    { name: "Bridge", price: 450, id: "bridge" },
  ] },
  { group: "Oral & Lip", items: [
    { name: "Smiley", price: 400 },
    { name: "Snake Bites", price: 450, id: "snake-bites" },
    { name: "Spider Bites", price: 500 },
    { name: "Shark Bites", price: 600 },
    { name: "Medusa", price: 450, id: "medusa" },
    { name: "Side Labret", price: 350 },
    { name: "Vertical Labret", price: 350 },
    { name: "Central Labret", price: 350, id: "labret" },
    { name: "Dahlia", price: 450 },
    { name: "Tongue", price: 450 },
    { name: "Monroe", price: 350, id: "monroe" },
    { name: "Jestrum", price: 400 },
  ] },
  { group: "Ear", items: [
    { name: "Lobe", price: 250, id: "lobe" },
    { name: "Upper Lobe", price: 250, id: "upper-lobe" },
    { name: "Helix", price: 300, id: "helix" },
    { name: "Triple Helix", price: 750 },
    { name: "Industrial", price: 450, id: "industrial" },
    { name: "Rook", price: 400, id: "rook" },
    { name: "Daith", price: 400, id: "daith" },
    { name: "Conch", price: 350, id: "conch" },
    { name: "Tragus", price: 350, id: "tragus" },
    { name: "Flat", price: 350 },
    { name: "Forward Helix", price: 400, id: "forward-helix" },
  ] },
];

export const peso = (n) => "₱" + n.toLocaleString("en-PH");
// atlas id -> price text, e.g. PRICES.helix = "₱300"
export const PRICES = Object.fromEntries(MENU.flatMap((g) => g.items).filter((i) => i.id).map((i) => [i.id, peso(i.price)]));
PRICES.helix += " · triple ₱750";

// ================================================================
//  REVIEWS: paste real reviews from clients here (ask them first!).
//  The 3 below are SAMPLES so you can see the layout: they show a "Sample" badge.
//  Delete them (or set sample: false on real ones) before sharing the site.
//  stars: 1–5
// ================================================================
export const REVIEWS = [
  { sample: true, name: "Client name", piercing: "Helix", stars: 5,
    text: "Write what the client said here: how the piercing went, how it healed, how they felt." },
  { sample: true, name: "Client name", piercing: "Septum", stars: 5,
    text: "A second real review goes here. Short and honest reviews read best." },
  { sample: true, name: "Client name", piercing: "Lobe", stars: 4,
    text: "A third real review goes here. Add as many as you like." },
];

// ================================================================
//  GALLERY: put photos in the  images/gallery/  folder, then list them here.
//  Square-ish photos look best. Until there are photos, empty frames are shown.
//  { src: "images/gallery/helix.jpg", caption: "Double helix, healed" },
// ================================================================
export const GALLERY = [
  // from instagram.com/pierce.w.seika
  { src: "images/gallery/septum.jpg", caption: "Septum · ₱350" },
  { src: "images/gallery/lobe-cross.jpg", caption: "Lobe · ₱250" },
  { src: "images/gallery/tragus.jpg", caption: "Tragus · ₱350" },
  { src: "images/gallery/nostril.jpg", caption: "Nostril · ₱350" },
  { src: "images/gallery/triple-helix-tragus.jpg", caption: "Triple helix ₱750 + tragus ₱350" },
  { src: "images/gallery/eyebrow.jpg", caption: "Eyebrow · ₱350" },
  { src: "images/gallery/conch.jpg", caption: "Conch · ₱350" },
  { src: "images/gallery/helix.jpg", caption: "Helix · ₱350" },
  { src: "images/gallery/lobe-conch.jpg", caption: "Lobe ₱250 + conch ₱350" },
  { src: "images/gallery/lobe-hoop.jpg", caption: "Lobe · ₱250" },
  { src: "images/gallery/lobe-single.jpg", caption: "Lobe, one side · ₱200" },
  { src: "images/gallery/lobe-single-2.jpg", caption: "Lobe, one side · ₱200" },
];
