// Shared by index.html and event.html

// Public details. The publishable key is meant to be in web pages;
// the database rules only let it READ events and ADD new ones.
const SUPABASE_URL = "https://nfonzmvzpkdllkpqemxh.supabase.co";
const SUPABASE_KEY = "sb_publishable_ClScaUp9yI7UNTtBC0BLPw_LBMoZ2-Z";

// Make an element with a class and text (text is never treated as HTML)
function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text != null) e.textContent = text;
  return e;
}

// "2026-12-15" -> "Tue, 15 Dec 2026"
function formatDate(d) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric"
  });
}

// "19:00:00" -> "19:00"
function formatTime(t) {
  return t ? t.slice(0, 5) : "";
}

function placeText(ev) {
  return [ev.venue, ev.area].filter(Boolean).join(", ");
}

// Google Maps search for the venue + area (no API key needed)
function mapsUrl(ev) {
  const q = [ev.venue, ev.area, "Kuwait"].filter(Boolean).join(", ");
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
}

function mapsEmbedUrl(ev) {
  const q = [ev.venue, ev.area, "Kuwait"].filter(Boolean).join(", ");
  return "https://maps.google.com/maps?q=" + encodeURIComponent(q) + "&output=embed";
}

function priceTag(ev) {
  return ev.is_free
    ? el("span", "tag free", "Free")
    : el("span", "tag paid", Number(ev.price_kd).toFixed(3) + " KD");
}

// Ask Supabase for events. `query` is the part after "?", e.g. "select=*"
async function fetchEvents(query) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/events?" + query, {
    headers: { apikey: SUPABASE_KEY }
  });
  if (!res.ok) throw new Error("Supabase answered " + res.status);
  return res.json();
}

// ---- Cover photos ----
// Emoji used on the coloured cover when an event has no photo (or it fails to load)
const CATEGORY_EMOJI = {
  business: "💼", tech: "💻", photography: "📷", sports: "⚽",
  art: "🎨", food: "🍽️", music: "🎵"
};

function fallbackCover(ev) {
  const box = el("div", "cover-fallback");
  const key = (ev.category || "").toLowerCase();
  box.appendChild(el("span", null, CATEGORY_EMOJI[key] || "📅"));
  return box;
}

// A cover element: the event's photo, or the coloured fallback.
function coverEl(ev, className) {
  const wrap = el("div", "cover " + (className || ""));
  if (ev.image_url && ev.image_url.startsWith("https://")) {
    const img = document.createElement("img");
    img.src = ev.image_url;
    img.alt = "Cover photo for " + ev.title;
    img.loading = "lazy";
    img.onerror = () => img.replaceWith(fallbackCover(ev));
    wrap.appendChild(img);
  } else {
    wrap.appendChild(fallbackCover(ev));
  }
  return wrap;
}
