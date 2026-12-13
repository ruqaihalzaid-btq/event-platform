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

// ---- RSVP ----
// This browser remembers which events you said you're going to,
// so the button shows "You're going" and a second click cancels.
function hasRsvped(id) {
  return localStorage.getItem("rsvp_" + id) === "yes";
}

function goingText(n) {
  return n === 1 ? "1 person going" : n + " people going";
}

// Tell Supabase: +1 (going) or -1 (cancel). Returns the new count.
async function sendRsvp(id, going) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/rsvp_event", {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_event_id: id, p_going: going })
  });
  if (!res.ok) throw new Error("Supabase answered " + res.status);
  return res.json();
}

// The RSVP button + "N people going" text, ready to put on a page.
// onChange(newCount) is called after a successful click.
function rsvpControl(ev, onChange) {
  const box = el("div", "rsvp");
  const btn = el("button", "rsvp-btn");
  btn.type = "button";
  const count = el("span", "rsvp-count");
  let total = ev.going_count || 0;

  function paint() {
    const going = hasRsvped(ev.id);
    btn.textContent = going ? "✓ You're going" : "✋ I'm going";
    btn.classList.toggle("going", going);
    btn.setAttribute("aria-pressed", going ? "true" : "false");
    count.textContent = goingText(total);
  }

  btn.addEventListener("click", async () => {
    const goingNow = !hasRsvped(ev.id);
    btn.disabled = true;
    try {
      const newTotal = await sendRsvp(ev.id, goingNow);
      if (newTotal === null) throw new Error("event not found");
      total = newTotal;
      if (goingNow) localStorage.setItem("rsvp_" + ev.id, "yes");
      else localStorage.removeItem("rsvp_" + ev.id);
      ev.going_count = total;
      paint();
      if (onChange) onChange(total);
    } catch (err) {
      count.textContent = "Couldn't save your RSVP: " + err.message;
    } finally {
      btn.disabled = false;
    }
  });

  paint();
  box.append(btn, count);
  return box;
}

// ---- Share ----
// The full link to an event's own page, e.g. https://…/event.html?id=3
function eventLink(ev) {
  return new URL("event.html?id=" + encodeURIComponent(ev.id), location.href).href;
}

function shareText(ev) {
  const when = formatDate(ev.event_date) + (ev.start_time ? " · " + formatTime(ev.start_time) : "");
  return ev.title + " · " + when + " · " + placeText(ev);
}

function whatsappUrl(ev) {
  return "https://wa.me/?text=" + encodeURIComponent(shareText(ev) + "\n" + eventLink(ev));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers: copy using a hidden text box
    const box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  }
}

// A "Share" button. On phones it opens the share menu (WhatsApp, Messages…);
// elsewhere it copies the event's link and says "Link copied ✓".
function shareButton(ev, className) {
  const btn = el("button", "share-btn " + (className || ""), "🔗 Share");
  btn.type = "button";
  btn.addEventListener("click", async () => {
    const data = { title: ev.title, text: shareText(ev), url: eventLink(ev) };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err.name === "AbortError") return;   // they closed the share menu
      }
    }
    const ok = await copyText(data.url);
    btn.textContent = ok ? "✓ Link copied" : "Couldn't copy";
    btn.classList.toggle("copied", ok);
    setTimeout(() => { btn.textContent = "🔗 Share"; btn.classList.remove("copied"); }, 2000);
  });
  return btn;
}

// ---- Dark mode ----
// The page's <head> already picked a theme (saved choice, or the device setting).
// This wires up the toggle button in the top bar.
function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function paintThemeToggle(btn) {
  const dark = currentTheme() === "dark";
  btn.replaceChildren(el("span", null, dark ? "☀️" : "🌙"), el("span", "label", dark ? "Light mode" : "Dark mode"));
  btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  btn.setAttribute("aria-pressed", dark ? "true" : "false");
}

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  paintThemeToggle(btn);
  btn.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    paintThemeToggle(btn);
  });
});
