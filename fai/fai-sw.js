/* fai/fai-sw.js — First Article Inspections, offline copy of the page  (v1.0, 8 Dec 2026)

   WHAT IT IS FOR
   Michiel does First Article Inspections at a supplier, where there may be no
   internet. This keeps a copy of the PAGE ITSELF on the tablet, so the page
   still opens there. (The inspections and the drawings he needs are kept by
   the page, locked with his PIN — not by this file.)

   IT CANNOT TOUCH THE BLUE CARD
   A worker like this only ever serves pages inside the folder it lives in.
   It lives in /fai/, so it serves /fai/ and nothing else: the Blue Card
   (the index.html in the folder above), Client Acceptance, Goods Receiving, Component Count and
   X-Ray Reports never pass through it and load exactly as they always did.

   HOW IT WORKS
   With internet the page always comes fresh from the server (so a new
   version arrives as before), and a copy is kept. Without internet the copy
   is used. Nothing going to the database is ever kept or answered here.

   WHEN fai/fai.html IS CHANGED: bump its version in menu.html (PAGEV) as
   for every other page. This file only needs a new VERSION when the list of
   files below changes. */
const VERSION = "fai-1.0";
const CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
const SHELL = ["./fai.html", "../js/supabase.js", "../js/sitegate.js", CDN];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) =>
    fetch(new Request(u, { cache: "reload", mode: u.startsWith("http") ? "no-cors" : "same-origin" }))
      .then((r) => ((r.ok || r.type === "opaque") ? c.put(u, r) : null))
      .catch(() => null)          // no internet now: it is kept the next time it loads
  ))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("fai-") && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function keyOf(url) {                       // the copy is kept without ?v=…
  const u = new URL(url); u.search = ""; u.hash = "";
  if (u.pathname.endsWith("/")) u.pathname += "fai.html";
  return u.href;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;                       // the database: never here
  const url = new URL(req.url);
  const ours = url.origin === self.location.origin || req.url.split("?")[0] === CDN;
  if (!ours) return;                                      // the database: never here
  const key = keyOf(req.url);
  const fromCopy = () => caches.open(VERSION).then((c) => c.match(key))
    .then((m) => m || (req.mode === "navigate"
      ? caches.open(VERSION).then((c) => c.match(keyOf(new URL("./fai.html", self.location).href)))
      : undefined))
    .then((m) => m || Response.error());
  const fresh = fetch(req).then((r) => {
    if (r.ok || r.type === "opaque") {
      const copy = r.clone();
      caches.open(VERSION).then((c) => c.put(key, copy)).catch(() => {});
    }
    return r;
  });
  // a page that does not answer within 5 s (bad signal) opens from the copy
  const slow = new Promise((res) => setTimeout(res, 5000)).then(() =>
    caches.open(VERSION).then((c) => c.match(key)).then((m) => m || fresh));
  e.respondWith(Promise.race([fresh, req.mode === "navigate" ? slow : fresh]).catch(fromCopy));
});
