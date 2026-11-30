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
//  PRICES shown on each piercing's card in the 3D atlas (from the Instagram price posts).
//  Piercings not listed here show "Ask for price".
// ================================================================
export const PRICES = {
  lobe: "₱250 · ₱200 one side",
  helix: "₱350 · triple ₱750",
  tragus: "₱350",
  conch: "₱350",
  nostril: "₱350",
  septum: "₱350",
  eyebrow: "₱350",
};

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
